import Link from "next/link";
import { logout } from "@/actions/auth";
import { updateProfile } from "@/actions/store";
import { ActionForm } from "@/components/ActionForm";
import { Icon } from "@/components/icons";
import { BookTags, Cover, Field, StatusBadge } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { findSubject, formatPrice } from "@/lib/catalog";
import { q } from "@/lib/db";
import { formatDate, initials } from "@/lib/format";
import { coverVersion, getCatalog, getSettings, listBooksFor, listRequestsOf } from "@/lib/library";
import { getI18n } from "@/lib/locale";

export async function generateMetadata() {
  return { title: (await getI18n()).t.profile };
}

export default async function ProfilePage() {
  const user = await requireUser();
  const { t, locale } = await getI18n();
  const [row, books, requests, settings, catalog] = await Promise.all([
    q.get<{ created_at: string }>("SELECT created_at FROM users WHERE id = ?", user.id),
    user.role === "admin" ? [] : listBooksFor(user),
    listRequestsOf(user.id),
    getSettings(),
    getCatalog(t),
  ]);
  const created_at = row!.created_at;
  const pending = requests.filter((request) => request.status === "pending").length;
  const spent = requests
    .filter((request) => request.status === "approved")
    .reduce((sum, request) => sum + request.price, 0);

  const stats = [
    { icon: <Icon.BookOpen />, value: String(books.length), label: t.ownedBooks, tone: "teal" },
    { icon: <Icon.Clock />, value: String(pending), label: t.pendingShort, tone: "orange" },
    { icon: <Icon.Coins />, value: formatPrice(spent, locale, "0"), label: t.totalSpent, tone: "green" },
  ];

  return (
    <>
      <section className="profile-hero">
        <span className="profile-avatar">{initials(user.name)}</span>
        <div className="profile-id">
          <p className="eyebrow">
            <Icon.Users />
            {t.profile}
          </p>
          <h1 dir="auto">{user.name}</h1>
          <p className="profile-meta">
            <span>
              <Icon.Mail />
              <bdi>{user.email ?? user.username}</bdi>
            </span>
            <span>
              <Icon.Clock />
              {t.memberSince} {formatDate(created_at, locale)}
            </span>
          </p>
        </div>
        <form action={logout} className="profile-logout">
          <button type="submit" className="btn btn-secondary">
            <Icon.Logout />
            {t.logout}
          </button>
        </form>
      </section>

      <div className="profile-stats">
        {stats.map((stat) => (
          <div key={stat.label} className={`pstat tone-${stat.tone}`}>
            <span className="pstat-icon">{stat.icon}</span>
            <span className="pstat-value num">{stat.value}</span>
            <span className="pstat-label">{stat.label}</span>
          </div>
        ))}
      </div>

      <div className="split">
        <div className="stack">
          {user.role !== "admin" && (
            <section className="panel">
              <div className="panel-head row">
                <h2>{t.myBooks}</h2>
                <Link href="/my" className="link-btn">
                  {t.viewAll}
                  <Icon.ChevronEnd />
                </Link>
              </div>
              <div className="panel-body">
                {books.length === 0 ? (
                  <div className="profile-empty">
                    <p className="muted">{t.noOwned}</p>
                    <Link href="/" className="btn btn-primary">
                      <Icon.Bag />
                      {t.browseStore}
                    </Link>
                  </div>
                ) : (
                  <div className="owned-grid">
                    {books.map((book) => (
                      <Link key={book.id} href={`/read/${book.id}`} className={`owned tone-${findSubject(catalog, book.subject, t).tone}`}>
                        <Cover id={book.id} version={coverVersion(book)} />
                        <span className="owned-info">
                          <strong dir="auto">{book.title}</strong>
                          <BookTags subject={book.subject} term={book.term} catalog={catalog} t={t} />
                          <span className="owned-read">
                            <Icon.BookOpen />
                            {t.readNow}
                          </span>
                        </span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </section>
          )}

          <section className="panel">
            <div className="panel-head">
              <h2>{t.requestHistory}</h2>
            </div>
            <div className="panel-body flush">
              {requests.length === 0 ? (
                <p className="muted profile-pad">{t.noRequests}</p>
              ) : (
                <div className="history">
                  {requests.map((request) => (
                    <Link key={request.id} href={`/books/${request.book_id}`} className="history-row">
                      <span className="thumb">
                        <Cover id={request.book_id} version={request.book_file.slice(0, 8)} />
                      </span>
                      <span className="history-main">
                        <strong dir="auto">{request.book_title}</strong>
                        <small dir="auto">
                          {request.section_name} · {formatDate(request.created_at, locale)}
                        </small>
                      </span>
                      <span className="num history-price">{formatPrice(request.price, locale, t.noPrice)}</span>
                      <StatusBadge status={request.status} t={t} />
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>

        <div className="stack">
          <section className="panel">
            <div className="panel-head">
              <h2>{t.accountSettings}</h2>
            </div>
            <div className="panel-body">
              <ActionForm action={updateProfile} submit={t.save}>
                <Field label={t.displayName} hint={t.displayNameHint}>
                  <input className="input" name="name" required maxLength={80} defaultValue={user.name} dir="auto" />
                </Field>
                <Field label={t.email} hint={t.emailLocked}>
                  <input className="input" value={user.email ?? user.username} readOnly disabled dir="ltr" />
                </Field>
              </ActionForm>
              <p className="google-note">
                <Icon.Shield />
                {t.signedInWith}
              </p>
            </div>
          </section>

          <section className="panel help-card">
            <div className="panel-head">
              <h2>{t.needHelp}</h2>
              <p>{t.needHelpText}</p>
            </div>
            <div className="panel-body">
              <div className="pay-info">
                <h3>{t.howToPay}</h3>
                <p dir="auto">{settings.payment_info || t.paymentDefault}</p>
              </div>
              {(settings.contact_phone || settings.contact_email) && (
                <div className="contact-links">
                  {settings.contact_phone && (
                    <a href={`tel:${settings.contact_phone.replace(/[^\d+]/g, "")}`}>
                      <Icon.Phone />
                      <bdi>{settings.contact_phone}</bdi>
                    </a>
                  )}
                  {settings.contact_email && (
                    <a href={`mailto:${settings.contact_email}`}>
                      <Icon.Mail />
                      <bdi>{settings.contact_email}</bdi>
                    </a>
                  )}
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
