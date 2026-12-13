import Link from "next/link";
import type { Messages } from "@/lib/i18n";

/** On every page: Google checks that the home page links to the privacy policy. */
export function SiteFooter({ t }: { t: Messages }) {
  return (
    <footer className="site-footer">
      <span>
        © {new Date().getFullYear()} {t.appName} · {t.rightsReserved}
      </span>
      <nav>
        <Link href="/privacy">{t.privacy}</Link>
        <Link href="/terms">{t.termsOfUse}</Link>
      </nav>
    </footer>
  );
}
