import Link from "next/link";
import { approveRequest, rejectRequest } from "@/actions/admin";
import { formatPrice } from "@/lib/catalog";
import { formatDate, initials } from "@/lib/format";
import type { Locale, Messages } from "@/lib/i18n";
import type { RequestRow as Row } from "@/lib/library";
import { ActionForm } from "./ActionForm";
import { Icon } from "./icons";
import { Cover, StatusBadge } from "./ui";

/** One reader asking for one book, with the admin's approve / refuse buttons. */
export function RequestRow({ request, t, locale }: { request: Row; t: Messages; locale: Locale }) {
  return (
    <div className={`req status-${request.status}`}>
      <Link href={`/admin/users/${request.user_id}`} className="req-user">
        <span className="avatar">{initials(request.user_name)}</span>
        <span>
          <strong dir="auto">{request.user_name}</strong>
          <small>
            <bdi>{request.user_email ?? "—"}</bdi>
          </small>
        </span>
      </Link>
      <div className="req-book">
        <span className="thumb">
          <Cover id={request.book_id} version={request.book_file.slice(0, 8)} />
        </span>
        <span>
          <strong dir="auto">{request.book_title}</strong>
          <small dir="auto">
            {request.section_name} · <span className="num">{formatPrice(request.price, locale, t.noPrice)}</span>
          </small>
        </span>
      </div>
      <span className="req-date muted num">
        <Icon.Clock />
        {formatDate(request.decided_at ?? request.created_at, locale)}
      </span>
      <div className="req-actions">
        {request.status !== "pending" && <StatusBadge status={request.status} t={t} />}
        {request.status !== "rejected" && (
          <ActionForm action={rejectRequest} submit={t.reject} variant="ghost-danger" compact icon={<Icon.X />}>
            <input type="hidden" name="id" value={request.id} />
          </ActionForm>
        )}
        {request.status !== "approved" && (
          <ActionForm action={approveRequest} submit={t.approve} compact icon={<Icon.Check />}>
            <input type="hidden" name="id" value={request.id} />
          </ActionForm>
        )}
      </div>
    </div>
  );
}
