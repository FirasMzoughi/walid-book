import type { MessageKey } from "./i18n";

export type ActionState = { error?: MessageKey; ok?: MessageKey };

export const text = (form: FormData, name: string) => String(form.get(name) ?? "").trim();

export const MIN_PASSWORD = 8;
export const MAX_PDF_BYTES = 100 * 1024 * 1024;

/** Lower-cased email, or null if the field is not a plausible address. */
export function readEmail(form: FormData): string | null {
  const email = text(form, "email").toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 254 ? email : null;
}

export function readName(form: FormData): string | null {
  const name = text(form, "name");
  return name && name.length <= 80 ? name : null;
}

/** The first administrator: Google email plus a fallback username and password. */
export function readAdminAccount(form: FormData) {
  const name = readName(form);
  const email = readEmail(form);
  const username = text(form, "username");
  const password = String(form.get("password") ?? "");
  if (!name) return { error: "required" as const };
  if (!email) return { error: "badEmail" as const };
  if (!/^[\p{L}\p{N}._@-]{3,60}$/u.test(username)) return { error: "badUsername" as const };
  if (password.length < MIN_PASSWORD) return { error: "shortPassword" as const };
  return { name, email, username, password };
}
