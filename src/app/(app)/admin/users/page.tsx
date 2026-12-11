import Link from "next/link";
import { createUser } from "@/actions/admin";
import { ActionForm } from "@/components/ActionForm";
import { Icon } from "@/components/icons";
import { Modal } from "@/components/Modal";
import { Empty, Field } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatDate, initials } from "@/lib/format";
import { getI18n } from "@/lib/locale";
import type { User } from "@/lib/types";

export async function generateMetadata() {
  return { title: (await getI18n()).t.users };
}

export default async function UsersPage() {
  await requireAdmin();
  const { t, locale } = await getI18n();
  const users = db()
    .prepare(
      `SELECT u.id, u.username, u.name, u.email, u.role, u.created_at,
              (SELECT COUNT(*) FROM permissions p WHERE p.user_id = u.id) AS books,
              (SELECT COUNT(*) FROM requests r WHERE r.user_id = u.id AND r.status = 'pending') AS pending
       FROM users u ORDER BY u.role, u.created_at DESC`,
    )
    .all() as (User & { books: number; pending: number; created_at: string })[];

  return (
    <>
      <div className="page-head">
        <div>
          <p className="eyebrow">{t.admin}</p>
          <h1>{t.users}</h1>
        </div>
        <Modal title={t.newUser} label={t.newUser} icon={<Icon.Plus />} variant="primary">
          <ActionForm action={createUser} submit={t.create} cancel resetOnSuccess>
            <Field label={t.fullName}>
              <input className="input" name="name" required maxLength={80} dir="auto" autoComplete="off" />
            </Field>
            <Field label={t.email} hint={t.emailHint}>
              <input className="input" name="email" type="email" required dir="ltr" autoComplete="off" placeholder="name@gmail.com" />
            </Field>
            <Field label={t.role}>
              <select className="input" name="role" defaultValue="user">
                <option value="user">{t.roleUser}</option>
                <option value="admin">{t.roleAdmin}</option>
              </select>
            </Field>
          </ActionForm>
        </Modal>
      </div>

      {users.length === 0 ? (
        <Empty icon={<Icon.Users />} title={t.users} />
      ) : (
        <div className="list">
          <div className="list-row list-head users-grid">
            <span>{t.user}</span>
            <span className="hide-sm">{t.role}</span>
            <span className="hide-sm">{t.books}</span>
            <span className="hide-sm">{t.joined}</span>
            <span />
          </div>
          {users.map((user) => (
            <Link key={user.id} href={`/admin/users/${user.id}`} className="list-row users-grid">
              <span className="row-main">
                <span className="avatar">{initials(user.name)}</span>
                <span>
                  <strong dir="auto">{user.name}</strong>
                  <small>
                    <bdi>{user.email ?? user.username}</bdi>
                  </small>
                </span>
              </span>
              <span className="hide-sm">
                <span className={user.role === "admin" ? "pill accent" : "pill"}>
                  {user.role === "admin" ? t.roleAdmin : t.roleUser}
                </span>
              </span>
              <span className="hide-sm num muted">
                {user.role === "admin" ? t.allBooks : user.books}
                {user.pending > 0 && (
                  <span className="pill warn num" title={t.statusPending}>
                    <Icon.Clock />
                    {user.pending}
                  </span>
                )}
              </span>
              <span className="hide-sm muted small">{formatDate(user.created_at, locale)}</span>
              <Icon.ChevronEnd />
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
