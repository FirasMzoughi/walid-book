import "server-only";
import { createHash, randomBytes } from "node:crypto";

// "Sign in with Google" through Supabase Auth: Supabase talks to Google, then sends the
// person back here with a one-time code (PKCE flow), which this server trades for the
// verified Google account. The library keeps its own session after that.
// Needs SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY, and the Google provider switched on in
// Supabase (see README). APP_URL is optional, only needed behind a proxy.

export const VERIFIER_COOKIE = "google_verifier";

const supabaseUrl = () => process.env.SUPABASE_URL?.replace(/\/+$/, "") ?? "";
const publishableKey = () => process.env.SUPABASE_PUBLISHABLE_KEY ?? "";

export const googleConfigured = () => Boolean(supabaseUrl() && publishableKey());

/** The address people reached the site by. Behind a proxy (Cloud Run) the server itself
 *  sees plain http, so the proxy's X-Forwarded-* headers win over request.url. */
function publicOrigin(request: Request) {
  const fixed = process.env.APP_URL?.replace(/\/+$/, "");
  if (fixed) return fixed;
  const url = new URL(request.url);
  const first = (name: string) => request.headers.get(name)?.split(",")[0]?.trim();
  const host = first("x-forwarded-host") || first("host") || url.host;
  const proto = first("x-forwarded-proto") || url.protocol.replace(/:$/, "");
  return `${proto}://${host}`;
}

export function callbackUrl(request: Request) {
  return `${publicOrigin(request)}/api/auth/google/callback`;
}

const base64url = (data: Buffer) => data.toString("base64url");

/** The Supabase → Google sign-in URL, plus the secret the callback must find again in a cookie. */
export function startSignIn(request: Request) {
  const verifier = base64url(randomBytes(32));
  const url = new URL(`${supabaseUrl()}/auth/v1/authorize`);
  url.search = new URLSearchParams({
    provider: "google",
    redirect_to: callbackUrl(request),
    code_challenge: base64url(createHash("sha256").update(verifier).digest()),
    code_challenge_method: "s256",
    // Passed on to Google: always let the person pick the account.
    prompt: "select_account",
  }).toString();
  return { url: url.toString(), verifier };
}

type SupabaseUser = {
  email?: string;
  email_confirmed_at?: string | null;
  user_metadata?: { full_name?: string; name?: string; email_verified?: boolean };
};

/** Exchanges the code for the account's verified email and display name, or returns null. */
export async function verifiedAccount(code: string, verifier: string): Promise<{ email: string; name: string } | null> {
  const response = await fetch(`${supabaseUrl()}/auth/v1/token?grant_type=pkce`, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: publishableKey() },
    body: JSON.stringify({ auth_code: code, code_verifier: verifier }),
    cache: "no-store",
  });
  if (!response.ok) return null;
  const { access_token, user } = (await response.json()) as { access_token?: string; user?: SupabaseUser };

  // The library keeps its own session; the Supabase one is not needed any more.
  if (access_token) {
    void fetch(`${supabaseUrl()}/auth/v1/logout`, {
      method: "POST",
      headers: { apikey: publishableKey(), Authorization: `Bearer ${access_token}` },
      cache: "no-store",
    }).catch(() => {});
  }

  const email = user?.email;
  const verified = Boolean(user?.email_confirmed_at || user?.user_metadata?.email_verified);
  if (!email || !verified) return null;
  const lower = email.toLowerCase();
  const name = user?.user_metadata?.full_name || user?.user_metadata?.name || "";
  return { email: lower, name: (name.trim() || lower.split("@")[0]).slice(0, 80) };
}
