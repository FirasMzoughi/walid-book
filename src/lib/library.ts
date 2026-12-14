import "server-only";
import { type Catalog, type SubjectRow, subjectLabel, type TermRow, termLabel, toTone } from "./catalog";
import { q } from "./db";
import { intOf } from "./forms";
import type { Messages } from "./i18n";
import type { Access, Book, Ownership, RequestStatus, Section, User } from "./types";

export function listSections(): Promise<Section[]> {
  return q.all<Section>("SELECT id, name FROM sections ORDER BY name");
}

export function getSection(id: number): Promise<Section | undefined> {
  return q.get<Section>("SELECT id, name FROM sections WHERE id = ?", intOf(id));
}

/** In the administrator's subject order, then by term (whole-year books last), then by title. */
const bookOrder = (b = "books.") => `COALESCE((SELECT position FROM subjects WHERE key = ${b}subject), 999),
  ${b}term = 0, COALESCE((SELECT position FROM terms WHERE terms.id = ${b}term), 999), ${b}title`;

export function listSubjectRows(): Promise<SubjectRow[]> {
  return q.all<SubjectRow>("SELECT key, name, tone, position FROM subjects ORDER BY position, key");
}

export function listTermRows(): Promise<TermRow[]> {
  return q.all<TermRow>("SELECT id, name, position FROM terms ORDER BY position, id");
}

/** Subjects and terms with their names in the reader's language. */
export async function getCatalog(t: Messages): Promise<Catalog> {
  const [subjects, terms] = await Promise.all([listSubjectRows(), listTermRows()]);
  return {
    subjects: subjects.map((row) => ({ key: row.key, name: subjectLabel(row, t), tone: toTone(row.tone) })),
    terms: terms.map((row) => ({ id: row.id, name: termLabel(row, t) })),
  };
}

export function listBooks(): Promise<Book[]> {
  return q.all<Book>(`SELECT * FROM books ORDER BY ${bookOrder()}`);
}

export function getBook(id: number): Promise<Book | undefined> {
  return q.get<Book>("SELECT * FROM books WHERE id = ?", intOf(id));
}

export function groupBySection(sections: Section[], books: Book[]) {
  return sections.map((section) => ({
    ...section,
    books: books.filter((book) => book.section_id === section.id),
  }));
}

export async function countReaders(): Promise<number> {
  return (await q.get<{ n: number }>("SELECT COUNT(*)::int AS n FROM users WHERE role = 'user'"))!.n;
}

/** The reader's own books: what was granted to them. Free books stay in the store, open to all. */
export function listBooksFor(user: User): Promise<Book[]> {
  if (user.role === "admin") return listBooks();
  return q.all<Book>(
    `SELECT b.* FROM books b JOIN permissions p ON p.book_id = b.id
     WHERE p.user_id = ? ORDER BY ${bookOrder("b.")}`,
    user.id,
  );
}

/**
 * The single access rule. Administrators read everything, readers what was granted to them and
 * what is free. Of any other book they may open only the first pages (see preview.ts).
 */
export async function accessTo(user: User, book: Book): Promise<Access> {
  if (user.role === "admin") return "owned";
  const granted = await q.get("SELECT 1 FROM permissions WHERE user_id = ? AND book_id = ?", user.id, book.id);
  return granted ? "owned" : book.free ? "free" : "preview";
}

/** Each book's state for this reader: granted wins over free, and free over a request. */
export async function ownershipFor(user: User): Promise<Map<number, Ownership>> {
  const result = new Map<number, Ownership>();
  if (user.role === "admin") {
    for (const book of await listBooks()) result.set(book.id, "owned");
    return result;
  }
  const requests = await q.all<{ book_id: number; status: RequestStatus }>(
    "SELECT book_id, status FROM requests WHERE user_id = ?",
    user.id,
  );
  // An approved request whose access was later removed by the admin can be asked again.
  for (const row of requests) if (row.status !== "approved") result.set(row.book_id, row.status);
  for (const row of await q.all<{ id: number }>("SELECT id FROM books WHERE free")) result.set(row.id, "free");
  const granted = await q.all<{ book_id: number }>("SELECT book_id FROM permissions WHERE user_id = ?", user.id);
  for (const row of granted) result.set(row.book_id, "owned");
  return result;
}

export interface RequestRow {
  id: number;
  status: RequestStatus;
  price: number;
  created_at: string;
  decided_at: string | null;
  user_id: number;
  user_name: string;
  user_email: string | null;
  book_id: number;
  book_title: string;
  book_file: string;
  section_name: string;
}

const REQUEST_SELECT = `
  SELECT r.id, r.status, r.price, r.created_at, r.decided_at,
         u.id AS user_id, u.name AS user_name, u.email AS user_email,
         b.id AS book_id, b.title AS book_title, b.file AS book_file, s.name AS section_name
  FROM requests r
  JOIN users u ON u.id = r.user_id
  JOIN books b ON b.id = r.book_id
  JOIN sections s ON s.id = b.section_id`;

export function listRequests(status?: RequestStatus, limit = 500): Promise<RequestRow[]> {
  const where = status ? "WHERE r.status = ?" : "";
  const order = status === "pending" ? "r.created_at ASC" : "COALESCE(r.decided_at, r.created_at) DESC";
  const query = `${REQUEST_SELECT} ${where} ORDER BY ${order} LIMIT ${Math.floor(limit)}`;
  return status ? q.all<RequestRow>(query, status) : q.all<RequestRow>(query);
}

export function listRequestsOf(userId: number): Promise<RequestRow[]> {
  return q.all<RequestRow>(`${REQUEST_SELECT} WHERE r.user_id = ? ORDER BY r.created_at DESC`, userId);
}

export async function countRequests(): Promise<Record<RequestStatus, number>> {
  const counts = { pending: 0, approved: 0, rejected: 0 };
  const rows = await q.all<{ status: RequestStatus; n: number }>(
    "SELECT status, COUNT(*)::int AS n FROM requests GROUP BY status",
  );
  for (const row of rows) counts[row.status] = row.n;
  return counts;
}

export async function pendingCount(): Promise<number> {
  return (await q.get<{ n: number }>("SELECT COUNT(*)::int AS n FROM requests WHERE status = 'pending'"))!.n;
}

/* ---------------------------------------------------------------- Settings */

export type SettingKey = "payment_info" | "contact_phone" | "contact_email";

export async function getSettings(): Promise<Record<SettingKey, string>> {
  const rows = await q.all<{ key: SettingKey; value: string }>("SELECT key, value FROM settings");
  const settings = { payment_info: "", contact_phone: "", contact_email: "" };
  for (const row of rows) if (row.key in settings) settings[row.key] = row.value;
  return settings;
}

/** Changes whenever the PDF is replaced, so browsers drop the old cover. */
export const coverVersion = (book: Pick<Book, "file">) => book.file.slice(0, 8);
