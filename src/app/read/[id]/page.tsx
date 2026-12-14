import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Reader } from "@/components/Reader";
import { VersionChoice } from "@/components/VersionChoice";
import { requireUser } from "@/lib/auth";
import { accessTo, getBook } from "@/lib/library";
import { getI18n } from "@/lib/locale";
import { previewPages } from "@/lib/preview";
import { toVersion, versionFile } from "@/lib/versions";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ v?: string | string[] }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  await requireUser();
  return { title: (await getBook(Number((await params).id)))?.title };
}

export default async function ReadPage(props: Props) {
  const user = await requireUser();
  const book = await getBook(Number((await props.params).id));
  if (!book) notFound();
  const access = await accessTo(user, book);
  // My books lists only what was granted; a free or not yet bought book goes back to its own page.
  const bookPage = `/books/${book.id}`;
  const back = user.role === "admin" ? `/admin/sections/${book.section_id}` : access === "owned" ? "/my" : bookPage;

  // Two PDFs: the reader picks one. With a single PDF, any link opens that one.
  const asked = (await props.searchParams).v;
  if (book.phone_file && asked !== "web" && asked !== "phone") {
    return <VersionChoice book={book} back={back} t={(await getI18n()).t} />;
  }
  const version = book.phone_file ? toVersion(asked) : "web";
  const pages = versionFile(book, version)!.pages;
  const limit = access === "preview" ? previewPages(pages) : undefined;
  if (limit === 0) redirect(bookPage); // a single page: nothing to show before buying
  return (
    <Reader
      key={version}
      userId={user.id}
      bookId={book.id}
      title={book.title}
      pages={pages}
      limit={limit}
      version={version}
      other={book.phone_file ? (version === "web" ? "phone" : "web") : undefined}
      back={back}
    />
  );
}
