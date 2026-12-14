import type { Locale, Messages, MessageKey } from "./i18n";
import type { Book } from "./types";

/**
 * Subjects and terms are written by the administrator (tables `subjects` and `terms`).
 * The built-in ones have no name of their own until renamed, so they stay translated.
 */

/** Colours a subject can take; each one is a CSS class `tone-<name>`. */
export const TONES = ["teal", "orange", "green", "purple", "red", "yellow"] as const;
export type Tone = (typeof TONES)[number];

export type SubjectInfo = { key: string; name: string; tone: Tone };
export type TermInfo = { id: number; name: string };
export type Catalog = { subjects: SubjectInfo[]; terms: TermInfo[] };

/** Rows as stored: an empty name means "use the translation". */
export type SubjectRow = { key: string; name: string; tone: string; position: number };
export type TermRow = { id: number; name: string; position: number };

const BUILT_IN_SUBJECTS = ["math", "science", "arabic", "french", "english", "other"];

export function subjectLabel(row: Pick<SubjectRow, "key" | "name">, t: Messages): string {
  if (row.name) return row.name;
  return BUILT_IN_SUBJECTS.includes(row.key) ? t[`subject_${row.key}` as MessageKey] : row.key;
}

export function termLabel(row: Pick<TermRow, "id" | "name">, t: Messages): string {
  if (row.name) return row.name;
  return row.id === 1 ? t.term1 : row.id === 2 ? t.term2 : row.id === 3 ? t.term3 : `${t.term} ${row.id}`;
}

export const toTone = (value: string): Tone => (TONES as readonly string[]).includes(value) ? (value as Tone) : "teal";

/** A book's subject, even one whose subject was deleted since. */
export function findSubject(catalog: Catalog, key: string, t: Messages): SubjectInfo {
  return catalog.subjects.find((subject) => subject.key === key) ?? { key, name: t.subject_other, tone: "teal" };
}

/** Term 0 is "the whole year". */
export function findTerm(catalog: Catalog, id: number, t: Messages): string {
  if (!id) return t.termAll;
  return catalog.terms.find((term) => term.id === id)?.name ?? t.termAll;
}

/** Tunisian dinars: whole amounts stay whole, otherwise three decimals (12.500). `zero` replaces 0. */
export function formatPrice(price: number, locale: Locale, zero: string): string {
  if (!price) return zero;
  const amount = Number.isInteger(price) ? String(price) : price.toFixed(3);
  return locale === "ar" ? `${amount} د.ت` : `${amount} DT`;
}

/** What a book costs: "Free" only when the administrator said so, never because the price is missing. */
export const priceLabel = (book: Pick<Book, "free" | "price">, locale: Locale, t: Messages) =>
  book.free ? t.free : formatPrice(book.price, locale, t.noPrice);
