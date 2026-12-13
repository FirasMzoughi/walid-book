import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createSession } from "@/lib/auth";
import { q } from "@/lib/db";
import { VERIFIER_COOKIE, verifiedAccount } from "@/lib/google";

/**
 * Supabase sends the person back here after Google. Anyone with a verified Google account
 * may open an account: it can browse and request books, but reads nothing until the admin
 * approves.
 */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const store = await cookies();
  const verifier = store.get(VERIFIER_COOKIE)?.value;
  store.delete(VERIFIER_COOKIE);

  const code = params.get("code");
  if (!code || !verifier) redirect("/login?error=googleFailed");

  const account = await verifiedAccount(code, verifier).catch(() => null);
  if (!account) redirect("/login?error=googleFailed");

  let user = await q.get<{ id: number }>("SELECT id FROM users WHERE lower(email) = ?", account.email);
  let isNew = false;
  if (!user) {
    user =
      (await q.get<{ id: number }>(
        `INSERT INTO users (username, name, email, password_hash, role) VALUES (?, ?, ?, '', 'user')
         ON CONFLICT DO NOTHING RETURNING id`,
        account.email,
        account.name,
        account.email,
      )) ?? (await q.get<{ id: number }>("SELECT id FROM users WHERE lower(username) = ?", account.email));
    isNew = true;
  }
  if (!user) redirect("/login?error=googleFailed");

  await createSession(user.id);
  redirect(isNew ? "/?welcome=1" : "/");
}
