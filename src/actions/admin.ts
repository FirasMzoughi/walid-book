"use server";

import { randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { BOOKS_DIR, db } from "@/lib/db";
import { type ActionState, MAX_PDF_BYTES, MIN_PASSWORD, readEmail, readName, text } from "@/lib/forms";
import { toTone } from "@/lib/catalog";
import { LOCALES, messages } from "@/lib/i18n";
import { EDITABLE_KEYS, MAX_TEXT, textSetting } from "@/lib/texts";
import { getSection } from "@/lib/library";
import { hashPassword } from "@/lib/password";
import { countPages, removeBookFiles, warmCache } from "@/lib/pdf";

// Every exported function here is a public endpoint: each one starts with requireAdmin().

function done(ok: "saved" | "deleted" = "saved"): ActionState {
  revalidatePath("/", "layout");
  return { ok };
}

const validTitle = (value: string) => value.length > 0 && value.length <= 120;

/** Subject, term, price and description, shared by the add and edit forms. */
function readBookDetails(form: FormData) {
  const subject = text(form, "subject");
  const term = Number(form.get("term"));
  const price = Math.round(Number(String(form.get("price") ?? "0").replace(",", ".")) * 1000) / 1000;
  const conn = db();
  const knownSubject = conn.prepare("SELECT 1 FROM subjects WHERE key = ?").get(subject);
  const knownTerm = conn.prepare("SELECT 1 FROM terms WHERE id = ?").get(term);
  return {
    subject: knownSubject ? subject : "other",
    term: knownTerm ? term : 0,
    price: Number.isFinite(price) && price >= 0 && price < 100000 ? price : 0,
    description: text(form, "description").slice(0, 2000),
  };
}
const fileOf = (id: number) =>
  db().prepare("SELECT file FROM books WHERE id = ?").get(id) as { file: string } | undefined;

/* ---------------------------------------------------------------- Chapters */

export async function createSection(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const name = text(form, "name");
  if (!validTitle(name)) return { error: "required" };
  db().prepare("INSERT INTO sections (name) VALUES (?)").run(name);
  return done();
}

export async function renameSection(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const name = text(form, "name");
  if (!validTitle(name)) return { error: "required" };
  db().prepare("UPDATE sections SET name = ? WHERE id = ?").run(name, Number(form.get("id")));
  return done();
}

export async function deleteSection(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = Number(form.get("id"));
  const files = db().prepare("SELECT file FROM books WHERE section_id = ?").all(id) as { file: string }[];
  db().prepare("DELETE FROM sections WHERE id = ?").run(id);
  await Promise.all(files.map((book) => removeBookFiles(book.file)));
  return done("deleted");
}

/* ---------------------------------------------------------------- Books */

async function savePdf(upload: FormDataEntryValue | null) {
  if (!(upload instanceof File) || upload.size === 0) return { error: "required" } as const;
  if (upload.size > MAX_PDF_BYTES) return { error: "tooBig" } as const;
  const data = Buffer.from(await upload.arrayBuffer());
  if (data.subarray(0, 5).toString() !== "%PDF-") return { error: "badPdf" } as const;

  let pages: number;
  try {
    pages = await countPages(data);
  } catch {
    return { error: "badPdf" } as const;
  }
  const file = `${randomUUID()}.pdf`;
  await fs.writeFile(path.join(BOOKS_DIR, file), data);
  warmCache(file, pages);
  return { file, pages };
}

export async function createBook(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const sectionId = Number(form.get("sectionId"));
  const title = text(form, "title");
  if (!validTitle(title) || !getSection(sectionId)) return { error: "required" };

  const details = readBookDetails(form);
  const saved = await savePdf(form.get("pdf"));
  if ("error" in saved) return saved;
  db()
    .prepare(
      `INSERT INTO books (section_id, title, file, pages, subject, term, price, description)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(sectionId, title, saved.file, saved.pages, details.subject, details.term, details.price, details.description);
  return done();
}

export async function updateBook(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const title = text(form, "title");
  const sectionId = Number(form.get("sectionId"));
  if (!validTitle(title) || !getSection(sectionId)) return { error: "required" };
  const details = readBookDetails(form);
  db()
    .prepare(
      `UPDATE books SET title = ?, section_id = ?, subject = ?, term = ?, price = ?, description = ?
       WHERE id = ?`,
    )
    .run(title, sectionId, details.subject, details.term, details.price, details.description, Number(form.get("id")));
  return done();
}

/** A new PDF for the same book: its title and its readers' access are kept. */
export async function replaceBookFile(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = Number(form.get("id"));
  const book = fileOf(id);
  if (!book) return { error: "required" };

  const saved = await savePdf(form.get("pdf"));
  if ("error" in saved) return saved;
  db().prepare("UPDATE books SET file = ?, pages = ? WHERE id = ?").run(saved.file, saved.pages, id);
  await removeBookFiles(book.file);
  return done();
}

export async function deleteBook(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = Number(form.get("id"));
  const book = fileOf(id);
  if (book) {
    db().prepare("DELETE FROM books WHERE id = ?").run(id);
    await removeBookFiles(book.file);
  }
  return done("deleted");
}

/* ---------------------------------------------------------------- Users */

const emailTaken = (email: string, exceptId = 0) =>
  db().prepare("SELECT 1 FROM users WHERE (email = ? OR username = ?) AND id != ?").get(email, email, exceptId) !==
  undefined;

/** People are added by their Gmail address and sign in with Google — no password. */
export async function createUser(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const name = readName(form);
  const email = readEmail(form);
  if (!name) return { error: "required" };
  if (!email) return { error: "badEmail" };
  if (emailTaken(email)) return { error: "emailExists" };
  const role = form.get("role") === "admin" ? "admin" : "user";
  db()
    .prepare("INSERT INTO users (username, name, email, password_hash, role) VALUES (?, ?, ?, '', ?)")
    .run(email, name, email, role);
  return done();
}

export async function updateUser(_: ActionState, form: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const id = Number(form.get("id"));
  const name = readName(form);
  const email = readEmail(form);
  const password = String(form.get("password") ?? "");
  if (!name) return { error: "required" };
  if (!email) return { error: "badEmail" };
  if (emailTaken(email, id)) return { error: "emailExists" };
  if (password && password.length < MIN_PASSWORD) return { error: "shortPassword" };

  const conn = db();
  const before = conn.prepare("SELECT email, role FROM users WHERE id = ?").get(id) as
    | { email: string | null; role: string }
    | undefined;
  if (!before) return { error: "required" };

  // Admins can't change their own role, so the library always keeps at least one admin.
  const asked = form.get("role");
  const role = id !== admin.id && (asked === "admin" || asked === "user") ? asked : before.role;
  conn.prepare("UPDATE users SET name = ?, email = ?, role = ? WHERE id = ?").run(name, email, role, id);

  // Only administrators have a fallback password.
  if (password && role === "admin") {
    conn.prepare("UPDATE users SET password_hash = ? WHERE id = ?").run(await hashPassword(password), id);
  }
  // A new Google account, new password or lost admin rights signs that person out everywhere.
  const changed = email !== before.email || (password && role === "admin") || role !== before.role;
  if (changed && id !== admin.id) conn.prepare("DELETE FROM sessions WHERE user_id = ?").run(id);
  return done();
}

export async function deleteUser(_: ActionState, form: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const id = Number(form.get("id"));
  if (id === admin.id) return { error: "notSelf" };
  db().prepare("DELETE FROM users WHERE id = ?").run(id);
  revalidatePath("/", "layout");
  redirect("/admin/users");
}

export async function savePermissions(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const userId = Number(form.get("userId"));
  const bookIds = form.getAll("book").map(Number).filter(Number.isInteger);
  const conn = db();
  conn.transaction(() => {
    conn.prepare("DELETE FROM permissions WHERE user_id = ?").run(userId);
    const grant = conn.prepare(
      `INSERT OR IGNORE INTO permissions (user_id, book_id)
       SELECT u.id, b.id FROM users u, books b WHERE u.id = ? AND b.id = ?`,
    );
    for (const bookId of bookIds) grant.run(userId, bookId);
    // Granting by hand also settles any waiting request for those books.
    const settle = conn.prepare(
      `UPDATE requests SET status = 'approved', decided_at = datetime('now')
       WHERE user_id = ? AND book_id = ? AND status = 'pending'`,
    );
    for (const bookId of bookIds) settle.run(userId, bookId);
  })();
  return done();
}

/* ---------------------------------------------------------------- Requests */

/** Approving opens the book to that reader; the price at request time is kept for the totals. */
export async function approveRequest(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = Number(form.get("id"));
  const conn = db();
  const request = conn.prepare("SELECT user_id, book_id FROM requests WHERE id = ?").get(id) as
    | { user_id: number; book_id: number }
    | undefined;
  if (!request) return { error: "required" };
  conn.transaction(() => {
    conn.prepare("UPDATE requests SET status = 'approved', decided_at = datetime('now') WHERE id = ?").run(id);
    conn
      .prepare("INSERT OR IGNORE INTO permissions (user_id, book_id) VALUES (?, ?)")
      .run(request.user_id, request.book_id);
  })();
  revalidatePath("/", "layout");
  return { ok: "approved" };
}

/** Refusing also closes access, in case it had been approved before. */
export async function rejectRequest(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = Number(form.get("id"));
  const conn = db();
  const request = conn.prepare("SELECT user_id, book_id FROM requests WHERE id = ?").get(id) as
    | { user_id: number; book_id: number }
    | undefined;
  if (!request) return { error: "required" };
  conn.transaction(() => {
    conn.prepare("UPDATE requests SET status = 'rejected', decided_at = datetime('now') WHERE id = ?").run(id);
    conn.prepare("DELETE FROM permissions WHERE user_id = ? AND book_id = ?").run(request.user_id, request.book_id);
  })();
  revalidatePath("/", "layout");
  return { ok: "rejected" };
}

/* ---------------------------------------------------------------- Subjects & terms */

/** Swaps an item with its neighbour above or below, in a table ordered by position. */
function move(table: "subjects" | "terms", idColumn: "key" | "id", id: string | number, step: number) {
  const conn = db();
  const rows = conn.prepare(`SELECT ${idColumn} AS id FROM ${table} ORDER BY position, rowid`).all() as {
    id: string | number;
  }[];
  const index = rows.findIndex((row) => String(row.id) === String(id));
  const target = index + step;
  if (index < 0 || target < 0 || target >= rows.length) return;
  [rows[index], rows[target]] = [rows[target], rows[index]];
  const set = conn.prepare(`UPDATE ${table} SET position = ? WHERE ${idColumn} = ?`);
  conn.transaction(() => rows.forEach((row, position) => set.run(position, row.id)))();
}
const nextPosition = (table: "subjects" | "terms") =>
  (db().prepare(`SELECT COALESCE(MAX(position), -1) + 1 AS n FROM ${table}`).get() as { n: number }).n;

export async function createSubject(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const name = text(form, "name");
  if (!validTitle(name)) return { error: "required" };
  const key = `s${randomUUID().slice(0, 8)}`;
  db()
    .prepare("INSERT INTO subjects (key, name, tone, position) VALUES (?, ?, ?, ?)")
    .run(key, name, toTone(text(form, "tone")), nextPosition("subjects"));
  return done();
}

export async function updateSubject(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const name = text(form, "name");
  if (!validTitle(name)) return { error: "required" };
  db()
    .prepare("UPDATE subjects SET name = ?, tone = ? WHERE key = ?")
    .run(name, toTone(text(form, "tone")), text(form, "key"));
  return done();
}

export async function deleteSubject(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const key = text(form, "key");
  if (db().prepare("SELECT 1 FROM books WHERE subject = ?").get(key)) return { error: "inUse" };
  db().prepare("DELETE FROM subjects WHERE key = ?").run(key);
  return done("deleted");
}

export async function moveSubject(form: FormData): Promise<void> {
  await requireAdmin();
  move("subjects", "key", text(form, "key"), Number(form.get("step")) < 0 ? -1 : 1);
  revalidatePath("/", "layout");
}

export async function createTerm(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const name = text(form, "name");
  if (!validTitle(name)) return { error: "required" };
  db().prepare("INSERT INTO terms (name, position) VALUES (?, ?)").run(name, nextPosition("terms"));
  return done();
}

export async function updateTerm(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const name = text(form, "name");
  if (!validTitle(name)) return { error: "required" };
  db().prepare("UPDATE terms SET name = ? WHERE id = ?").run(name, Number(form.get("id")));
  return done();
}

export async function deleteTerm(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = Number(form.get("id"));
  if (db().prepare("SELECT 1 FROM books WHERE term = ?").get(id)) return { error: "inUse" };
  db().prepare("DELETE FROM terms WHERE id = ?").run(id);
  return done("deleted");
}

export async function moveTerm(form: FormData): Promise<void> {
  await requireAdmin();
  move("terms", "id", Number(form.get("id")), Number(form.get("step")) < 0 ? -1 : 1);
  revalidatePath("/", "layout");
}

/* ---------------------------------------------------------------- Site texts */

/** Saves the texts of one language. A field left empty, or equal to the built-in text, is reset. */
export async function saveTexts(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const locale = LOCALES.find((value) => value === form.get("locale"));
  if (!locale) return { error: "required" };
  const conn = db();
  const put = conn.prepare(
    "INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value",
  );
  const drop = conn.prepare("DELETE FROM settings WHERE key = ?");
  conn.transaction(() => {
    for (const key of EDITABLE_KEYS) {
      const value = text(form, key).slice(0, MAX_TEXT);
      if (!value || value === messages[locale][key]) drop.run(textSetting(locale, key));
      else put.run(textSetting(locale, key), value);
    }
  })();
  return done();
}

/* ---------------------------------------------------------------- Settings */

export async function saveSettings(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const conn = db();
  const put = conn.prepare(
    "INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value",
  );
  conn.transaction(() => {
    put.run("payment_info", text(form, "payment_info").slice(0, 2000));
    put.run("contact_phone", text(form, "contact_phone").slice(0, 40));
    put.run("contact_email", text(form, "contact_email").slice(0, 254));
  })();
  return done();
}
