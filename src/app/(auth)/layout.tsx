import Link from "next/link";
import { Icon } from "@/components/icons";
import { Preferences } from "@/components/Preferences";
import { Steps } from "@/components/Steps";
import { Brand } from "@/components/ui";
import { getI18n } from "@/lib/locale";

// Height %, width px, colour — a hand-arranged row of spines, the last one leaning.
const SPINES: [number, number, string][] = [
  [64, 22, "#ffd23f"], [80, 32, "#f7941d"], [71, 18, "#ffffff"], [90, 26, "#3aa845"],
  [67, 24, "#8a5bc6"], [95, 36, "#e5483c"], [76, 20, "#fff5cc"], [86, 28, "#ffd23f"],
  [60, 22, "#f7941d"], [82, 26, "#ddf0f2"], [72, 30, "#3aa845"], [88, 22, "#ffab45"],
];

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  const { t } = await getI18n();
  return (
    <div className="auth">
      <aside className="auth-art" aria-hidden="true">
        <div>
          <span className="art-badge">
            <Icon.Infinity />
            {t.lifetimeLong}
          </span>
          <h2>{t.artTitle}</h2>
          <p>{t.artText}</p>
          <Steps t={t} variant="art" />
        </div>
        <div>
          <div className="shelf-art">
            {SPINES.map(([height, width, color], index) => (
              <span
                key={index}
                className={index === SPINES.length - 1 ? "lean" : undefined}
                style={{ height: `${height}%`, width, background: color }}
              />
            ))}
          </div>
          <div className="shelf-board" />
        </div>
      </aside>
      <main className="auth-main">
        <div className="auth-top">
          <Brand name={t.appName} />
          <div style={{ display: "flex", gap: 4 }}>
            <Preferences />
          </div>
        </div>
        <div className="auth-card">{children}</div>
        <p className="auth-legal">
          <Link href="/privacy">{t.privacy}</Link>
          <Link href="/terms">{t.termsOfUse}</Link>
        </p>
      </main>
    </div>
  );
}
