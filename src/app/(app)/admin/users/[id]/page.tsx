import { notFound } from "next/navigation";
import { deleteUser, savePermissions, updateUser } from "@/actions/admin";
import { ActionForm } from "@/components/ActionForm";
import { Icon } from "@/components/icons";
import { Modal } from "@/components/Modal";
import { PermissionsEditor } from "@/components/PermissionsEditor";
import { RequestRow } from "@/components/RequestRow";
import { Crumbs, Field } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { initials } from "@/lib/format";
import { groupBySection, listBooks, listRequestsOf, listSections } from "@/lib/library";
import { getI18n } from "@/lib/locale";
import type { User } from "@/lib/types";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const row = db().prepare("SELECT name FROM users WHERE id = ?").get(Number((await params).id)) as
    | { name: string }
    | undefined;
  return { title: row?.name };
}

export default async function UserPage({ params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  const { t, locale } = await getI18n();
  const user = db()
    .prepare("SELECT id, username, name, email, role FROM users WHERE id = ?")
    .get(Number((await params).id)) as User | undefined;
  if (!user) notFound();

  const isSelf = user.id === admin.id;
  const requests = listRequestsOf(user.id);
  const granted = (
    db().prepare("SELECT book_id FROM permissions WHERE user_id = ?").all(user.id) as { book_id: number }[]
  ).map((row) => row.book_id);
  const groups = groupBySection(listSections(), listBooks())
    .filter((section) => section.books.length > 0)
    .map((section) => ({
      id: section.id,
      name: section.name,
      books: section.books.map((book) => ({ id: book.id, title: book.title })),
    }));

  return (
    <>
      <div className="page-head">
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <span className="avatar large">{initials(user.name)}</span>
          <div>
            <Crumbs items={[{ href: "/admin/users", label: t.users }]} />
            <h1 dir="auto">{user.name}</h1>
            <p className="lede" style={{ display: "flex", gap: 10, alignItems: "center" }}>
              <bdi>{user.email ?? user.username}</bdi>
              <span className={user.role === "admin" ? "pill accent" : "pill"}>
                {user.role === "admin" ? t.roleAdmin : t.roleUser}
              </span>
            </p>
          </div>
        </div>
      </div>

      <div className="split">
        <section className="panel">
          <div className="panel-head">
            <h2>{t.permissions}</h2>
            <p>{user.role === "admin" ? t.adminSeesAll : t.permissionsHint}</p>
          </div>
          <div className="panel-body">
            {requests.length > 0 && (
              <div className="user-requests">
                <h3 className="small-title">{t.requestsOf}</h3>
                <div className="req-list boxed">
                  {requests.map((request) => (
                    <RequestRow key={request.id} request={request} t={t} locale={locale} />
                  ))}
                </div>
              </div>
            )}
            {user.role === "admin" ? null : groups.length === 0 ? (
              <p className="muted">{t.noSections}</p>
            ) : (
              <ActionForm action={savePermissions} submit={t.save}>
                <input type="hidden" name="userId" value={user.id} />
                <PermissionsEditor groups={groups} granted={granted} />
              </ActionForm>
            )}
          </div>
        </section>

        <div className="stack">
          <section className="panel">
            <div className="panel-head">
              <h2>{t.accountSettings}</h2>
            </div>
            <div className="panel-body">
              <ActionForm action={updateUser} submit={t.save}>
                <input type="hidden" name="id" value={user.id} />
                <Field label={t.fullName}>
                  <input className="input" name="name" required maxLength={80} defaultValue={user.name} dir="auto" />
                </Field>
                <Field label={t.email} hint={t.emailHint}>
                  <input
                    className="input"
                    name="email"
                    type="email"
                    required
                    dir="ltr"
                    defaultValue={user.email ?? ""}
                    placeholder="name@gmail.com"
                  />
                </Field>
                {!isSelf && (
                  <Field label={t.role}>
                    <select className="input" name="role" defaultValue={user.role}>
                      <option value="user">{t.roleUser}</option>
                      <option value="admin">{t.roleAdmin}</option>
                    </select>
                  </Field>
                )}
                {user.role === "admin" && (
                  <Field label={t.fallbackPassword} hint={`${t.fallbackHint} ${t.newPasswordHint}`}>
                    <input className="input" name="password" type="password" minLength={8} autoComplete="new-password" />
                  </Field>
                )}
              </ActionForm>
            </div>
          </section>

          {!isSelf && (
            <section className="panel danger">
              <div className="panel-head">
                <h2>{t.dangerZone}</h2>
                <p>{t.dangerHint}</p>
              </div>
              <div className="panel-body">
                <Modal
                  title={t.deleteUser}
                  description={t.confirmDeleteUser}
                  label={t.dangerZone}
                  icon={<Icon.Trash />}
                  variant="secondary"
                >
                  <ActionForm action={deleteUser} submit={t.delete} variant="danger" cancel>
                    <input type="hidden" name="id" value={user.id} />
                  </ActionForm>
                </Modal>
              </div>
            </section>
          )}
        </div>
      </div>
    </>
  );
}
