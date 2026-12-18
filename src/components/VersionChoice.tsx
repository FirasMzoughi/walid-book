import Link from "next/link";
import type { Messages } from "@/lib/i18n";
import { coverVersion } from "@/lib/library";
import type { Book } from "@/lib/types";
import { readPath, type Version } from "@/lib/versions";
import { Icon } from "./icons";
import { Cover } from "./ui";

/** The two ways to open a book that has both PDFs. CSS marks the one that suits this screen. */
export function VersionLinks({ book, t }: { book: Book; t: Messages }) {
  const versions: { version: Version; icon: React.ReactNode; name: string; hint: string; pages: number }[] = [
    { version: "phone", icon: <Icon.Smartphone />, name: t.phoneVersion, hint: t.phoneVersionHint, pages: book.phone_pages ?? 0 },
    { version: "web", icon: <Icon.Monitor />, name: t.webVersion, hint: t.webVersionHint, pages: book.pages },
  ];
  return (
    <div className="versions">
      {versions.map(({ version, icon, name, hint, pages }) => (
        <Link key={version} href={readPath(book.id, version)} className={`version version-${version}`}>
          <span className="version-icon">{icon}</span>
          <span className="version-text">
            <strong>{name}</strong>
            <small>{hint}</small>
            <small>
              <span className="num">{pages}</span> {t.pagesCount}
            </small>
          </span>
          <span className="version-best">{t.bestHere}</span>
        </Link>
      ))}
    </div>
  );
}

/** Shown instead of the reader when the link does not say which version to open. */
export function VersionChoice({ book, back, t }: { book: Book; back: string; t: Messages }) {
  return (
    <main className="choice">
      <Link href={back} className="btn btn-secondary choice-back">
        <Icon.ArrowBack />
        {t.back}
      </Link>
      <div className="choice-card">
        <div className="choice-cover">
          <Cover id={book.id} version={coverVersion(book)} look="3d" />
        </div>
        <h1 dir="auto">{book.title}</h1>
        <p className="lede">{t.chooseVersion}</p>
        <VersionLinks book={book} t={t} />
      </div>
    </main>
  );
}
