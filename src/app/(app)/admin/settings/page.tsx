import { saveSettings, saveTexts } from "@/actions/admin";
import { ActionForm } from "@/components/ActionForm";
import { Icon } from "@/components/icons";
import { Field } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { formatPrice } from "@/lib/catalog";
import { q } from "@/lib/db";
import { type Locale, type MessageKey, messages } from "@/lib/i18n";
import { getSettings } from "@/lib/library";
import { getI18n } from "@/lib/locale";
import { EDITABLE_TEXTS, MAX_TEXT, textSetting } from "@/lib/texts";

const LANGUAGE_NAMES: Record<Locale, string> = { ar: "العربية", fr: "Français", en: "English" };

export async function generateMetadata() {
  return { title: (await getI18n()).t.settings };
}

export default async function SettingsPage() {
  await requireAdmin();
  const { t, locale } = await getI18n();
  const [settings, rows] = await Promise.all([
    getSettings(),
    q.all<{ key: string; value: string }>("SELECT key, value FROM settings WHERE key LIKE ?", `text_${locale}_%`),
  ]);
  // What the admin wrote for this language (empty = the built-in text, shown as placeholder).
  const written = (key: string) => rows.find((row) => row.key === textSetting(locale, key))?.value ?? "";

  return (
    <>
      <div className="page-head">
        <div>
          <p className="eyebrow">{t.admin}</p>
          <h1>{t.settings}</h1>
          <p className="lede">{t.settingsLede}</p>
        </div>
      </div>

      <div className="split">
        <section className="panel">
          <div className="panel-head">
            <h2>{t.howToPay}</h2>
          </div>
          <div className="panel-body">
            <ActionForm action={saveSettings} submit={t.save}>
              <Field label={t.paymentInfo} hint={t.paymentInfoHint}>
                <textarea
                  className="input textarea"
                  name="payment_info"
                  rows={5}
                  maxLength={2000}
                  dir="auto"
                  defaultValue={settings.payment_info}
                  placeholder={t.paymentDefault}
                />
              </Field>
              <div className="field-row">
                <Field label={t.contactPhone}>
                  <input
                    className="input"
                    name="contact_phone"
                    type="tel"
                    dir="ltr"
                    maxLength={40}
                    defaultValue={settings.contact_phone}
                    placeholder="+216 …"
                  />
                </Field>
                <Field label={t.contactEmail}>
                  <input
                    className="input"
                    name="contact_email"
                    type="email"
                    dir="ltr"
                    maxLength={254}
                    defaultValue={settings.contact_email}
                    placeholder="name@gmail.com"
                  />
                </Field>
              </div>
            </ActionForm>
          </div>
        </section>

        <aside className="panel preview-card">
          <div className="panel-head">
            <h2>{t.requestBook}</h2>
            <p>{t.settingsLede}</p>
          </div>
          <div className="panel-body">
            <div className="buy-box mini">
              <div className="buy-price">
                <strong className="num">{formatPrice(12, locale, t.noPrice)}</strong>
                <span className="lifetime-badge">
                  <Icon.Infinity />
                  {t.lifetime}
                </span>
              </div>
              <span className="btn btn-primary btn-block" aria-hidden="true">
                <Icon.Bag />
                {t.requestBook}
              </span>
              <div className="pay-info">
                <h3>{t.howToPay}</h3>
                <p dir="auto">{settings.payment_info || t.paymentDefault}</p>
              </div>
            </div>
          </div>
        </aside>
      </div>

      <section className="panel site-texts">
        <div className="panel-head">
          <h2>{t.siteTexts}</h2>
          <p>{t.siteTextsHint.replace("{lang}", LANGUAGE_NAMES[locale])}</p>
        </div>
        <div className="panel-body">
          <ActionForm action={saveTexts} submit={t.save}>
            <input type="hidden" name="locale" value={locale} />
            {EDITABLE_TEXTS.map((group) => (
              <fieldset key={group.group} className="texts-group">
                <legend>{t[group.group]}</legend>
                <div className="texts-fields">
                  {group.fields.map((field) => {
                    const label = t[`label_${field.key}` as MessageKey];
                    const original = messages[locale][field.key];
                    return (
                      <Field key={field.key} label={label}>
                        {field.long ? (
                          <textarea
                            className="input textarea"
                            name={field.key}
                            rows={2}
                            maxLength={MAX_TEXT}
                            dir="auto"
                            defaultValue={written(field.key)}
                            placeholder={original}
                          />
                        ) : (
                          <input
                            className="input"
                            name={field.key}
                            maxLength={MAX_TEXT}
                            dir="auto"
                            defaultValue={written(field.key)}
                            placeholder={original}
                          />
                        )}
                      </Field>
                    );
                  })}
                </div>
              </fieldset>
            ))}
          </ActionForm>
        </div>
      </section>
    </>
  );
}
