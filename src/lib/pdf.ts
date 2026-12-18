import "server-only";
import { createCanvas } from "@napi-rs/canvas";
import path from "node:path";
import { q } from "./db";
import { BOOKS_BUCKET, CACHE_BUCKET, getFile, listFolder, putFile, removeFiles } from "./storage";

type PdfJs = typeof import("pdfjs-dist");

const PDFJS_DIR = path.join(/* turbopackIgnore: true */ process.cwd(), "node_modules", "pdfjs-dist");

async function openPdf(data: Buffer) {
  const pdfjs = (await import("pdfjs-dist/legacy/build/pdf.mjs" as string)) as PdfJs;
  return pdfjs.getDocument({
    data: new Uint8Array(data),
    standardFontDataUrl: path.join(PDFJS_DIR, "standard_fonts") + "/",
    cMapUrl: path.join(PDFJS_DIR, "cmaps") + "/",
    cMapPacked: true,
    isEvalSupported: false,
  }).promise;
}

/** Throws if the buffer is not a readable PDF. */
export async function countPages(data: Buffer): Promise<number> {
  const doc = await openPdf(data);
  const pages = doc.numPages;
  await doc.destroy();
  return pages;
}

type Doc = Awaited<ReturnType<typeof openPdf>>;

const READ_WIDTH = 1600;
/** Sharp on phone screens (covers up to about 170 points wide, at 3x) and on the book page. */
const COVER_WIDTH = 600;
/** What covers were drawn at before: still served while the sharper one is made. */
const OLD_COVER_WIDTH = 420;

/** The last few PDFs read, so turning pages does not download the whole book each time. */
const recentPdfs = new Map<string, Buffer>();
const RECENT_PDFS = 4;

/** Keeps a just-uploaded PDF at hand, so its first renders need no download. */
export function rememberPdf(file: string, data: Buffer) {
  recentPdfs.delete(file);
  recentPdfs.set(file, data);
  while (recentPdfs.size > RECENT_PDFS) recentPdfs.delete(recentPdfs.keys().next().value!);
}

async function openBook(file: string) {
  let data = recentPdfs.get(file);
  if (!data) {
    const stored = await getFile(BOOKS_BUCKET, file);
    if (!stored) throw new Error(`Book file not found: ${file}`);
    data = stored;
  }
  rememberPdf(file, data);
  return openPdf(data);
}

async function render(doc: Doc, pageNumber: number, width: number): Promise<Buffer> {
  const page = await doc.getPage(pageNumber);
  const base = page.getViewport({ scale: 1 });
  // Cap the height too, so a very tall page cannot exhaust memory.
  const scale = Math.min(width / base.width, (width * 2) / base.height);
  const viewport = page.getViewport({ scale });
  const canvas = createCanvas(Math.ceil(viewport.width), Math.ceil(viewport.height));
  await page.render({
    canvasContext: canvas.getContext("2d") as unknown as CanvasRenderingContext2D,
    viewport,
  }).promise;
  page.cleanup();
  return canvas.encode("jpeg", 88);
}

const cacheFolder = (file: string) => path.basename(file, ".pdf");
const cacheName = (pageNumber: number, width: number) => `${pageNumber}-${width}.jpg`;
const cachePath = (file: string, pageNumber: number, width: number) =>
  `${cacheFolder(file)}/${cacheName(pageNumber, width)}`;

const store = (target: string, image: Buffer) => putFile(CACHE_BUCKET, target, image, "image/jpeg");

async function renderAndStore(file: string, pageNumber: number, width: number): Promise<Buffer> {
  const doc = await openBook(file);
  try {
    const image = await render(doc, pageNumber, width);
    // A failed cache write must not stop the reader from getting the page.
    await store(cachePath(file, pageNumber, width), image).catch(() => {});
    return image;
  } finally {
    await doc.destroy();
  }
}

async function cachedPage(file: string, pageNumber: number, width: number): Promise<Buffer> {
  return (await getFile(CACHE_BUCKET, cachePath(file, pageNumber, width))) ?? renderAndStore(file, pageNumber, width);
}

/** False once the book was deleted or its PDF replaced. */
const stillInUse = async (file: string) =>
  (await q.get("SELECT 1 FROM books WHERE file = ? OR phone_file = ?", file, file)) !== undefined;

/**
 * The cover, and whether it is the final one. A book whose cover was drawn at the old size gets
 * that one at once, while the sharper one is made in the background: right after an update,
 * every cover is missing at the new size, and drawing them all at once would mean downloading
 * every PDF together.
 */
export async function coverImage(file: string): Promise<{ image: Buffer; final: boolean }> {
  const cover = await getFile(CACHE_BUCKET, cachePath(file, 1, COVER_WIDTH));
  if (cover) return { image: cover, final: true };
  const old = await getFile(CACHE_BUCKET, cachePath(file, 1, OLD_COVER_WIDTH));
  if (old) {
    redrawCover(file);
    return { image: old, final: false };
  }
  return { image: await renderAndStore(file, 1, COVER_WIDTH), final: true };
}

const redrawing = new Set<string>();
let redraws = Promise.resolve();

/** Draws covers at the new size one at a time, then drops the old picture. */
function redrawCover(file: string) {
  if (redrawing.has(file)) return;
  redrawing.add(file);
  redraws = redraws
    .then(async () => {
      if (!(await stillInUse(file))) return;
      await renderAndStore(file, 1, COVER_WIDTH);
      await removeFiles(CACHE_BUCKET, [cachePath(file, 1, OLD_COVER_WIDTH)]);
    })
    .catch(() => {})
    .finally(() => redrawing.delete(file));
}

const warming = new Set<string>();

/**
 * Renders the cover and every page in the background right after an upload, so no
 * reader waits for a first render. Pages already cached are skipped; if the book is
 * replaced or deleted meanwhile, the loop just stops.
 */
export function warmCache(file: string, pages: number) {
  if (warming.has(file)) return;
  warming.add(file);
  void (async () => {
    const doc = await openBook(file);
    try {
      const done = new Set(await listFolder(CACHE_BUCKET, cacheFolder(file)));
      if (!done.has(cacheName(1, COVER_WIDTH))) {
        await store(cachePath(file, 1, COVER_WIDTH), await render(doc, 1, COVER_WIDTH));
      }
      for (let n = 1; n <= pages; n++) {
        // Stop if the book was deleted or replaced, rather than refilling its removed cache.
        // (Not on page 1: the upload's own database row may not be saved yet.)
        if (n > 1 && n % 10 === 1 && !(await stillInUse(file))) break;
        if (!done.has(cacheName(n, READ_WIDTH))) await store(cachePath(file, n, READ_WIDTH), await render(doc, n, READ_WIDTH));
      }
    } finally {
      await doc.destroy();
    }
  })()
    .catch(() => {})
    .finally(() => warming.delete(file));
}

/** A page picture as the reader sees it (no name or email written on it). */
export function pageImage(file: string, pageNumber: number) {
  return cachedPage(file, pageNumber, READ_WIDTH);
}

export async function removeBookFiles(file: string) {
  recentPdfs.delete(file);
  await removeFiles(BOOKS_BUCKET, [file]);
  const folder = cacheFolder(file);
  await removeFiles(CACHE_BUCKET, (await listFolder(CACHE_BUCKET, folder)).map((name) => `${folder}/${name}`));
}
