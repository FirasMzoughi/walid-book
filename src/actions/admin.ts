"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { NOW, q, transaction } from "@/lib/db";
import { type ActionState, intOf, MAX_PDF_BYTES, readEmail, readName, text } from "@/lib/forms";
import { toTone } from "@/lib/catalog";
import { LOCALES, messages } from "@/lib/i18n";
import { EDITABLE_KEYS, MAX_TEXT, textSetting } from "@/lib/texts";
import { getSection } from "@/lib/library";
import { countPages, rememberPdf, removeBookFiles, warmCache } from "@/lib/pdf";
import { DEFAULT_PREVIEW, MAX_PREVIEW } from "@/lib/preview";
import { BOOKS_BUCKET, putFile } from "@/lib/storage";
import { toVersion } from "@/lib/versions";

// Every exported function here is a public endpoint: each one starts with requireAdmin().

function done(ok: "saved" | "deleted" = "saved"): ActionState {
  revalidatePath("/", "layout");
  return { ok };
}

const validTitle = (value: string) => value.length > 0 && value.length <= 120;
const idOf = (form: FormData, name = "id") => intOf(form.get(name));

/**
 * Subject, term, price, preview and description, shared by the add and edit forms. A paid book
 * needs a real price and a number of preview pages: a missing one is refused, never guessed.
 * A free book is not asked for either: both are null.
 */
async function readBookDetails(form: FormData) {
  const subject = text(form, "subject");
  const term = idOf(form, "term");
  const free = form.get("access") === "free";
  const price = Math.round(Number(text(form, "price").replace(",", ".")) * 1000) / 1000;
  if (!free && !(price > 0 && price < 100000)) return { error: "priceRequired" } as const;
  const preview = text(form, "preview");
  if (!free && !(/^\d{1,4}$/.test(preview) && Number(preview) <= MAX_PREVIEW)) return { error: "previewRequired" } as const;
  const knownSubject = await q.get("SELECT 1 FROM subjects WHERE key = ?", subject);
  const knownTerm = await q.get("SELECT 1 FROM terms WHERE id = ?", term);
  return {
    subject: knownSubject ? subject : "other",
    term: knownTerm ? term : 0,
    free,
    price: free ? null : price,
    preview: free ? null : Number(preview),
    description: text(form, "description").slice(0, 2000),
  };
}
type BookFiles = { file: string; phone_file: string | null };
const filesOf = (id: number) => q.get<BookFiles>("SELECT file, phone_file FROM books WHERE id = ?", id);

/** Removes a book's one or two PDFs, with their rendered pages. */
const removeAllFiles = (book: BookFiles) =>
  Promise.all([book.file, book.phone_file].filter((file) => file !== null).map(removeBookFiles));

/* ---------------------------------------------------------------- Chapters */

export async function createSection(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const name = text(form, "name");
  if (!validTitle(name)) return { error: "required" };
  await q.run("INSERT INTO sections (name) VALUES (?)", name);
  return done();
}

export async function renameSection(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const name = text(form, "name");
  if (!validTitle(name)) return { error: "required" };
  await q.run("UPDATE sections SET name = ? WHERE id = ?", name, idOf(form));
  return done();
}

export async function deleteSection(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = idOf(form);
  const books = await q.all<BookFiles>("SELECT file, phone_file FROM books WHERE section_id = ?", id);
  await q.run("DELETE FROM sections WHERE id = ?", id);
  await Promise.all(books.map(removeAllFiles));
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
  await putFile(BOOKS_BUCKET, file, data, "application/pdf");
  rememberPdf(file, data);
  warmCache(file, pages);
  return { file, pages };
}

/** Adds a book with its first PDF. A phone version is then sent with replaceBookFile. */
export async function createBook(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const sectionId = idOf(form, "sectionId");
  const title = text(form, "title");
  if (!validTitle(title) || !(await getSection(sectionId))) return { error: "required" };

  const details = await readBookDetails(form);
  if ("error" in details) return details;
  const saved = await savePdf(form.get("pdf"));
  if ("error" in saved) return saved;
  const book = await q.get<{ id: number }>(
    `INSERT INTO books (section_id, title, file, pages, subject, term, free, price, preview_pages, description)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id`,
    sectionId,
    title,
    saved.file,
    saved.pages,
    details.subject,
    details.term,
    details.free,
    details.price ?? 0,
    details.preview ?? DEFAULT_PREVIEW,
    details.description,
  );
  return { ...done(), id: book?.id };
}

export async function updateBook(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const title = text(form, "title");
  const sectionId = idOf(form, "sectionId");
  if (!validTitle(title) || !(await getSection(sectionId))) return { error: "required" };
  const details = await readBookDetails(form);
  if ("error" in details) return details;
  // A book made free keeps its last price and preview, ready for the day it is sold again.
  await q.run(
    `UPDATE books SET title = ?, section_id = ?, subject = ?, term = ?, free = ?, price = COALESCE(?, price),
       preview_pages = COALESCE(?, preview_pages), description = ? WHERE id = ?`,
    title,
    sectionId,
    details.subject,
    details.term,
    details.free,
    details.price,
    details.preview,
    details.description,
    idOf(form),
  );
  return done();
}

