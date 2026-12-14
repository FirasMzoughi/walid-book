import type { MessageKey } from "./i18n";

/** `id` is the row just created, for forms that go on working with it. */
export type ActionState = { error?: MessageKey; ok?: MessageKey; id?: number };

export const text = (form: FormData, name: string) => String(form.get(name) ?? "").trim();

/** A database id from a form field or URL: a whole number that fits Postgres "integer", else 0 (matches nothing). */
export const intOf = (value: unknown) => {
  const n = Number(value);
  return Number.isInteger(n) && Math.abs(n) < 2 ** 31 ? n : 0;
};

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

/** The first administrator: a name and the Gmail address they will sign in with. */
export function readAdminAccount(form: FormData) {
  const name = readName(form);
  const email = readEmail(form);
  if (!name) return { error: "required" as const };
  if (!email) return { error: "badEmail" as const };
  return { name, email };
}
