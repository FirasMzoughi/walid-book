import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Reader } from "@/components/Reader";
import { requireUser } from "@/lib/auth";
import { getBook, getBookFor } from "@/lib/library";

type Props = { params: Promise<{ id: string }> };

async function load({ params }: Props) {
  const user = await requireUser();
  return { user, book: await getBookFor(user, Number((await params).id)) };
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  return { title: (await load(props)).book?.title };
}

export default async function ReadPage(props: Props) {
  const { user, book } = await load(props);
  if (!book) {
    // Not unlocked yet: show the book's page, where it can be requested.
    const id = Number((await props.params).id);
    if (await getBook(id)) redirect(`/books/${id}`);
    notFound();
  }
  const back = user.role === "admin" ? `/admin/sections/${book.section_id}` : "/my";
  return <Reader userId={user.id} bookId={book.id} title={book.title} pages={book.pages} back={back} />;
}
