import "server-only";
import { cookies } from "next/headers";
import { cache } from "react";
import { q } from "./db";
import { LOCALES, type Locale, type Messages, messages } from "./i18n";
import { EDITABLE_KEYS, textSetting } from "./texts";

export async function getLocale(): Promise<Locale> {
  const value = (await cookies()).get("lang")?.value;
  return LOCALES.find((locale) => locale === value) ?? "ar";
}

/** The built-in messages with the administrator's rewritten texts for this language on top. */
const messagesFor = cache(async (locale: Locale): Promise<Messages> => {
  const rows = await q.all<{ key: string; value: string }>(
    "SELECT key, value FROM settings WHERE key LIKE ?",
    `text_${locale}_%`,
  );
  const overrides: Partial<Record<string, string>> = {};
  for (const key of EDITABLE_KEYS) {
    const value = rows.find((row) => row.key === textSetting(locale, key))?.value;
    if (value) overrides[key] = value;
  }
  return { ...messages[locale], ...overrides };
});

export async function getI18n() {
  const locale = await getLocale();
  return { locale, t: await messagesFor(locale), dir: locale === "ar" ? ("rtl" as const) : ("ltr" as const) };
}
