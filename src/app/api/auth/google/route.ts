import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { VERIFIER_COOKIE, googleConfigured, startSignIn } from "@/lib/google";

export async function GET(request: Request) {
  if (!googleConfigured()) redirect("/login?error=googleNotConfigured");

  // Sign in on one address only (CANONICAL_HOST, e.g. www.maktabatwalid.com): it is the one in
  // Supabase's redirect list, and the verifier cookie must be set on the host the callback hits.
  const canonical = process.env.CANONICAL_HOST;
  const host = (await headers()).get("x-forwarded-host")?.split(",")[0]?.trim() || (await headers()).get("host");
  if (canonical && host && host !== canonical && !host.startsWith("localhost")) {
    redirect(`https://${canonical}/api/auth/google`);
  }

  const { url, verifier } = startSignIn(request);
  const https = (await headers()).get("x-forwarded-proto")?.startsWith("https") ?? false;
  // Short-lived and "lax", so it comes back with the top-level redirect from Supabase.
  (await cookies()).set(VERIFIER_COOKIE, verifier, { httpOnly: true, sameSite: "lax", secure: https, path: "/", maxAge: 600 });
  redirect(url);
}
