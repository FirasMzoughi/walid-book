import Link from "next/link";
import { redirect } from "next/navigation";
import { Icon } from "@/components/icons";
import { Landing } from "@/components/Landing";
import { type StoreBook, StoreView } from "@/components/StoreView";
import { Empty } from "@/components/ui";
import { getUser, hasUsers, requireUser } from "@/lib/auth";
import { formatPrice } from "@/lib/catalog";
import { coverVersion, getCatalog, listBooks, listSections, ownershipFor } from "@/lib/library";
import { getI18n } from "@/lib/locale";

export default async function StorePage({ searchParams }: { searchParams: Promise<{ welcome?: string }> }) {
  // Visitors get the public home page (Google requires one); a brand-new site goes to setup.
  if (!(await getUser())) {
    if (!(await hasUsers())) redirect("/setup");
    return <Landing />;
  }
  const user = await requireUser();
  const { t, locale } = await getI18n();
  const welcome = (await searchParams).welcome === "1";

  const [books, ownership, sections, catalog] = await Promise.all([
    listBooks(),
    ownershipFor(user),
    listSections(),
    getCatalog(t),
  ]);
  const grades = sections.filter((section) => books.some((book) => book.section_id === section.id));
  const items: StoreBook[] = books.map((book) => ({
    id: book.id,
    sectionId: book.section_id,
    title: book.title,
    subject: book.subject,
    term: book.term,
    pages: book.pages,
    price: formatPrice(book.price, locale, t.free),
    version: coverVersion(book),
    status: ownership.get(book.id) ?? "none",
  }));
  const owned = user.role === "admin" ? 0 : items.filter((book) => book.status === "owned").length;
  // Three covers for the hero, mixing subjects when the store has more than one.
  const science = books.find((book) => book.subject !== books[0]?.subject);
  const fan = [books[1] ?? books[0], science, books[0]].filter(
    (book, index, list): book is (typeof books)[number] => Boolean(book) && list.indexOf(book) === index,
  );

  return (
    <>
      {welcome && (
        <div className="banner" role="status">
          <Icon.Sparkle />
          <span>{t.welcomeNew}</span>
          <Link href="/" className="icon-btn" aria-label={t.dismiss} title={t.dismiss}>
            <Icon.X />
          </Link>
        </div>
      )}

      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">
            <Icon.Sparkle />
            {t.storeEyebrow}
          </p>
          <h1>
            {t.storeTitle} <span className="hl">{t.storeTitleAccent}</span>
          </h1>
          <p className="lede">{t.storeLede}</p>
          <ul className="hero-points">
            <li>
              <Icon.Coins />
              {t.oncePay}
            </li>
            <li>
              <Icon.Infinity />
              {t.lifetime}
            </li>
            <li>
              <Icon.Devices />
              {t.devices}
            </li>
          </ul>
          {owned > 0 && (
            <Link href="/my" className="btn btn-secondary hero-owned">
              <Icon.BookOpen />
              {t.myBooks}
              <span className="pill accent num">{owned}</span>
            </Link>
          )}
        </div>
        {fan.length > 0 && (
          <div className="hero-fan" aria-hidden="true">
            {fan.map((book, index) => (
              <div key={book.id} className={`fan-${index}`}>
                {/* eslint-disable-next-line @next/next/no-img-element -- private image, served per user */}
                <img src={`/api/books/${book.id}/cover?v=${coverVersion(book)}`} alt="" draggable={false} />
              </div>
            ))}
            <span className="hero-seal">
              <Icon.Infinity />
              {t.lifetime}
            </span>
          </div>
        )}
      </section>

      {items.length === 0 ? (
        <Empty icon={<Icon.Bag />} title={t.noBooks} hint={t.noSectionsHint} />
      ) : (
        <StoreView grades={grades} books={items} catalog={catalog} />
      )}
    </>
  );
}
