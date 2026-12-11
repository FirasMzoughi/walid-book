import "server-only";
import { type Catalog, type SubjectRow, subjectLabel, type TermRow, termLabel, toTone } from "./catalog";
import { db } from "./db";
import type { Messages } from "./i18n";
import type { Book, Ownership, RequestStatus, Section, User } from "./types";

export function listSections(): Section[] {
  return db().prepare("SELECT id, name FROM sections ORDER BY name").all() as Section[];
}

export function getSection(id: number): Section | undefined {
  return db().prepare("SELECT id, name FROM sections WHERE id = ?").get(id) as Section | undefined;
}

/** In the administrator's subject order, then by term (whole-year books last), then by title. */
const bookOrder = (b = "") => `COALESCE((SELECT position FROM subjects WHERE key = ${b}subject), 999),
  ${b}term = 0, COALESCE((SELECT position FROM terms WHERE id = ${b}term), 999), ${b}title`;

export function listSubjectRows(): SubjectRow[] {
  return db().prepare("SELECT key, name, tone, position FROM subjects ORDER BY position, rowid").all() as SubjectRow[];
}

export function listTermRows(): TermRow[] {
  return db().prepare("SELECT id, name, position FROM terms ORDER BY position, id").all() as TermRow[];
}

/** Subjects and terms with their names in the reader's language. */
export function getCatalog(t: Messages): Catalog {
  return {
    subjects: listSubjectRows().map((row) => ({ key: row.key, name: subjectLabel(row, t), tone: toTone(row.tone) })),
    terms: listTermRows().map((row) => ({ id: row.id, name: termLabel(row, t) })),
  };
}

export function listBooks(): Book[] {
  return db().prepare(`SELECT * FROM books ORDER BY ${bookOrder()}`).all() as Book[];
}

export function getBook(id: number): Book | undefined {
  return db().prepare("SELECT * FROM books WHERE id = ?").get(id) as Book | undefined;
}

export function groupBySection(sections: Section[], books: Book[]) {
  return sections.map((section) => ({
    ...section,
    books: books.filter((book) => book.section_id === section.id),
  }));
}

export function countReaders(): number {
  return (db().prepare("SELECT COUNT(*) AS n FROM users WHERE role = 'user'").get() as { n: number }).n;
}

/** The single access rule: admins read everything, readers only what was granted to them. */
export function listBooksFor(user: User): Book[] {
  if (user.role === "admin") return listBooks();
  return db()
    .prepare(
      `SELECT b.* FROM books b JOIN permissions p ON p.book_id = b.id
       WHERE p.user_id = ? ORDER BY ${bookOrder("b.")}`,
    )
    .all(user.id) as Book[];
}

export function getBookFor(user: User, bookId: number): Book | undefined {
  const book = getBook(bookId);
  if (!book || user.role === "admin") return book;
  const allowed = db()
    .prepare("SELECT 1 FROM permissions WHERE user_id = ? AND book_id = ?")
    .get(user.id, book.id);
  return allowed ? book : undefined;
}

/** Each book's state for this reader. A granted permission always wins over a request. */
export function ownershipFor(user: User): Map<number, Ownership> {
  const result = new Map<number, Ownership>();
  if (user.role === "admin") {
    for (const book of listBooks()) result.set(book.id, "owned");
    return result;
  }
  const requests = db().prepare("SELECT book_id, status FROM requests WHERE user_id = ?").all(user.id) as {
    book_id: number;
    status: RequestStatus;
  }[];
  // An approved request whose access was later removed by the admin can be asked again.
  for (const row of requests) if (row.status !== "approved") result.set(row.book_id, row.status);
  const granted = db().prepare("SELECT book_id FROM permissions WHERE user_id = ?").all(user.id) as {
    book_id: number;
  }[];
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

export function listRequests(status?: RequestStatus, limit = 500): RequestRow[] {
  const where = status ? "WHERE r.status = ?" : "";
  const order = status === "pending" ? "r.created_at ASC" : "COALESCE(r.decided_at, r.created_at) DESC";
  const statement = db().prepare(`${REQUEST_SELECT} ${where} ORDER BY ${order} LIMIT ${Math.floor(limit)}`);
  return (status ? statement.all(status) : statement.all()) as RequestRow[];
}

export function listRequestsOf(userId: number): RequestRow[] {
  return db()
    .prepare(`${REQUEST_SELECT} WHERE r.user_id = ? ORDER BY r.created_at DESC`)
    .all(userId) as RequestRow[];
}

export function countRequests(): Record<RequestStatus, number> {
  const counts = { pending: 0, approved: 0, rejected: 0 };
  const rows = db().prepare("SELECT status, COUNT(*) AS n FROM requests GROUP BY status").all() as {
    status: RequestStatus;
    n: number;
  }[];
  for (const row of rows) counts[row.status] = row.n;
  return counts;
}

export function pendingCount(): number {
  return (db().prepare("SELECT COUNT(*) AS n FROM requests WHERE status = 'pending'").get() as { n: number }).n;
}

/* ---------------------------------------------------------------- Settings */

export type SettingKey = "payment_info" | "contact_phone" | "contact_email";

export function getSettings(): Record<SettingKey, string> {
  const rows = db().prepare("SELECT key, value FROM settings").all() as { key: SettingKey; value: string }[];
  const settings = { payment_info: "", contact_phone: "", contact_email: "" };
  for (const row of rows) if (row.key in settings) settings[row.key] = row.value;
  return settings;
}

/** Changes whenever the PDF is replaced, so browsers drop the old cover. */
export const coverVersion = (book: Pick<Book, "file">) => book.file.slice(0, 8);
