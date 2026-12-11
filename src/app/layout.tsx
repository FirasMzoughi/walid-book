import type { Metadata } from "next";
import { Cairo } from "next/font/google";
import { cookies } from "next/headers";
import { UIProvider } from "@/components/UIProvider";
import { getI18n } from "@/lib/locale";
import "./globals.css";

// One rounded, bold Arabic family for text and headings: friendly, like a classroom poster.
const sans = Cairo({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700", "800", "900"],
  variable: "--font-sans",
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getI18n();
  return { title: { default: t.appName, template: `%s · ${t.appName}` }, robots: { index: false } };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { locale, dir, t } = await getI18n();
  const saved = (await cookies()).get("theme")?.value;
  const theme = saved === "dark" || saved === "light" ? saved : undefined;

  return (
    <html lang={locale} dir={dir} data-theme={theme} className={sans.variable}>
      <body>
        <UIProvider t={t} locale={locale}>
          {children}
        </UIProvider>
      </body>
    </html>
  );
}
