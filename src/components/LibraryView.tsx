"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { fold, readingKey } from "@/lib/format";
import { Icon } from "./icons";
import { Cover } from "./ui";
import { useUI } from "./UIProvider";

type ShelfBook = { id: number; title: string; pages: number; version: string };
type Shelf = { id: number; name: string; books: ShelfBook[] };

export function LibraryView({
  userId,
  heading,
  shelves,
}: {
  userId: number;
  heading: React.ReactNode;
  shelves: Shelf[];
}) {
  const { t } = useUI();
  const [query, setQuery] = useState("");
  const [lastPage, setLastPage] = useState<Record<number, number>>({});

  // Reading progress lives in this browser only (see Reader).
  useEffect(() => {
    const found: Record<number, number> = {};
    for (const book of shelves.flatMap((shelf) => shelf.books)) {
      const page = Number(localStorage.getItem(readingKey(userId, book.id)));
      if (page > 1) found[book.id] = Math.min(page, book.pages);
    }
    setLastPage(found);
  }, [userId, shelves]);

  const needle = fold(query.trim());
  const visible = needle
    ? shelves
        .map((shelf) => ({
          ...shelf,
          books: fold(shelf.name).includes(needle)
            ? shelf.books
            : shelf.books.filter((book) => fold(book.title).includes(needle)),
        }))
        .filter((shelf) => shelf.books.length > 0)
    : shelves;

  return (
    <>
      <div className="page-head">
        {heading}
        <label className="search">
          <Icon.Search />
          <input
            className="input"
            type="search"
            placeholder={t.searchBooks}
            aria-label={t.searchBooks}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
      </div>

      {visible.length === 0 && (
        <div className="empty">
          <span className="empty-icon">
            <Icon.Search />
          </span>
          <strong>{t.noResults}</strong>
        </div>
      )}

      {visible.map((shelf) => (
        <section key={shelf.id} className="shelf">
          <div className="shelf-head">
            <h2 dir="auto">{shelf.name}</h2>
            <span className="pill num">{shelf.books.length}</span>
          </div>
          <div className="books">
            {shelf.books.map((book) => {
              const page = lastPage[book.id];
              return (
                <Link key={book.id} href={`/read/${book.id}`} className="book">
                  <Cover id={book.id} version={book.version} />
                  <div className="book-info">
                    <span className="book-title">
                      <bdi>{book.title}</bdi>
                    </span>
                    {page ? (
                      <>
                        <div className="book-progress">
                          <span style={{ width: `${(page / book.pages) * 100}%` }} />
                        </div>
                        <span className="book-meta">
                          {t.page} {page} {t.of} {book.pages}
                        </span>
                      </>
                    ) : (
                      <span className="book-meta">
                        {book.pages} {t.pagesShort}
                      </span>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      ))}
    </>
  );
}
