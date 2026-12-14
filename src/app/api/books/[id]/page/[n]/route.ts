import { getUser } from "@/lib/auth";
import { accessTo, getBook } from "@/lib/library";
import { pageImage, warmCache } from "@/lib/pdf";
import { previewPages } from "@/lib/preview";
import { toVersion, versionFile } from "@/lib/versions";

export async function GET(request: Request, { params }: { params: Promise<{ id: string; n: string }> }) {
  // Only the reader's own fetch() may load pages: opening the URL directly is refused.
  if (request.headers.get("x-reader") !== "1") return new Response(null, { status: 403 });

  const user = await getUser();
  if (!user) return new Response(null, { status: 401 });

  const { id, n } = await params;
  const book = await getBook(Number(id));
  const pdf = book && versionFile(book, toVersion(new URL(request.url).searchParams.get("v")));
  const page = Number(n);
  if (!pdf || !Number.isInteger(page) || page < 1 || page > pdf.pages) {
    return new Response(null, { status: 404 });
  }
  // Not bought: the first pages only, whatever the browser asks for.
  if (page > previewPages(book, pdf.pages) && (await accessTo(user, book)) === "preview") {
    return new Response(null, { status: 403 });
  }

  // Books added before pre-rendering existed (or by a script) get rendered on first open.
  warmCache(pdf.file, pdf.pages);

  const image = await pageImage(pdf.file, page);
  return new Response(new Uint8Array(image), {
    headers: {
      "Content-Type": "image/jpeg",
      "Content-Disposition": "inline",
      "Cache-Control": "private, no-store",
    },
  });
}
