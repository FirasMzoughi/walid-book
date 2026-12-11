import Link from "next/link";
import type { Messages } from "@/lib/i18n";
import { Icon } from "./icons";

/** Switches between the classes list and the subjects & terms the admin writes. */
export function AdminCatalogTabs({ current, t }: { current: "sections" | "catalog"; t: Messages }) {
  const tabs = [
    { key: "sections", href: "/admin/sections", label: t.sectionsTab, icon: <Icon.Layers /> },
    { key: "catalog", href: "/admin/catalog", label: t.catalogTab, icon: <Icon.Tag /> },
  ];
  return (
    <nav className="subtabs">
      {tabs.map((tab) => (
        <Link
          key={tab.key}
          href={tab.href}
          className="subtab"
          aria-current={current === tab.key ? "page" : undefined}
        >
          {tab.icon}
          {tab.label}
        </Link>
      ))}
    </nav>
  );
}
