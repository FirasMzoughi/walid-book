import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { q } from "./db";
import type { User } from "./types";

const COOKIE = "session";
const MAX_AGE = 60 * 60 * 24 * 7; // 7 days

const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");

export async function createSession(userId: number) {
  const token = randomBytes(32).toString("base64url");
  await q.run("DELETE FROM sessions WHERE expires_at < ?", Date.now());
  await q.run(
    "INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)",
    sha256(token),
    userId,
    Date.now() + MAX_AGE * 1000,
  );

  const https = (await headers()).get("x-forwarded-proto")?.startsWith("https") ?? false;
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: https,
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function destroySession() {
  const store = await cookies();
  const token = store.get(COOKIE)?.value;
  if (token) await q.run("DELETE FROM sessions WHERE token_hash = ?", sha256(token));
  store.delete(COOKIE);
}

export const getUser = cache(async (): Promise<User | null> => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const user = await q.get<User>(
    `SELECT u.id, u.username, u.name, u.email, u.role FROM sessions s
     JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = ? AND s.expires_at > ?`,
    sha256(token),
    Date.now(),
  );
  return user ?? null;
});

export async function hasUsers(): Promise<boolean> {
  return (await q.get("SELECT 1 FROM users LIMIT 1")) !== undefined;
}

export async function requireUser(): Promise<User> {
  const user = await getUser();
  if (!user) redirect((await hasUsers()) ? "/login" : "/setup");
  return user;
}

export async function requireAdmin(): Promise<User> {
  const user = await requireUser();
  if (user.role !== "admin") redirect("/");
  return user;
}
