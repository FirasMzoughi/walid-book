import Link from "next/link";
import { LibraryView } from "@/components/LibraryView";
import { Icon } from "@/components/icons";
import { Cover, Empty, StatusBadge } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { formatPrice } from "@/lib/catalog";
import { formatDate } from "@/lib/format";
import { coverVersion, groupBySection, listBooksFor, listRequestsOf, listSections } from "@/lib/library";
import { getI18n } from "@/lib/locale";

export async function generateMetadata() {
  return { title: (await getI18n()).t.myBooks };
}

export default async function MyBooksPage() {
  const user = await requireUser();
  const { t, locale } = await getI18n();
  const [books, allRequests, sections] = await Promise.all([
    listBooksFor(user),
    listRequestsOf(user.id),
    listSections(),
  ]);
  // Approved requests are already on the shelves above; list only what is still open or refused.
  const requests = allRequests.filter((request) => request.status !== "approved");

  const heading = (
    <div>
      <p className="eyebrow">{t.myBooks}</p>
      <h1 dir="auto">{user.name}</h1>
      <p className="lede">{t.myBooksLede}</p>
    </div>
  );

  const shelves = groupBySection(sections, books)
    .filter((section) => section.books.length > 0)
    .map((section) => ({
      id: section.id,
      name: section.name,
      books: section.books.map((book) => ({
        id: book.id,
        title: book.title,
        pages: book.pages,
        phonePages: book.phone_pages,
        version: coverVersion(book),
      })),
    }));

  return (
    <>
      {books.length === 0 ? (
        <>
          <div className="page-head">{heading}</div>
          <Empty icon={<Icon.BookOpen />} title={t.emptyLibrary} hint={t.emptyLibraryHint} />
          <div className="center-row">
            <Link href="/" className="btn btn-primary">
              <Icon.Bag />
              {t.browseStore}
            </Link>
          </div>
        </>
      ) : (
        <LibraryView userId={user.id} heading={heading} shelves={shelves} />
      )}

      {requests.length > 0 && (
        <section className="shelf">
          <div className="shelf-head">
            <span className="shelf-icon">
              <Icon.Inbox />
            </span>
            <h2>{t.myRequests}</h2>
            <span className="pill num">{requests.length}</span>
          </div>
          <div className="list">
            {requests.map((request) => (
              <Link key={request.id} href={`/books/${request.book_id}`} className="list-row myreq-grid">
                <span className="row-main">
                  <span className="thumb">
                    <Cover id={request.book_id} version={request.book_file.slice(0, 8)} />
                  </span>
                  <span>
                    <strong dir="auto">{request.book_title}</strong>
                    <small dir="auto">
                      {request.section_name} · {formatDate(request.created_at, locale)}
                    </small>
                  </span>
                </span>
                <span className="hide-sm num muted">{formatPrice(request.price, locale, t.noPrice)}</span>
                <StatusBadge status={request.status} t={t} />
              </Link>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
