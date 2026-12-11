import { getUser } from "@/lib/auth";
import { getBookFor } from "@/lib/library";
import { warmCache, watermarkedPage } from "@/lib/pdf";

export async function GET(request: Request, { params }: { params: Promise<{ id: string; n: string }> }) {
  // Only the reader's own fetch() may load pages: opening the URL directly is refused.
  if (request.headers.get("x-reader") !== "1") return new Response(null, { status: 403 });

  const user = await getUser();
  if (!user) return new Response(null, { status: 401 });

  const { id, n } = await params;
  const book = getBookFor(user, Number(id));
  const page = Number(n);
  if (!book || !Number.isInteger(page) || page < 1 || page > book.pages) {
    return new Response(null, { status: 404 });
  }

  // Books added before pre-rendering existed (or by a script) get rendered on first open.
  warmCache(book.file, book.pages);

  const date = new Date().toISOString().slice(0, 10);
  const image = await watermarkedPage(book.file, page, `${user.name} · ${user.email ?? user.username} · ${date}`);
  return new Response(new Uint8Array(image), {
    headers: {
      "Content-Type": "image/jpeg",
      "Content-Disposition": "inline",
      "Cache-Control": "private, no-store",
    },
  });
}
