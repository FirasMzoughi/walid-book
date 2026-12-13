import Link from "next/link";
import { createSection, deleteSection, renameSection } from "@/actions/admin";
import { ActionForm } from "@/components/ActionForm";
import { AdminCatalogTabs } from "@/components/AdminCatalogTabs";
import { Icon } from "@/components/icons";
import { Modal } from "@/components/Modal";
import { Empty, Field } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { groupBySection, listBooks, listSections } from "@/lib/library";
import { getI18n } from "@/lib/locale";

export async function generateMetadata() {
  return { title: (await getI18n()).t.sectionsAndBooks };
}

export default async function ClassesPage() {
  await requireAdmin();
  const { t } = await getI18n();
  const [books, sectionRows] = await Promise.all([listBooks(), listSections()]);
  const sections = groupBySection(sectionRows, books);


  return (
    <>
      <div className="page-head">
        <div>
          <p className="eyebrow">{t.admin}</p>
          <h1>{t.sectionsAndBooks}</h1>
        </div>
        <Modal title={t.newSection} label={t.newSection} icon={<Icon.Plus />} variant="primary">
          <ActionForm action={createSection} submit={t.create} cancel resetOnSuccess>
            <Field label={t.sectionName}>
              <input className="input" name="name" required maxLength={120} placeholder={t.sectionPlaceholder} dir="auto" />
            </Field>
          </ActionForm>
        </Modal>
      </div>
      <AdminCatalogTabs current="sections" t={t} />

      {sections.length === 0 ? (
        <Empty icon={<Icon.Layers />} title={t.noSections} hint={t.noSectionsHint} />
      ) : (
        <div className="list">
          <div className="list-row list-head sections-grid">
            <span>{t.section}</span>
            <span className="hide-sm">{t.books}</span>
            <span />
          </div>
          {sections.map((section) => (
            <div key={section.id} className="list-row sections-grid">
              <Link href={`/admin/sections/${section.id}`} className="row-main">
                <span className="row-icon">
                  <Icon.Layers />
                </span>
                <span>
                  <strong dir="auto">{section.name}</strong>
                  <small className="show-sm">
                    {section.books.length} · {t.books}
                  </small>
                </span>
              </Link>
              <span className="hide-sm num">{section.books.length}</span>
              <div className="row-actions">
                <Modal title={t.renameSection} label={t.edit} icon={<Icon.Pencil />} variant="icon">
                  <ActionForm action={renameSection} submit={t.save} cancel>
                    <input type="hidden" name="id" value={section.id} />
                    <Field label={t.sectionName}>
                      <input className="input" name="name" required maxLength={120} defaultValue={section.name} dir="auto" />
                    </Field>
                  </ActionForm>
                </Modal>
                <Modal
                  title={t.deleteSection}
                  description={t.confirmDeleteSection}
                  label={t.delete}
                  icon={<Icon.Trash />}
                  variant="icon-danger"
                >
                  <ActionForm action={deleteSection} submit={t.delete} variant="danger" cancel>
                    <input type="hidden" name="id" value={section.id} />
                  </ActionForm>
                </Modal>
                <Link href={`/admin/sections/${section.id}`} className="icon-btn" aria-label={t.open} title={t.open}>
                  <Icon.ChevronEnd />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
