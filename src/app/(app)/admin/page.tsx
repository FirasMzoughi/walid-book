import Link from "next/link";
import { RequestRow } from "@/components/RequestRow";
import { Icon } from "@/components/icons";
import { Cover, Empty } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { formatPrice } from "@/lib/catalog";
import { q } from "@/lib/db";
import { formatDate, initials } from "@/lib/format";
import { countReaders, countRequests, listBooks, listRequests, listSections } from "@/lib/library";
import { getI18n } from "@/lib/locale";

export async function generateMetadata() {
  return { title: (await getI18n()).t.dashboard };
}

export default async function DashboardPage() {
  const admin = await requireAdmin();
  const { t, locale } = await getI18n();
  const [counts, pending, revenueRow, unlockedRow, top, newcomers, readers, books, sections] = await Promise.all([
    countRequests(),
    listRequests("pending", 6),
    q.get<{ total: number }>("SELECT COALESCE(SUM(price), 0)::float8 AS total FROM requests WHERE status = 'approved'"),
    q.get<{ n: number }>(
      "SELECT COUNT(*)::int AS n FROM permissions p JOIN users u ON u.id = p.user_id WHERE u.role = 'user'",
    ),
    q.all<{ id: number; title: string; file: string; section: string; n: number }>(
      `SELECT b.id, b.title, b.file, s.name AS section, COUNT(r.id)::int AS n
       FROM books b JOIN sections s ON s.id = b.section_id
       JOIN requests r ON r.book_id = b.id AND r.status != 'rejected'
       GROUP BY b.id, s.name ORDER BY n DESC, b.title LIMIT 5`,
    ),
    q.all<{ id: number; name: string; email: string | null; created_at: string }>(
      "SELECT id, name, email, created_at FROM users WHERE role = 'user' ORDER BY created_at DESC, id DESC LIMIT 5",
    ),
    countReaders(),
    listBooks(),
    listSections(),
  ]);
  const revenue = revenueRow!.total;
  const unlocked = unlockedRow!.n;
  const maxTop = Math.max(1, ...top.map((row) => row.n));

  const stats = [
    { icon: <Icon.Inbox />, label: t.pendingRequests, value: String(counts.pending), href: "/admin/requests", tone: "warn" },
    { icon: <Icon.Coins />, label: t.revenue, value: formatPrice(revenue, locale, "0"), href: "/admin/requests?status=approved", tone: "ok" },
    { icon: <Icon.CheckCircle />, label: t.copiesSold, value: String(unlocked), href: "/admin/users", tone: "" },
    { icon: <Icon.Users />, label: t.subscribers, value: String(readers), href: "/admin/users", tone: "" },
  ];

  return (
    <>
      <div className="page-head">
        <div>
          <p className="eyebrow">{t.dashboard}</p>
          <h1 dir="auto">
            {t.welcomeBack}
            {locale === "ar" ? "، " : ", "}
            {admin.name}
          </h1>
          <p className="lede">
            <span className="num">{books.length}</span> {t.bookCount} ·{" "}
            <span className="num">{sections.length}</span> {t.statSections}
          </p>
        </div>
        <div className="head-actions">
          <Link href="/" className="btn btn-secondary">
            <Icon.Bag />
            {t.previewStore}
          </Link>
          <Link href="/admin/sections" className="btn btn-primary">
            <Icon.Plus />
            {t.manageBooks}
          </Link>
        </div>
      </div>

      <div className="kpis">
        {stats.map((stat) => (
          <Link key={stat.label} href={stat.href} className={`kpi ${stat.tone}`}>
            <span className="kpi-icon">{stat.icon}</span>
            <span className="kpi-value num">{stat.value}</span>
            <span className="kpi-label">{stat.label}</span>
          </Link>
        ))}
      </div>

      <div className="split">
        <section className="panel">
          <div className="panel-head row">
            <div>
              <h2>{t.recentRequests}</h2>
            </div>
            <Link href="/admin/requests" className="link-btn">
              {t.viewAll}
              <Icon.ChevronEnd />
            </Link>
          </div>
          <div className="panel-body flush">
            {pending.length === 0 ? (
              <Empty icon={<Icon.CheckCircle />} title={t.noPending} hint={t.noPendingHint} />
            ) : (
              <div className="req-list">
                {pending.map((request) => (
                  <RequestRow key={request.id} request={request} t={t} locale={locale} />
                ))}
              </div>
            )}
          </div>
        </section>

        <div className="stack">
          <section className="panel">
            <div className="panel-head">
              <h2>{t.topBooks}</h2>
            </div>
            <div className="panel-body">
              {top.length === 0 ? (
                <p className="muted">{t.noRequestsAdmin}</p>
              ) : (
                <ol className="rank">
                  {top.map((row) => (
                    <li key={row.id}>
                      <span className="thumb">
                        <Cover id={row.id} version={row.file.slice(0, 8)} />
                      </span>
                      <div>
                        <strong dir="auto">{row.title}</strong>
                        <small dir="auto">{row.section}</small>
                        <span className="bar">
                          <span style={{ width: `${(row.n / maxTop) * 100}%` }} />
                        </span>
                      </div>
                      <span className="num rank-n">{row.n}</span>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </section>

          <section className="panel">
            <div className="panel-head row">
              <h2>{t.newSubscribers}</h2>
              <Link href="/admin/users" className="link-btn">
                {t.viewAll}
                <Icon.ChevronEnd />
              </Link>
            </div>
            <div className="panel-body">
              <ul className="people">
                {newcomers.map((person) => (
                  <li key={person.id}>
                    <Link href={`/admin/users/${person.id}`}>
                      <span className="avatar">{initials(person.name)}</span>
                      <span>
                        <strong dir="auto">{person.name}</strong>
                        <small>
                          <bdi>{person.email ?? "—"}</bdi>
                        </small>
                      </span>
                      <span className="muted small">{formatDate(person.created_at, locale)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
