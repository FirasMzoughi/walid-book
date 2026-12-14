import Link from "next/link";
import { getUser } from "@/lib/auth";
import { getI18n } from "@/lib/locale";
import { Icon } from "./icons";
import { Preferences } from "./Preferences";
import { SiteFooter } from "./SiteFooter";
import { Brand } from "./ui";

/** The frame of the pages anyone may open without signing in: home, privacy, terms. */
export async function PublicShell({ children }: { children: React.ReactNode }) {
  const [{ t }, user] = await Promise.all([getI18n(), getUser()]);
  return (
    <>
      <header className="topbar">
        <div className="topbar-inner">
          <Brand name={t.appName} />
          <div className="topbar-end">
            <Preferences />
            <Link href={user ? "/" : "/login"} className="btn btn-primary public-login">
              {user ? <Icon.Bag /> : <Icon.Users />}
              <span>{user ? t.browseStore : t.login}</span>
            </Link>
          </div>
        </div>
      </header>
      <main className="container">{children}</main>
      <SiteFooter t={t} />
    </>
  );
}
