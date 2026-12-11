"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { type ActionState, readName } from "@/lib/forms";
import { getBook } from "@/lib/library";

// Reader actions. Each one checks the signed-in account itself.

/** Asks for a book. Asking again after a refusal puts it back in the queue. */
export async function requestBook(_: ActionState, form: FormData): Promise<ActionState> {
  const user = await requireUser();
  const book = getBook(Number(form.get("bookId")));
  if (!book || user.role === "admin") return { error: "required" };

  const conn = db();
  const owned = conn.prepare("SELECT 1 FROM permissions WHERE user_id = ? AND book_id = ?").get(user.id, book.id);
  if (owned) return { ok: "alreadyOwned" };

  conn
    .prepare(
      `INSERT INTO requests (user_id, book_id, status, price) VALUES (?, ?, 'pending', ?)
       ON CONFLICT (user_id, book_id) DO UPDATE SET
         status = 'pending', price = excluded.price, created_at = datetime('now'), decided_at = NULL`,
    )
    .run(user.id, book.id, book.price);
  revalidatePath("/", "layout");
  return { ok: "requestSent" };
}

export async function cancelRequest(_: ActionState, form: FormData): Promise<ActionState> {
  const user = await requireUser();
  db()
    .prepare("DELETE FROM requests WHERE user_id = ? AND book_id = ? AND status = 'pending'")
    .run(user.id, Number(form.get("bookId")));
  revalidatePath("/", "layout");
  return { ok: "requestCancelled" };
}

/** A reader may change the name shown to the admin and in the watermark (the email stays in it). */
export async function updateProfile(_: ActionState, form: FormData): Promise<ActionState> {
  const user = await requireUser();
  const name = readName(form);
  if (!name) return { error: "required" };
  db().prepare("UPDATE users SET name = ? WHERE id = ?").run(name, user.id);
  revalidatePath("/", "layout");
  return { ok: "saved" };
}
