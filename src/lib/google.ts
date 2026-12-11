import "server-only";
import { createHash, randomBytes } from "node:crypto";

// "Sign in with Google" — OAuth 2.0 authorization-code flow with PKCE, no extra library.
// Needs GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET (see README). APP_URL is optional and
// only needed behind a proxy, where the server can't see its own public address.

const AUTHORIZE = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN = "https://oauth2.googleapis.com/token";
const USERINFO = "https://openidconnect.googleapis.com/v1/userinfo";

export const STATE_COOKIE = "google_state";
export const VERIFIER_COOKIE = "google_verifier";

export const googleConfigured = () => Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);

export function callbackUrl(request: Request) {
  const origin = process.env.APP_URL?.replace(/\/+$/, "") || new URL(request.url).origin;
  return `${origin}/api/auth/google/callback`;
}

const base64url = (data: Buffer) => data.toString("base64url");

/** The Google consent URL, plus the two secrets the callback must find again in cookies. */
export function startSignIn(request: Request) {
  const state = base64url(randomBytes(24));
  const verifier = base64url(randomBytes(32));
  const url = new URL(AUTHORIZE);
  url.search = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID!,
    redirect_uri: callbackUrl(request),
    response_type: "code",
    scope: "openid email profile",
    state,
    code_challenge: base64url(createHash("sha256").update(verifier).digest()),
    code_challenge_method: "S256",
    prompt: "select_account",
  }).toString();
  return { url: url.toString(), state, verifier };
}

/** Exchanges the code for the account's verified email and display name, or returns null. */
export async function verifiedAccount(
  request: Request,
  code: string,
  verifier: string,
): Promise<{ email: string; name: string } | null> {
  const token = await fetch(TOKEN, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: process.env.GOOGLE_CLIENT_ID!,
      client_secret: process.env.GOOGLE_CLIENT_SECRET!,
      redirect_uri: callbackUrl(request),
      grant_type: "authorization_code",
      code_verifier: verifier,
    }),
    cache: "no-store",
  });
  if (!token.ok) return null;
  const { access_token } = (await token.json()) as { access_token?: string };
  if (!access_token) return null;

  const info = await fetch(USERINFO, { headers: { Authorization: `Bearer ${access_token}` }, cache: "no-store" });
  if (!info.ok) return null;
  const { email, email_verified, name } = (await info.json()) as {
    email?: string;
    email_verified?: boolean;
    name?: string;
  };
  if (!email || !email_verified) return null;
  const lower = email.toLowerCase();
  return { email: lower, name: (name?.trim() || lower.split("@")[0]).slice(0, 80) };
}
