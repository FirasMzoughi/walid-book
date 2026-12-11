import type { Catalog } from "@/lib/catalog";
import type { Messages } from "@/lib/i18n";
import { Field } from "./ui";

/** Subject, term, price and description: the store fields of the add and edit forms. */
export function BookFields({
  t,
  catalog,
  defaults,
}: {
  t: Messages;
  catalog: Catalog;
  defaults?: { subject: string; term: number; price: number; description: string };
}) {
  return (
    <>
      <div className="field-row">
        <Field label={t.subject}>
          <select className="input" name="subject" defaultValue={defaults?.subject ?? catalog.subjects[0]?.key}>
            {catalog.subjects.map((subject) => (
              <option key={subject.key} value={subject.key}>
                {subject.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label={t.term}>
          <select className="input" name="term" defaultValue={defaults?.term ?? catalog.terms[0]?.id ?? 0}>
            {catalog.terms.map((term) => (
              <option key={term.id} value={term.id}>
                {term.name}
              </option>
            ))}
            <option value={0}>{t.termAll}</option>
          </select>
        </Field>
      </div>
      <Field label={`${t.price} · ${t.lifetime}`} hint={t.priceHint}>
        <input
          className="input num"
          name="price"
          type="number"
          min={0}
          step="0.001"
          inputMode="decimal"
          dir="ltr"
          defaultValue={defaults?.price ?? 0}
        />
      </Field>
      <Field label={t.description} hint={t.descriptionHint}>
        <textarea
          className="input textarea"
          name="description"
          rows={3}
          maxLength={2000}
          dir="auto"
          defaultValue={defaults?.description ?? ""}
        />
      </Field>
    </>
  );
}
