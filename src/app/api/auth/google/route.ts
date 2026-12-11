import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { STATE_COOKIE, VERIFIER_COOKIE, googleConfigured, startSignIn } from "@/lib/google";

export async function GET(request: Request) {
  if (!googleConfigured()) redirect("/login?error=googleNotConfigured");

  const { url, state, verifier } = startSignIn(request);
  const https = (await headers()).get("x-forwarded-proto")?.startsWith("https") ?? false;
  const store = await cookies();
  // Short-lived and "lax", so they come back with Google's top-level redirect.
  const options = { httpOnly: true, sameSite: "lax" as const, secure: https, path: "/", maxAge: 600 };
  store.set(STATE_COOKIE, state, options);
  store.set(VERIFIER_COOKIE, verifier, options);
  redirect(url);
}
