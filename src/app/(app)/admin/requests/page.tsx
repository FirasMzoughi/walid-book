import Link from "next/link";
import { RequestRow } from "@/components/RequestRow";
import { Icon } from "@/components/icons";
import { Empty } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { countRequests, listRequests } from "@/lib/library";
import { getI18n } from "@/lib/locale";
import type { RequestStatus } from "@/lib/types";

export async function generateMetadata() {
  return { title: (await getI18n()).t.requests };
}

const STATUSES: RequestStatus[] = ["pending", "approved", "rejected"];

export default async function RequestsPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  await requireAdmin();
  const { t, locale } = await getI18n();
  const asked = (await searchParams).status;
  const status: RequestStatus | undefined =
    asked === "all" ? undefined : STATUSES.find((value) => value === asked) ?? "pending";
  const [counts, requests] = await Promise.all([countRequests(), listRequests(status)]);

  const tabs = [
    { key: "pending", label: t.tabPending, count: counts.pending },
    { key: "approved", label: t.tabApproved, count: counts.approved },
    { key: "rejected", label: t.tabRejected, count: counts.rejected },
    { key: "all", label: t.tabAll, count: counts.pending + counts.approved + counts.rejected },
  ];
  const current = status ?? "all";

  return (
    <>
      <div className="page-head">
        <div>
          <p className="eyebrow">{t.admin}</p>
          <h1>{t.requests}</h1>
          <p className="lede">{t.requestsLede}</p>
        </div>
      </div>

      <nav className="subtabs">
        {tabs.map((tab) => (
          <Link
            key={tab.key}
            href={`/admin/requests?status=${tab.key}`}
            className="subtab"
            aria-current={current === tab.key ? "page" : undefined}
          >
            {tab.label}
            <span className="num">{tab.count}</span>
          </Link>
        ))}
      </nav>

      {requests.length === 0 ? (
        <Empty
          icon={current === "pending" ? <Icon.CheckCircle /> : <Icon.Inbox />}
          title={current === "pending" ? t.noPending : t.noRequestsAdmin}
          hint={current === "pending" ? t.noPendingHint : undefined}
        />
      ) : (
        <div className="panel">
          <div className="req-list">
            {requests.map((request) => (
              <RequestRow key={request.id} request={request} t={t} locale={locale} />
            ))}
          </div>
        </div>
      )}
    </>
  );
}
