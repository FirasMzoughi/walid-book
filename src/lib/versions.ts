import type { Book } from "./types";

/**
 * A book is one PDF, or two: `file` is the one for computers (and, when alone, for every
 * screen), `phone_file` an optional second one laid out for phones. The reader picks.
 */
export type Version = "web" | "phone";

export const toVersion = (value: unknown): Version => (value === "phone" ? "phone" : "web");

/** The PDF behind a version, or null when the book has no phone version. */
export function versionFile(book: Book, version: Version): { file: string; pages: number } | null {
  if (version === "web") return { file: book.file, pages: book.pages };
  return book.phone_file ? { file: book.phone_file, pages: book.phone_pages ?? 0 } : null;
}

/** Where a version opens. Without one, a book with two versions asks which to read. */
export const readPath = (bookId: number, version?: Version) => `/read/${bookId}${version ? `?v=${version}` : ""}`;
