import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { STATE_COOKIE, VERIFIER_COOKIE, verifiedAccount } from "@/lib/google";

/**
 * Google sends the person back here. Anyone with a verified Google account may open an
 * account: it can browse and request books, but reads nothing until the admin approves.
 */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const store = await cookies();
  const state = store.get(STATE_COOKIE)?.value;
  const verifier = store.get(VERIFIER_COOKIE)?.value;
  store.delete(STATE_COOKIE);
  store.delete(VERIFIER_COOKIE);

  const code = params.get("code");
  if (!code || !state || !verifier || params.get("state") !== state) redirect("/login?error=googleFailed");

  const account = await verifiedAccount(request, code, verifier).catch(() => null);
  if (!account) redirect("/login?error=googleFailed");

  const conn = db();
  let user = conn.prepare("SELECT id FROM users WHERE email = ?").get(account.email) as { id: number } | undefined;
  let isNew = false;
  if (!user) {
    const result = conn
      .prepare("INSERT OR IGNORE INTO users (username, name, email, password_hash, role) VALUES (?, ?, ?, '', 'user')")
      .run(account.email, account.name, account.email);
    user = result.changes
      ? { id: Number(result.lastInsertRowid) }
      : (conn.prepare("SELECT id FROM users WHERE username = ?").get(account.email) as { id: number } | undefined);
    isNew = true;
  }
  if (!user) redirect("/login?error=googleFailed");

  await createSession(user.id);
  redirect(isNew ? "/?welcome=1" : "/");
}
