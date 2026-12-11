import Link from "next/link";
import { Fragment } from "react";
import { type Catalog, findSubject, findTerm } from "@/lib/catalog";
import type { Messages } from "@/lib/i18n";
import type { Ownership, RequestStatus } from "@/lib/types";
import { Icon } from "./icons";

export function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      {children}
      {hint && <span className="hint">{hint}</span>}
    </label>
  );
}

export function Empty({ icon, title, hint }: { icon: React.ReactNode; title: string; hint?: string }) {
  return (
    <div className="empty">
      <span className="empty-icon">{icon}</span>
      <strong>{title}</strong>
      {hint && <span>{hint}</span>}
    </div>
  );
}

export function Brand({ name }: { name: string }) {
  return (
    <Link href="/" className="brand">
      <span className="brand-mark">
        <Icon.Books />
      </span>
      <span className="brand-name">{name}</span>
    </Link>
  );
}

export function Cover({ id, version }: { id: number; version: string }) {
  return (
    <div className="book-cover">
      {/* eslint-disable-next-line @next/next/no-img-element -- private image, served per user */}
      <img src={`/api/books/${id}/cover?v=${version}`} alt="" loading="lazy" draggable={false} />
    </div>
  );
}

/** Built-in subjects keep their own pictures; the administrator's new ones get a label. */
export function SubjectIcon({ subject }: { subject: string }) {
  if (subject === "math") return <Icon.Calculator />;
  if (subject === "science") return <Icon.Flask />;
  if (["arabic", "french", "english"].includes(subject)) return <Icon.BookOpen />;
  return <Icon.Tag />;
}

/** Subject and term chips, coloured per subject. */
export function BookTags({
  subject,
  term,
  catalog,
  t,
}: {
  subject: string;
  term: number;
  catalog: Catalog;
  t: Messages;
}) {
  const info = findSubject(catalog, subject, t);
  return (
    <span className="tags">
      <span className={`tag tone tone-${info.tone}`}>
        <SubjectIcon subject={subject} />
        <bdi>{info.name}</bdi>
      </span>
      <span className="tag">
        <bdi>{findTerm(catalog, term, t)}</bdi>
      </span>
    </span>
  );
}

export function StatusBadge({ status, t }: { status: Ownership | RequestStatus; t: Messages }) {
  if (status === "owned" || status === "approved")
    return (
      <span className="status ok">
        <Icon.CheckCircle />
        {status === "owned" ? t.statusOwned : t.approved}
      </span>
    );
  if (status === "pending")
    return (
      <span className="status wait">
        <Icon.Clock />
        {t.statusPending}
      </span>
    );
  if (status === "rejected")
    return (
      <span className="status no">
        <Icon.XCircle />
        {t.statusRejected}
      </span>
    );
  return null;
}

export function Crumbs({ items }: { items: { href: string; label: string }[] }) {
  return (
    <nav className="crumbs">
      {items.map((item) => (
        <Fragment key={item.href}>
          <Link href={item.href}>{item.label}</Link>
          <Icon.ChevronEnd />
        </Fragment>
      ))}
    </nav>
  );
}
