import Link from "next/link";
import { logout } from "@/actions/auth";
import { db } from "@/lib/db";
import { initials } from "@/lib/format";
import { pendingCount } from "@/lib/library";
import { getI18n } from "@/lib/locale";
import type { User } from "@/lib/types";
import { Icon } from "./icons";
import { Nav } from "./Nav";
import { Preferences } from "./Preferences";
import { Brand } from "./ui";

export async function Header({ user }: { user: User }) {
  const { t } = await getI18n();
  const admin = user.role === "admin";
  // Admins see the queue waiting for them; readers see their own requests in progress.
  const pending = admin
    ? pendingCount()
    : (
        db().prepare("SELECT COUNT(*) AS n FROM requests WHERE user_id = ? AND status = 'pending'").get(user.id) as {
          n: number;
        }
      ).n;

  return (
    <header className="topbar">
      <div className="topbar-inner">
        <Brand name={t.appName} />
        <Nav admin={admin} pending={pending} />
        <div className="topbar-end">
          <Preferences />
          <div className="user-chip">
            <Link href="/profile" className="user-link" title={t.profile} aria-label={t.profile}>
              <span className="avatar">{initials(user.name)}</span>
              <span className="user-chip-name">
                <strong dir="auto">{user.name}</strong>
                <small>{admin ? t.roleAdmin : t.roleUser}</small>
              </span>
            </Link>
            <form action={logout}>
              <button className="icon-btn" type="submit" title={t.logout} aria-label={t.logout}>
                <Icon.Logout />
              </button>
            </form>
          </div>
        </div>
      </div>
    </header>
  );
}
