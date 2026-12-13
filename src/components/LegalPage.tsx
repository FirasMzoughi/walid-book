import { type LegalKind, UPDATED, legal } from "@/lib/legal";
import { getSettings } from "@/lib/library";
import { getI18n } from "@/lib/locale";
import { Icon } from "./icons";
import { PublicShell } from "./PublicShell";

export async function LegalPage({ kind }: { kind: LegalKind }) {
  const [{ t, locale }, settings] = await Promise.all([getI18n(), getSettings()]);
  const doc = legal[kind][locale];
  const date = new Date(`${UPDATED}T00:00:00Z`).toLocaleDateString(locale === "ar" ? "ar-TN" : locale, {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });

  return (
    <PublicShell>
      <article className="legal">
        <header className="page-head">
          <div>
            <h1>{kind === "privacy" ? t.privacy : t.termsOfUse}</h1>
            <p className="lede">
              {t.lastUpdated}: {date}
            </p>
          </div>
        </header>
        <p className="legal-intro">{doc.intro}</p>
        {doc.sections.map((section, index) => (
          <section key={section.title}>
            <h2>
              <span className="num">{index + 1}.</span> {section.title}
            </h2>
            {section.body.map((text) => (
              <p key={text} dir="auto">
                {text}
              </p>
            ))}
          </section>
        ))}
        <section>
          <h2>
            <span className="num">{doc.sections.length + 1}.</span> {t.contactUs}
          </h2>
          <ContactLinks phone={settings.contact_phone} email={settings.contact_email} />
        </section>
      </article>
    </PublicShell>
  );
}

export function ContactLinks({ phone, email }: { phone: string; email: string }) {
  if (!phone && !email) return null;
  return (
    <div className="contact-links">
      {email && (
        <a href={`mailto:${email}`}>
          <Icon.Mail />
          <bdi>{email}</bdi>
        </a>
      )}
      {phone && (
        <a href={`tel:${phone.replace(/[^\d+]/g, "")}`}>
          <Icon.Phone />
          <bdi>{phone}</bdi>
        </a>
      )}
    </div>
  );
}
