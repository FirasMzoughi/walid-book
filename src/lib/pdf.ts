import "server-only";
import { createCanvas, loadImage } from "@napi-rs/canvas";
import fs from "node:fs/promises";
import path from "node:path";
import { BOOKS_DIR, CACHE_DIR } from "./db";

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
const COVER_WIDTH = 420;

const openBook = async (file: string) => openPdf(await fs.readFile(path.join(BOOKS_DIR, file)));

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

const cacheFolder = (file: string) => path.join(CACHE_DIR, path.basename(file, ".pdf"));
const cachePath = (file: string, pageNumber: number, width: number) =>
  path.join(cacheFolder(file), `${pageNumber}-${width}.jpg`);

async function store(target: string, image: Buffer) {
  await fs.mkdir(path.dirname(target), { recursive: true });
  await fs.writeFile(target, image);
}

async function cachedPage(file: string, pageNumber: number, width: number): Promise<Buffer> {
  const target = cachePath(file, pageNumber, width);
  try {
    return await fs.readFile(target);
  } catch {
    const doc = await openBook(file);
    try {
      const image = await render(doc, pageNumber, width);
      await store(target, image);
      return image;
    } finally {
      await doc.destroy();
    }
  }
}

export function coverImage(file: string) {
  return cachedPage(file, 1, COVER_WIDTH);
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
      await store(cachePath(file, 1, COVER_WIDTH), await render(doc, 1, COVER_WIDTH));
      for (let n = 1; n <= pages; n++) {
        // Stop if the book was deleted or replaced, rather than refilling its removed cache.
        await fs.access(path.join(BOOKS_DIR, file));
        const target = cachePath(file, n, READ_WIDTH);
        const done = await fs.stat(target).then(() => true, () => false);
        if (!done) await store(target, await render(doc, n, READ_WIDTH));
      }
    } finally {
      await doc.destroy();
    }
  })()
    .catch(() => {})
    .finally(() => warming.delete(file));
}

/** A page picture with the reader's identity burned into the pixels. */
export async function watermarkedPage(file: string, pageNumber: number, label: string) {
  const image = await loadImage(await cachedPage(file, pageNumber, READ_WIDTH));
  const { width, height } = image;
  const canvas = createCanvas(width, height);
  const context = canvas.getContext("2d");
  context.drawImage(image, 0, 0);

  context.font = `bold ${Math.round(width / 40)}px "Segoe UI", Arial, sans-serif`;
  context.fillStyle = "rgba(90, 90, 110, 0.14)";
  context.textAlign = "center";
  context.translate(width / 2, height / 2);
  context.rotate(-Math.PI / 6);
  const reach = Math.hypot(width, height) / 2;
  const stepX = context.measureText(label).width + width / 8;
  for (let y = -reach, row = 0; y <= reach; y += width / 5, row++) {
    for (let x = -reach + (row % 2) * (stepX / 2); x <= reach; x += stepX) {
      context.fillText(label, x, y);
    }
  }
  return canvas.encode("jpeg", 85);
}

export async function removeBookFiles(file: string) {
  await fs.rm(path.join(BOOKS_DIR, file), { force: true });
  await fs.rm(cacheFolder(file), { recursive: true, force: true });
}
