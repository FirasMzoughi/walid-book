import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cancelRequest, requestBook } from "@/actions/store";
import { ActionForm } from "@/components/ActionForm";
import { Icon } from "@/components/icons";
import { ProductCard, type StoreBook } from "@/components/StoreView";
import { BookTags, Cover, Crumbs, StatusBadge } from "@/components/ui";
import { VersionLinks } from "@/components/VersionChoice";
import { requireUser } from "@/lib/auth";
import { findSubject, findTerm, priceLabel } from "@/lib/catalog";
import { coverVersion, getBook, getCatalog, getSection, getSettings, listBooks, ownershipFor } from "@/lib/library";
import { getI18n } from "@/lib/locale";
import { firstPages, previewPages } from "@/lib/preview";
import { readPath } from "@/lib/versions";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: (await getBook(Number((await params).id)))?.title };
}

export default async function BookPage({ params }: Props) {
  const user = await requireUser();
  const { t, locale } = await getI18n();
  const book = await getBook(Number((await params).id));
  if (!book) notFound();
  const [section, ownership, settings, catalog, allBooks] = await Promise.all([
    getSection(book.section_id),
    ownershipFor(user),
    getSettings(),
    getCatalog(t),
    listBooks(),
  ]);
  const status = ownership.get(book.id) ?? "none";
  const price = priceLabel(book, locale, t);
  const tryPages = previewPages(book, book.pages);

  const related: StoreBook[] = allBooks
    .filter((other) => other.section_id === book.section_id && other.id !== book.id)
    .slice(0, 6)
    .map((other) => ({
      id: other.id,
      sectionId: other.section_id,
      title: other.title,
      subject: other.subject,
      term: other.term,
      pages: other.pages,
      price: priceLabel(other, locale, t),
      version: coverVersion(other),
      status: ownership.get(other.id) ?? "none",
    }));

  const facts = [
    { label: t.section, value: section?.name ?? "—" },
    { label: t.subject, value: findSubject(catalog, book.subject, t).name },
    { label: t.term, value: findTerm(catalog, book.term, t) },
    { label: t.pages, value: String(book.pages) },
  ];
  const perks = [
    // "For life" is for what was bought: the administrator may put a price on a free book later.
    ...(status === "free" ? [] : [{ icon: <Icon.Infinity />, text: t.perk1 }]),
    { icon: <Icon.Devices />, text: t.perk2 },
    { icon: <Icon.Shield />, text: t.perk3 },
    { icon: <Icon.Sparkle />, text: status === "free" ? t.perkFree : t.perk4 },
  ];

  return (
    <>
      <Crumbs items={[{ href: "/", label: t.store }]} />

      <div className="detail">
        <div className="detail-art">
          <Cover id={book.id} version={coverVersion(book)} look="3d" />
        </div>

        <div className="detail-info">
          <BookTags subject={book.subject} term={book.term} catalog={catalog} t={t} />
          <h1 dir="auto">{book.title}</h1>
          {section && (
            <p className="lede" dir="auto">
              {section.name} · <span className="num">{book.pages}</span> {t.pagesCount}
            </p>
          )}
          {book.phone_file && (
            <p className="two-versions">
              <Icon.Devices />
              {t.twoVersions}
            </p>
          )}
          {book.description && (
            <p className="detail-desc" dir="auto">
              {book.description}
            </p>
          )}

          <dl className="facts">
            {facts.map((fact) => (
              <div key={fact.label}>
                <dt>{fact.label}</dt>
                <dd dir="auto">{fact.value}</dd>
              </div>
            ))}
          </dl>
        </div>

        <aside className="buy-box">
          {status === "owned" || status === "free" ? (
            <>
              {status === "owned" ? (
                <StatusBadge status="owned" t={t} />
              ) : (
                <>
                  <div className="buy-price is-free">
                    <strong>{price}</strong>
                  </div>
                  <p className="buy-sub">{t.freeForAll}</p>
                </>
              )}
              {book.phone_file ? (
                <VersionLinks book={book} t={t} />
              ) : (
                <Link href={readPath(book.id)} className="btn btn-primary btn-block">
                  <Icon.BookOpen />
                  {t.readNow}
                </Link>
              )}
            </>
          ) : (
            <>
              <div className="buy-price">
                <strong className="num">{price}</strong>
                <span className="lifetime-badge">
                  <Icon.Infinity />
                  {t.lifetime}
                </span>
              </div>
              <p className="buy-sub">{t.lifetimeLong}</p>

              {status === "pending" && (
                <div className="note wait">
                  <Icon.Clock />
                  <span>{t.pendingNote}</span>
                </div>
              )}
              {status === "rejected" && (
                <div className="note no">
                  <Icon.XCircle />
                  <span>{t.rejectedNote}</span>
                </div>
              )}

              {status === "pending" ? (
                <ActionForm action={cancelRequest} submit={t.cancelRequest} variant="secondary" block>
                  <input type="hidden" name="bookId" value={book.id} />
                </ActionForm>
              ) : (
                <ActionForm
                  action={requestBook}
                  submit={status === "rejected" ? t.requestAgain : t.requestBook}
                  icon={<Icon.Bag />}
                  block
                >
                  <input type="hidden" name="bookId" value={book.id} />
                </ActionForm>
              )}
              {tryPages > 0 && (
                <Link href={readPath(book.id)} className="btn btn-secondary btn-block">
                  <Icon.BookOpen />
                  {t.tryPages.replace("{pages}", firstPages(tryPages, t))}
                </Link>
              )}

              <div className="pay-info">
                <h3>{t.howToPay}</h3>
                <p dir="auto">{settings.payment_info || t.paymentDefault}</p>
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
            </>
          )}

          <ul className="perks">
            <li className="perks-title">{t.whatYouGet}</li>
            {perks.map((perk) => (
              <li key={perk.text}>
                {perk.icon}
                {perk.text}
              </li>
            ))}
          </ul>
        </aside>
      </div>

      {related.length > 0 && (
        <section className="shelf related">
          <div className="shelf-head">
            <span className="shelf-icon">
              <Icon.Layers />
            </span>
            <h2>{t.moreFromClass}</h2>
          </div>
          <div className="products">
            {related.map((item) => (
              <ProductCard key={item.id} book={item} catalog={catalog} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}
