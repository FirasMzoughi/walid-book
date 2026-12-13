import Link from "next/link";
import { notFound } from "next/navigation";
import { createBook, deleteBook, replaceBookFile, updateBook } from "@/actions/admin";
import { ActionForm } from "@/components/ActionForm";
import { FileDrop } from "@/components/FileDrop";
import { Icon } from "@/components/icons";
import { Modal } from "@/components/Modal";
import { BookFields } from "@/components/BookFields";
import { BookTags, Cover, Crumbs, Empty, Field } from "@/components/ui";
import { formatPrice } from "@/lib/catalog";
import { requireAdmin } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import { coverVersion, getCatalog, getSection, listBooks, listSections } from "@/lib/library";
import { getI18n } from "@/lib/locale";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  return { title: (await getSection(Number((await params).id)))?.name };
}

export default async function ClassPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { t, locale } = await getI18n();
  const section = await getSection(Number((await params).id));
  if (!section) notFound();
  const [sections, allBooks, catalog] = await Promise.all([listSections(), listBooks(), getCatalog(t)]);
  const books = allBooks.filter((book) => book.section_id === section.id);

  return (
    <>
      <div className="page-head">
        <div>
          <Crumbs items={[{ href: "/admin/sections", label: t.sectionsAndBooks }]} />
          <h1 dir="auto">{section.name}</h1>
        </div>
        <Modal title={t.newBook} label={t.newBook} icon={<Icon.Plus />} variant="primary">
          <ActionForm action={createBook} submit={t.newBook} cancel resetOnSuccess>
            <input type="hidden" name="sectionId" value={section.id} />
            <Field label={t.bookTitle}>
              <input className="input" name="title" required maxLength={120} placeholder={t.bookPlaceholder} dir="auto" />
            </Field>
            <BookFields t={t} catalog={catalog} />
            <FileDrop />
          </ActionForm>
        </Modal>
      </div>

      {books.length === 0 ? (
        <Empty icon={<Icon.BookOpen />} title={t.noBooks} hint={t.noBooksHint} />
      ) : (
        <div className="list">
          <div className="list-row list-head books-grid">
            <span>{t.bookTitle}</span>
            <span className="hide-sm">{t.subject}</span>
            <span className="hide-sm">{t.price}</span>
            <span className="hide-sm">{t.added}</span>
            <span />
          </div>
          {books.map((book) => (
            <div key={book.id} className="list-row books-grid">
              <Link href={`/read/${book.id}`} className="row-main">
                <span className="thumb">
                  <Cover id={book.id} version={coverVersion(book)} />
                </span>
                <span>
                  <strong dir="auto">{book.title}</strong>
                  <small className="num">
                    {book.pages} {t.pagesShort}
                    <span className="show-sm-inline"> · {formatPrice(book.price, locale, t.free)}</span>
                  </small>
                </span>
              </Link>
              <span className="hide-sm">
                <BookTags subject={book.subject} term={book.term} catalog={catalog} t={t} />
              </span>
              <span className="hide-sm num price-cell">{formatPrice(book.price, locale, t.free)}</span>
              <span className="hide-sm muted">{formatDate(book.created_at, locale)}</span>
              <div className="row-actions">
                <Modal title={t.editBook} label={t.edit} icon={<Icon.Pencil />} variant="icon">
                  <ActionForm action={updateBook} submit={t.save} cancel>
                    <input type="hidden" name="id" value={book.id} />
                    <Field label={t.bookTitle}>
                      <input className="input" name="title" required maxLength={120} defaultValue={book.title} dir="auto" />
                    </Field>
                    <Field label={t.section}>
                      <select className="input" name="sectionId" defaultValue={book.section_id}>
                        {sections.map((item) => (
                          <option key={item.id} value={item.id}>
                            {item.name}
                          </option>
                        ))}
                      </select>
                    </Field>
                    <BookFields t={t} catalog={catalog} defaults={book} />
                  </ActionForm>
                </Modal>
                <Modal
                  title={t.replaceFile}
                  description={t.replaceHint}
                  label={t.replaceFile}
                  icon={<Icon.Replace />}
                  variant="icon"
                >
                  <ActionForm action={replaceBookFile} submit={t.replace} cancel resetOnSuccess>
                    <input type="hidden" name="id" value={book.id} />
                    <FileDrop />
                  </ActionForm>
                </Modal>
                <Modal
                  title={t.deleteBook}
                  description={t.confirmDeleteBook}
                  label={t.delete}
                  icon={<Icon.Trash />}
                  variant="icon-danger"
                >
                  <ActionForm action={deleteBook} submit={t.delete} variant="danger" cancel>
                    <input type="hidden" name="id" value={book.id} />
                  </ActionForm>
                </Modal>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
