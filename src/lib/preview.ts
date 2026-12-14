import type { Messages } from "./i18n";
import type { Book } from "./types";

/** Pages open before buying, for a book whose administrator has not chosen another number. */
export const DEFAULT_PREVIEW = 10;
export const MAX_PREVIEW = 1000;

/**
 * How many pages of a PDF someone who has not bought the book may read: the number set on that
 * book, but never the whole of it. A book meant to be read entirely is marked free instead.
 */
export const previewPages = (book: Pick<Book, "preview_pages">, pages: number) =>
  Math.max(0, Math.min(book.preview_pages, pages - 1));

/** "the first 5 pages": one, two, a few and many pages are written differently in Arabic. */
export function firstPages(n: number, t: Messages): string {
  if (n === 1) return t.firstPage;
  if (n === 2) return t.firstTwoPages;
  const few = n % 100 >= 3 && n % 100 <= 10;
  return (few ? t.firstFewPages : t.firstPages).replace("{n}", String(n));
}
