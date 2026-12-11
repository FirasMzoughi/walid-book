"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "./icons";
import { useUI } from "./UIProvider";

export function Nav({ admin, pending }: { admin: boolean; pending: number }) {
  const { t } = useUI();
  const path = usePathname();

  const tabs = admin
    ? [
        { href: "/admin", label: t.dashboard, icon: <Icon.Grid />, active: path === "/admin" },
        {
          href: "/admin/requests",
          label: t.requests,
          icon: <Icon.Inbox />,
          active: path.startsWith("/admin/requests"),
          badge: pending,
        },
        {
          href: "/admin/sections",
          label: t.sectionsAndBooks,
          icon: <Icon.Layers />,
          active: path.startsWith("/admin/sections") || path.startsWith("/admin/catalog"),
        },
        { href: "/admin/users", label: t.users, icon: <Icon.Users />, active: path.startsWith("/admin/users") },
        { href: "/admin/settings", label: t.settings, icon: <Icon.Gear />, active: path.startsWith("/admin/settings") },
        { href: "/", label: t.store, icon: <Icon.Bag />, active: path === "/" || path.startsWith("/books") },
      ]
    : [
        { href: "/", label: t.store, icon: <Icon.Bag />, active: path === "/" || path.startsWith("/books") },
        { href: "/my", label: t.myBooks, icon: <Icon.BookOpen />, active: path.startsWith("/my"), badge: pending },
        { href: "/profile", label: t.profile, icon: <Icon.Users />, active: path.startsWith("/profile") },
        { href: "/help", label: t.help, icon: <Icon.Help />, active: path.startsWith("/help") },
      ];

  return (
    <nav className="tabs">
      {tabs.map((tab) => (
        <Link key={tab.href} href={tab.href} className="tab" aria-current={tab.active ? "page" : undefined}>
          {tab.icon}
          {tab.label}
          {"badge" in tab && tab.badge ? <span className="tab-badge num">{tab.badge}</span> : null}
        </Link>
      ))}
    </nav>
  );
}
