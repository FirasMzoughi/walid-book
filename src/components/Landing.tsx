import Link from "next/link";
import { findSubject } from "@/lib/catalog";
import { getCatalog, getSettings, listBooks, listSections } from "@/lib/library";
import { getI18n } from "@/lib/locale";
import { PREVIEW_PAGES } from "@/lib/preview";
import { Icon } from "./icons";
import { ContactLinks } from "./LegalPage";
import { PublicShell } from "./PublicShell";
import { Steps } from "./Steps";
import { SubjectIcon } from "./ui";

/**
 * The home page for visitors who are not signed in. It says what the site is, without
 * covers or prices (those stay behind the sign-in), and links to the privacy policy.
 */
export async function Landing() {
  const { t } = await getI18n();
  const [books, sections, catalog, settings] = await Promise.all([
    listBooks(),
    listSections(),
    getCatalog(t),
    getSettings(),
  ]);
  const grades = sections
    .map((section) => {
      const own = books.filter((book) => book.section_id === section.id);
      const subjects = catalog.subjects.filter((subject) => own.some((book) => book.subject === subject.key));
      const extra = [...new Set(own.map((book) => book.subject))].filter((key) => !subjects.some((s) => s.key === key));
      return {
        ...section,
        count: own.length,
        pages: own.reduce((sum, book) => sum + book.pages, 0),
        subjects: [...subjects, ...extra.map((key) => findSubject(catalog, key, t))],
      };
    })
    .filter((grade) => grade.count > 0);
  const faq = [
    { q: t.faq1q, a: t.faq1a },
    { q: t.faq2q, a: t.faq2a },
    { q: t.faq3q, a: t.faq3a },
    { q: t.faq4q, a: t.faq4a },
    { q: t.faq5q, a: t.faq5a.replace("{n}", String(PREVIEW_PAGES)) },
  ];

  return (
    <PublicShell>
      <section className="hero landing-hero">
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
          <div className="landing-cta">
            <Link href="/login" className="btn btn-primary">
              <Icon.Users />
              {t.enterLibrary}
            </Link>
            <a href="#catalog" className="btn btn-secondary">
              <Icon.Books />
              {t.seeCatalog}
            </a>
          </div>
        </div>
      </section>

      {grades.length > 0 && (
        <section id="catalog" className="landing-block">
          <h2 className="section-title">{t.landingCatalog}</h2>
          <p className="lede landing-lede">{t.landingCatalogLede}</p>
          <div className="landing-grades">
            {grades.map((grade) => (
              <article key={grade.id} className="panel landing-grade">
                <div className="panel-body">
                  <h3 dir="auto">{grade.name}</h3>
                  <p className="muted">
                    <span className="num">{grade.count}</span> {t.bookCount} ·{" "}
                    <span className="num">{grade.pages}</span> {t.pagesCount}
                  </p>
                  <span className="tags">
                    {grade.subjects.map((subject) => (
                      <span key={subject.key} className={`tag tone tone-${subject.tone}`}>
                        <SubjectIcon subject={subject.key} />
                        <bdi>{subject.name}</bdi>
                      </span>
                    ))}
                  </span>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      <section className="landing-block">
        <h2 className="section-title">{t.howItWorks}</h2>
        <Steps t={t} />
      </section>

      <section className="landing-block help-grid">
        <div>
          <h2 className="section-title">{t.faq}</h2>
          <div className="faq">
            {faq.map((item, index) => (
              <details key={item.q} open={index === 0}>
                <summary>
                  {item.q}
                  <Icon.Plus />
                </summary>
                <p>{item.a}</p>
              </details>
            ))}
          </div>
        </div>
        <aside className="panel contact-card">
          <div className="panel-head">
            <h2>{t.contactUs}</h2>
          </div>
          <div className="panel-body">
            <p className="muted">{t.landingContactLede}</p>
            <ContactLinks phone={settings.contact_phone} email={settings.contact_email} />
            <h3 className="small-title">{t.howToPay}</h3>
            <p className="muted" dir="auto">
              {settings.payment_info || t.paymentDefault}
            </p>
          </div>
        </aside>
      </section>
    </PublicShell>
  );
}
