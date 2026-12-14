import type { Locale } from "./i18n";
import type { Version } from "./versions";

export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const letters = words.length > 1 ? [words[0][0], words[words.length - 1][0]] : [words[0]?.[0] ?? "?"];
  return letters.join("").toUpperCase();
}

/** SQLite stores UTC as "YYYY-MM-DD HH:MM:SS". Latin digits in every language. */
export function formatDate(value: string, locale: Locale): string {
  const tag = locale === "ar" ? "ar-TN-u-nu-latn" : locale;
  return new Intl.DateTimeFormat(tag, { day: "numeric", month: "short", year: "numeric" }).format(
    new Date(value.replace(" ", "T") + "Z"),
  );
}

export function formatSize(bytes: number): string {
  return bytes < 1024 * 1024 ? `${Math.ceil(bytes / 1024)} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

/** Search key that ignores case, accents and Arabic diacritics, and folds hamza / taa marbuta. */
export function fold(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ًͯ-ٰٟـ]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي");
}

/**
 * Where the browser remembers the last page opened — per account, since school computers are
 * shared, and per version, since the two PDFs of a book do not have the same pages.
 */
export const readingKey = (userId: number, bookId: number, version: Version = "web") =>
  `reading:${userId}:${bookId}${version === "phone" ? ":phone" : ""}`;
