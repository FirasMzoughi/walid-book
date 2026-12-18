import { getUser } from "@/lib/auth";
import { getBook } from "@/lib/library";
import { coverImage } from "@/lib/pdf";

/** Covers are the shop window: any signed-in account may see them. Pages stay protected. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getUser();
  if (!user) return new Response(null, { status: 401 });

  const book = await getBook(Number((await params).id));
  if (!book) return new Response(null, { status: 404 });

  const { image, final } = await coverImage(book.file);
  return new Response(new Uint8Array(image), {
    headers: {
      "Content-Type": "image/jpeg",
      // A stand-in cover is not kept, so the sharper one shows as soon as it is ready.
      "Cache-Control": final ? "private, max-age=86400" : "private, no-store",
    },
  });
}