/**
 * A new PDF for one version of a book: its title and its readers' access are kept.
 * Also how a book gets its phone version in the first place.
 */
export async function replaceBookFile(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = idOf(form);
  const phone = toVersion(form.get("version")) === "phone";
  const book = await filesOf(id);
  if (!book) return { error: "required" };

  const saved = await savePdf(form.get("pdf"));
  if ("error" in saved) return saved;
  const columns = phone ? "phone_file = ?, phone_pages = ?" : "file = ?, pages = ?";
  await q.run(`UPDATE books SET ${columns} WHERE id = ?`, saved.file, saved.pages, id);
  const old = phone ? book.phone_file : book.file;
  if (old) await removeBookFiles(old);
  return done();
}

/** Back to a single PDF, which then opens on every screen. */
export async function deletePhoneFile(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = idOf(form);
  const book = await filesOf(id);
  if (book?.phone_file) {
    await q.run("UPDATE books SET phone_file = NULL, phone_pages = NULL WHERE id = ?", id);
    await removeBookFiles(book.phone_file);
  }
  return done("deleted");
}

export async function deleteBook(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = idOf(form);
  const book = await filesOf(id);
  if (book) {
    await q.run("DELETE FROM books WHERE id = ?", id);
    await removeAllFiles(book);
  }
  return done("deleted");
}

/* ---------------------------------------------------------------- Users */

const emailTaken = async (email: string, exceptId = 0) =>
  (await q.get("SELECT 1 FROM users WHERE (lower(email) = ? OR lower(username) = ?) AND id != ?", email, email, exceptId)) !==
  undefined;

/** People are added by their Gmail address and sign in with Google — no password. */
export async function createUser(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const name = readName(form);
  const email = readEmail(form);
  if (!name) return { error: "required" };
  if (!email) return { error: "badEmail" };
  if (await emailTaken(email)) return { error: "emailExists" };
  const role = form.get("role") === "admin" ? "admin" : "user";
  await q.run(
    "INSERT INTO users (username, name, email, password_hash, role) VALUES (?, ?, ?, '', ?)",
    email,
    name,
    email,
    role,
  );
  return done();
}

export async function updateUser(_: ActionState, form: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const id = idOf(form);
  const name = readName(form);
  const email = readEmail(form);
  if (!name) return { error: "required" };
  if (!email) return { error: "badEmail" };
  if (await emailTaken(email, id)) return { error: "emailExists" };

  const before = await q.get<{ email: string | null; role: string }>("SELECT email, role FROM users WHERE id = ?", id);
  if (!before) return { error: "required" };

  // Admins can't change their own role, so the library always keeps at least one admin.
  const asked = form.get("role");
  const role = id !== admin.id && (asked === "admin" || asked === "user") ? asked : before.role;
  await q.run("UPDATE users SET name = ?, email = ?, role = ? WHERE id = ?", name, email, role, id);

  // A new Google account or lost admin rights signs that person out everywhere.
  const changed = email !== before.email || role !== before.role;
  if (changed && id !== admin.id) await q.run("DELETE FROM sessions WHERE user_id = ?", id);
  return done();
}

export async function deleteUser(_: ActionState, form: FormData): Promise<ActionState> {
  const admin = await requireAdmin();
  const id = idOf(form);
  if (id === admin.id) return { error: "notSelf" };
  await q.run("DELETE FROM users WHERE id = ?", id);
  revalidatePath("/", "layout");
  redirect("/admin/users");
}

export async function savePermissions(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const userId = idOf(form, "userId");
  const bookIds = form.getAll("book").map(intOf).filter((id) => id > 0);
  await transaction(async (tx) => {
    await tx.run("DELETE FROM permissions WHERE user_id = ?", userId);
    for (const bookId of bookIds) {
      await tx.run(
        `INSERT INTO permissions (user_id, book_id)
         SELECT u.id, b.id FROM users u, books b WHERE u.id = ? AND b.id = ?
         ON CONFLICT DO NOTHING`,
        userId,
        bookId,
      );
      // Granting by hand also settles any waiting request for those books.
      await tx.run(
        `UPDATE requests SET status = 'approved', decided_at = ${NOW}
         WHERE user_id = ? AND book_id = ? AND status = 'pending'`,
        userId,
        bookId,
      );
    }
  });
  return done();
}

/* ---------------------------------------------------------------- Requests */

/** Approving opens the book to that reader; the price at request time is kept for the totals. */
export async function approveRequest(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = idOf(form);
  const request = await q.get<{ user_id: number; book_id: number }>("SELECT user_id, book_id FROM requests WHERE id = ?", id);
  if (!request) return { error: "required" };
  await transaction(async (tx) => {
    await tx.run(`UPDATE requests SET status = 'approved', decided_at = ${NOW} WHERE id = ?`, id);
    await tx.run(
      "INSERT INTO permissions (user_id, book_id) VALUES (?, ?) ON CONFLICT DO NOTHING",
      request.user_id,
      request.book_id,
    );
  });
  revalidatePath("/", "layout");
  return { ok: "approved" };
}

