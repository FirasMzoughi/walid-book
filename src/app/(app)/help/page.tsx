import Link from "next/link";
import { Icon } from "@/components/icons";
import { Steps } from "@/components/Steps";
import { requireUser } from "@/lib/auth";
import { getSettings } from "@/lib/library";
import { getI18n } from "@/lib/locale";
import { PREVIEW_PAGES } from "@/lib/preview";

export async function generateMetadata() {
  return { title: (await getI18n()).t.help };
}

export default async function HelpPage() {
  await requireUser();
  const { t } = await getI18n();
  const settings = await getSettings();
  const faq = [
    { q: t.faq1q, a: t.faq1a },
    { q: t.faq2q, a: t.faq2a },
    { q: t.faq3q, a: t.faq3a },
    { q: t.faq4q, a: t.faq4a },
    { q: t.faq5q, a: t.faq5a.replace("{n}", String(PREVIEW_PAGES)) },
  ];

  return (
    <>
      <div className="page-head">
        <div>
          <p className="eyebrow">{t.help}</p>
          <h1>{t.howItWorks}</h1>
          <p className="lede">{t.howLede}</p>
        </div>
        <Link href="/" className="btn btn-primary">
          <Icon.Bag />
          {t.browseStore}
        </Link>
      </div>

      <Steps t={t} />

      <div className="help-grid">
        <section>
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
        </section>

        <aside className="panel contact-card">
          <div className="panel-head">
            <h2>{t.contactUs}</h2>
          </div>
          <div className="panel-body">
            <h3 className="small-title">{t.howToPay}</h3>
            <p className="muted" dir="auto">
              {settings.payment_info || t.paymentDefault}
            </p>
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
        </aside>
      </div>
    </>
  );
}
