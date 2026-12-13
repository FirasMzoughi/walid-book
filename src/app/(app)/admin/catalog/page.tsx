import {
  createSubject,
  createTerm,
  deleteSubject,
  deleteTerm,
  moveSubject,
  moveTerm,
  updateSubject,
  updateTerm,
} from "@/actions/admin";
import { ActionForm } from "@/components/ActionForm";
import { AdminCatalogTabs } from "@/components/AdminCatalogTabs";
import { Icon } from "@/components/icons";
import { Modal } from "@/components/Modal";
import { Field, SubjectIcon } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { subjectLabel, type Tone, termLabel, TONES, toTone } from "@/lib/catalog";
import { q } from "@/lib/db";
import type { Messages } from "@/lib/i18n";
import { listSubjectRows, listTermRows } from "@/lib/library";
import { getI18n } from "@/lib/locale";

export async function generateMetadata() {
  return { title: (await getI18n()).t.catalogTab };
}

/** Radio buttons, one coloured dot per tone. */
function TonePicker({ t, value }: { t: Messages; value: Tone }) {
  return (
    <fieldset className="field tone-picker">
      <legend className="field-label">{t.color}</legend>
      <div>
        {TONES.map((tone) => (
          <label key={tone} className={`tone-dot tone-${tone}`} title={t[`tone_${tone}`]}>
            <input type="radio" name="tone" value={tone} defaultChecked={tone === value} />
            <span className="sr-only">{t[`tone_${tone}`]}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** Up / down arrows that swap an item with its neighbour. */
function MoveButtons({
  action,
  name,
  id,
  first,
  last,
  t,
}: {
  action: typeof moveSubject;
  name: "key" | "id";
  id: string | number;
  first: boolean;
  last: boolean;
  t: Messages;
}) {
  return (
    <>
      {[
        { step: -1, icon: <Icon.ArrowUp />, label: t.moveUp, off: first },
        { step: 1, icon: <Icon.ArrowDown />, label: t.moveDown, off: last },
      ].map((item) => (
        <form key={item.step} action={action}>
          <input type="hidden" name={name} value={id} />
          <input type="hidden" name="step" value={item.step} />
          <button type="submit" className="icon-btn" title={item.label} aria-label={item.label} disabled={item.off}>
            {item.icon}
          </button>
        </form>
      ))}
    </>
  );
}

export default async function CatalogPage() {
  await requireAdmin();
  const { t } = await getI18n();
  const [subjectRows, termRows, bySubject, byTerm] = await Promise.all([
    listSubjectRows(),
    listTermRows(),
    q.all<{ subject: string; n: number }>("SELECT subject, COUNT(*)::int AS n FROM books GROUP BY subject"),
    q.all<{ term: number; n: number }>("SELECT term, COUNT(*)::int AS n FROM books GROUP BY term"),
  ]);
  const subjects = subjectRows.map((row) => ({
    ...row,
    label: subjectLabel(row, t),
    tone: toTone(row.tone),
    books: bySubject.find((count) => count.subject === row.key)?.n ?? 0,
  }));
  const terms = termRows.map((row) => ({
    ...row,
    label: termLabel(row, t),
    books: byTerm.find((count) => count.term === row.id)?.n ?? 0,
  }));

  return (
    <>
      <div className="page-head">
        <div>
          <p className="eyebrow">{t.admin}</p>
          <h1>{t.catalogTab}</h1>
        </div>
      </div>
      <AdminCatalogTabs current="catalog" t={t} />

      <div className="catalog-grid">
        <section className="panel">
          <div className="panel-head row">
            <div>
              <h2>{t.subjects}</h2>
              <p>{t.subjectsHint}</p>
            </div>
            <Modal title={t.newSubject} label={t.newSubject} icon={<Icon.Plus />} variant="primary">
              <ActionForm action={createSubject} submit={t.create} cancel resetOnSuccess>
                <Field label={t.subjectName}>
                  <input className="input" name="name" required maxLength={120} placeholder={t.subjectPlaceholder} dir="auto" />
                </Field>
                <TonePicker t={t} value="teal" />
              </ActionForm>
            </Modal>
          </div>
          <div className="panel-body flush">
            <div className="catalog-list">
              {subjects.map((subject, index) => (
                <div key={subject.key} className="catalog-row">
                  <span className={`catalog-icon tone-${subject.tone}`}>
                    <SubjectIcon subject={subject.key} />
                  </span>
                  <span className="catalog-name">
                    <strong dir="auto">{subject.label}</strong>
                    <small className="num">
                      {subject.books} {t.books}
                    </small>
                  </span>
                  <div className="row-actions">
                    <MoveButtons
                      action={moveSubject}
                      name="key"
                      id={subject.key}
                      first={index === 0}
                      last={index === subjects.length - 1}
                      t={t}
                    />
                    <Modal title={t.editSubject} label={t.edit} icon={<Icon.Pencil />} variant="icon">
                      <ActionForm action={updateSubject} submit={t.save} cancel>
                        <input type="hidden" name="key" value={subject.key} />
                        <Field label={t.subjectName}>
                          <input className="input" name="name" required maxLength={120} defaultValue={subject.label} dir="auto" />
                        </Field>
                        <TonePicker t={t} value={subject.tone} />
                      </ActionForm>
                    </Modal>
                    <Modal
                      title={t.deleteSubject}
                      description={t.confirmDeleteCatalog}
                      label={t.delete}
                      icon={<Icon.Trash />}
                      variant="icon-danger"
                    >
                      <ActionForm action={deleteSubject} submit={t.delete} variant="danger" cancel>
                        <input type="hidden" name="key" value={subject.key} />
                      </ActionForm>
                    </Modal>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="panel">
          <div className="panel-head row">
            <div>
              <h2>{t.terms}</h2>
              <p>{t.termsHint}</p>
            </div>
            <Modal title={t.newTerm} label={t.newTerm} icon={<Icon.Plus />} variant="primary">
              <ActionForm action={createTerm} submit={t.create} cancel resetOnSuccess>
                <Field label={t.termName}>
                  <input className="input" name="name" required maxLength={120} placeholder={t.termPlaceholder} dir="auto" />
                </Field>
              </ActionForm>
            </Modal>
          </div>
          <div className="panel-body flush">
            <div className="catalog-list">
              {terms.map((term, index) => (
                <div key={term.id} className="catalog-row">
                  <span className="catalog-icon tone-yellow">
                    <Icon.Calendar />
                  </span>
                  <span className="catalog-name">
                    <strong dir="auto">{term.label}</strong>
                    <small className="num">
                      {term.books} {t.books}
                    </small>
                  </span>
                  <div className="row-actions">
                    <MoveButtons
                      action={moveTerm}
                      name="id"
                      id={term.id}
                      first={index === 0}
                      last={index === terms.length - 1}
                      t={t}
                    />
                    <Modal title={t.editTerm} label={t.edit} icon={<Icon.Pencil />} variant="icon">
                      <ActionForm action={updateTerm} submit={t.save} cancel>
                        <input type="hidden" name="id" value={term.id} />
                        <Field label={t.termName}>
                          <input className="input" name="name" required maxLength={120} defaultValue={term.label} dir="auto" />
                        </Field>
                      </ActionForm>
                    </Modal>
                    <Modal
                      title={t.deleteTerm}
                      description={t.confirmDeleteCatalog}
                      label={t.delete}
                      icon={<Icon.Trash />}
                      variant="icon-danger"
                    >
                      <ActionForm action={deleteTerm} submit={t.delete} variant="danger" cancel>
                        <input type="hidden" name="id" value={term.id} />
                      </ActionForm>
                    </Modal>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
