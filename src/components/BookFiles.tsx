import { deletePhoneFile, replaceBookFile } from "@/actions/admin";
import type { Messages } from "@/lib/i18n";
import type { Book } from "@/lib/types";
import type { Version } from "@/lib/versions";
import { ActionForm } from "./ActionForm";
import { FileDrop } from "./FileDrop";
import { Icon } from "./icons";
import { Modal } from "./Modal";

/** The admin's view of a book's one or two PDFs: replace either, add or remove the phone one. */
export function BookFiles({ book, t }: { book: Book; t: Messages }) {
  const slots: { version: Version; icon: React.ReactNode; name: string; hint: string; pages: number | null }[] = [
    { version: "web", icon: <Icon.Monitor />, name: t.webVersion, hint: t.webPdfHint, pages: book.pages },
    { version: "phone", icon: <Icon.Smartphone />, name: t.phoneVersion, hint: t.phonePdfHint, pages: book.phone_pages },
  ];
  return (
    <div className="file-slots">
      {slots.map(({ version, icon, name, hint, pages }) => (
        <section key={version} className="file-slot">
          <div className="file-slot-head">
            {icon}
            <h3>{name}</h3>
            <span className={pages === null ? "pill" : "pill accent"}>
              {pages === null ? t.noPhoneFile : `${pages} ${t.pagesShort}`}
            </span>
            {version === "phone" && pages !== null && (
              <Modal
                title={t.removePhoneFile}
                description={t.removePhoneFileHint}
                label={t.removePhoneFile}
                icon={<Icon.Trash />}
                variant="icon-danger"
              >
                <ActionForm action={deletePhoneFile} submit={t.delete} variant="danger" cancel>
                  <input type="hidden" name="id" value={book.id} />
                </ActionForm>
              </Modal>
            )}
          </div>
          <p className="hint">{hint}</p>
          <ActionForm action={replaceBookFile} submit={pages === null ? t.addPhoneFile : t.replace} resetOnSuccess>
            <input type="hidden" name="id" value={book.id} />
            <input type="hidden" name="version" value={version} />
            <FileDrop label={name} />
          </ActionForm>
        </section>
      ))}
    </div>
  );
}
