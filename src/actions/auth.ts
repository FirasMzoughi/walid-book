"use server";

import { redirect } from "next/navigation";
import { createSession, destroySession, hasUsers } from "@/lib/auth";
import { q } from "@/lib/db";
import { type ActionState, readAdminAccount } from "@/lib/forms";

// Everyone signs in with Google, administrators included: there is no password sign-in.

/** Creates the first administrator. Refused as soon as any account exists. */
export async function setupAdmin(_state: ActionState, form: FormData): Promise<ActionState> {
  const account = readAdminAccount(form);
  if ("error" in account) return account;
  if (await hasUsers()) redirect("/login");

  const created = await q.get<{ id: number }>(
    "INSERT INTO users (username, name, email, password_hash, role) VALUES (?, ?, ?, '', 'admin') RETURNING id",
    account.email,
    account.name,
    account.email,
  );
  await createSession(created!.id);
  redirect("/admin");
}

export async function logout() {
  await destroySession();
  redirect("/login");
}
