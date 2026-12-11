"use server";

import { redirect } from "next/navigation";
import { createSession, destroySession, hasUsers } from "@/lib/auth";
import { db } from "@/lib/db";
import { type ActionState, readAdminAccount, text } from "@/lib/forms";
import { hashPassword, verifyPassword } from "@/lib/password";

// In-memory brake against password guessing.
const attempts = new Map<string, { count: number; until: number }>();
const MAX_ATTEMPTS = 8;
const LOCK_MS = 10 * 60 * 1000;

/** Password sign-in, kept for administrators only. Readers sign in with Google. */
export async function login(_state: ActionState, form: FormData): Promise<ActionState> {
  const username = text(form, "username");
  const password = String(form.get("password") ?? "");
  const key = username.toLowerCase();

  const entry = attempts.get(key);
  if (entry && entry.until > Date.now() && entry.count >= MAX_ATTEMPTS) return { error: "tooMany" };

  const row = db()
    .prepare("SELECT id, password_hash FROM users WHERE username = ? AND role = 'admin'")
    .get(username) as { id: number; password_hash: string } | undefined;

  if (!row || !(await verifyPassword(password, row.password_hash))) {
    const count = entry && entry.until > Date.now() ? entry.count + 1 : 1;
    attempts.set(key, { count, until: Date.now() + LOCK_MS });
    return { error: "badLogin" };
  }

  attempts.delete(key);
  await createSession(row.id);
  redirect("/");
}

/** Creates the first administrator. Refused as soon as any account exists. */
export async function setupAdmin(_state: ActionState, form: FormData): Promise<ActionState> {
  const account = readAdminAccount(form);
  if ("error" in account) return account;
  const hash = await hashPassword(account.password);
  if (hasUsers()) redirect("/login");

  const result = db()
    .prepare("INSERT INTO users (username, name, email, password_hash, role) VALUES (?, ?, ?, ?, 'admin')")
    .run(account.username, account.name, account.email, hash);
  await createSession(Number(result.lastInsertRowid));
  redirect("/admin");
}

export async function logout() {
  await destroySession();
  redirect("/login");
}
