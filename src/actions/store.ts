"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { NOW, q } from "@/lib/db";
import { type ActionState, intOf, readName } from "@/lib/forms";
import { accessTo, getBook } from "@/lib/library";

// Reader actions. Each one checks the signed-in account itself.

/** Asks for a book. Asking again after a refusal puts it back in the queue. */
export async function requestBook(_: ActionState, form: FormData): Promise<ActionState> {
  const user = await requireUser();
  const book = await getBook(Number(form.get("bookId")));
  if (!book || user.role === "admin") return { error: "required" };

  // Theirs, or free for everyone: there is nothing to ask for.
  if ((await accessTo(user, book)) !== "preview") return { ok: "alreadyOwned" };

  await q.run(
    `INSERT INTO requests (user_id, book_id, status, price) VALUES (?, ?, 'pending', ?)
     ON CONFLICT (user_id, book_id) DO UPDATE SET
       status = 'pending', price = excluded.price, created_at = ${NOW}, decided_at = NULL`,
    user.id,
    book.id,
    book.price,
  );
  revalidatePath("/", "layout");
  return { ok: "requestSent" };
}

export async function cancelRequest(_: ActionState, form: FormData): Promise<ActionState> {
  const user = await requireUser();
  const bookId = intOf(form.get("bookId"));
  await q.run("DELETE FROM requests WHERE user_id = ? AND book_id = ? AND status = 'pending'", user.id, bookId);
  revalidatePath("/", "layout");
  return { ok: "requestCancelled" };
}

/** A reader may change the name shown to the admin. */
export async function updateProfile(_: ActionState, form: FormData): Promise<ActionState> {
  const user = await requireUser();
  const name = readName(form);
  if (!name) return { error: "required" };
  await q.run("UPDATE users SET name = ? WHERE id = ?", name, user.id);
  revalidatePath("/", "layout");
  return { ok: "saved" };
}