/** Refusing also closes access, in case it had been approved before. */
export async function rejectRequest(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = idOf(form);
  const request = await q.get<{ user_id: number; book_id: number }>("SELECT user_id, book_id FROM requests WHERE id = ?", id);
  if (!request) return { error: "required" };
  await transaction(async (tx) => {
    await tx.run(`UPDATE requests SET status = 'rejected', decided_at = ${NOW} WHERE id = ?`, id);
    await tx.run("DELETE FROM permissions WHERE user_id = ? AND book_id = ?", request.user_id, request.book_id);
  });
  revalidatePath("/", "layout");
  return { ok: "rejected" };
}

/* ---------------------------------------------------------------- Subjects & terms */

/** Swaps an item with its neighbour above or below, in a table ordered by position. */
async function move(table: "subjects" | "terms", idColumn: "key" | "id", id: string | number, step: number) {
  await transaction(async (tx) => {
    const rows = await tx.all<{ id: string | number }>(
      `SELECT ${idColumn} AS id FROM ${table} ORDER BY position, ${idColumn} FOR UPDATE`,
    );
    const index = rows.findIndex((row) => String(row.id) === String(id));
    const target = index + step;
    if (index < 0 || target < 0 || target >= rows.length) return;
    [rows[index], rows[target]] = [rows[target], rows[index]];
    for (const [position, row] of rows.entries()) {
      await tx.run(`UPDATE ${table} SET position = ? WHERE ${idColumn} = ?`, position, row.id);
    }
  });
}
const nextPosition = async (table: "subjects" | "terms") =>
  (await q.get<{ n: number }>(`SELECT COALESCE(MAX(position), -1) + 1 AS n FROM ${table}`))!.n;

export async function createSubject(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const name = text(form, "name");
  if (!validTitle(name)) return { error: "required" };
  const key = `s${randomUUID().slice(0, 8)}`;
  await q.run(
    "INSERT INTO subjects (key, name, tone, position) VALUES (?, ?, ?, ?)",
    key,
    name,
    toTone(text(form, "tone")),
    await nextPosition("subjects"),
  );
  return done();
}

export async function updateSubject(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const name = text(form, "name");
  if (!validTitle(name)) return { error: "required" };
  await q.run("UPDATE subjects SET name = ?, tone = ? WHERE key = ?", name, toTone(text(form, "tone")), text(form, "key"));
  return done();
}

export async function deleteSubject(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const key = text(form, "key");
  if (await q.get("SELECT 1 FROM books WHERE subject = ?", key)) return { error: "inUse" };
  await q.run("DELETE FROM subjects WHERE key = ?", key);
  return done("deleted");
}

export async function moveSubject(form: FormData): Promise<void> {
  await requireAdmin();
  await move("subjects", "key", text(form, "key"), Number(form.get("step")) < 0 ? -1 : 1);
  revalidatePath("/", "layout");
}

export async function createTerm(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const name = text(form, "name");
  if (!validTitle(name)) return { error: "required" };
  await q.run("INSERT INTO terms (name, position) VALUES (?, ?)", name, await nextPosition("terms"));
  return done();
}

export async function updateTerm(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const name = text(form, "name");
  if (!validTitle(name)) return { error: "required" };
  await q.run("UPDATE terms SET name = ? WHERE id = ?", name, idOf(form));
  return done();
}

export async function deleteTerm(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = idOf(form);
  if (await q.get("SELECT 1 FROM books WHERE term = ?", id)) return { error: "inUse" };
  await q.run("DELETE FROM terms WHERE id = ?", id);
  return done("deleted");
}

export async function moveTerm(form: FormData): Promise<void> {
  await requireAdmin();
  await move("terms", "id", idOf(form), Number(form.get("step")) < 0 ? -1 : 1);
  revalidatePath("/", "layout");
}

/* ---------------------------------------------------------------- Site texts */

const PUT_SETTING =
  "INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value";

/** Saves the texts of one language. A field left empty, or equal to the built-in text, is reset. */
export async function saveTexts(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  const locale = LOCALES.find((value) => value === form.get("locale"));
  if (!locale) return { error: "required" };
  await transaction(async (tx) => {
    for (const key of EDITABLE_KEYS) {
      const value = text(form, key).slice(0, MAX_TEXT);
      if (!value || value === messages[locale][key]) await tx.run("DELETE FROM settings WHERE key = ?", textSetting(locale, key));
      else await tx.run(PUT_SETTING, textSetting(locale, key), value);
    }
  });
  return done();
}

/* ---------------------------------------------------------------- Settings */

export async function saveSettings(_: ActionState, form: FormData): Promise<ActionState> {
  await requireAdmin();
  await transaction(async (tx) => {
    await tx.run(PUT_SETTING, "payment_info", text(form, "payment_info").slice(0, 2000));
    await tx.run(PUT_SETTING, "contact_phone", text(form, "contact_phone").slice(0, 40));
    await tx.run(PUT_SETTING, "contact_email", text(form, "contact_email").slice(0, 254));
  });
  return done();
}
