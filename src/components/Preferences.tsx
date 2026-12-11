"use client";

import { useRouter } from "next/navigation";
import { LOCALES, type Locale } from "@/lib/i18n";
import { Icon } from "./icons";
import { useUI } from "./UIProvider";

const NAMES: Record<Locale, string> = { ar: "العربية", fr: "Français", en: "English" };

const remember = (name: string, value: string) => {
  document.cookie = `${name}=${value}; path=/; max-age=31536000; samesite=lax`;
};

export function Preferences() {
  const { t, locale } = useUI();
  const router = useRouter();

  function toggleTheme() {
    const root = document.documentElement;
    const current = root.dataset.theme ?? (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    const theme = current === "dark" ? "light" : "dark";
    root.dataset.theme = theme;
    remember("theme", theme);
  }

  return (
    <>
      <label className="lang" title={t.language}>
        <Icon.Globe />
        <select
          aria-label={t.language}
          value={locale}
          onChange={(event) => {
            remember("lang", event.target.value);
            router.refresh();
          }}
        >
          {LOCALES.map((value) => (
            <option key={value} value={value}>
              {NAMES[value]}
            </option>
          ))}
        </select>
      </label>
      <button type="button" className="icon-btn" onClick={toggleTheme} title={t.theme} aria-label={t.theme}>
        <Icon.Moon className="when-light" />
        <Icon.Sun className="when-dark" />
      </button>
    </>
  );
}
