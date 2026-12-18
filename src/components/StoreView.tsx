"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { type Catalog, findSubject } from "@/lib/catalog";
import { fold } from "@/lib/format";
import type { Ownership } from "@/lib/types";
import { Icon } from "./icons";
import { BookTags, Cover, StatusBadge, SubjectIcon } from "./ui";
import { useUI } from "./UIProvider";

export type StoreBook = {
  id: number;
  sectionId: number;
  title: string;
  subject: string;
  term: number;
  pages: number;
  price: string;
  version: string;
  status: Ownership;
};

const GRADE_KEY = "store:grade";

export function StoreView({
  grades,
  books,
  catalog,
}: {
  grades: { id: number; name: string }[];
  books: StoreBook[];
  catalog: Catalog;
}) {
  const { t } = useUI();
  const [grade, setGrade] = useState(0);
  const [subject, setSubject] = useState("");
  const [term, setTerm] = useState(0);
  const [query, setQuery] = useState("");

  // Parents usually come back for the same class: remember it on this device.
  useEffect(() => {
    const saved = Number(localStorage.getItem(GRADE_KEY));
    if (grades.some((item) => item.id === saved)) setGrade(saved);
  }, [grades]);
  const chooseGrade = (id: number) => {
    setGrade(id);
    localStorage.setItem(GRADE_KEY, String(id));
  };

  // Only subjects and terms that have books; a book whose subject was removed shows under no filter.
  const subjects = catalog.subjects.filter((item) => books.some((book) => book.subject === item.key));
  const terms = catalog.terms.filter((item) => books.some((book) => book.term === item.id));
  const needle = fold(query.trim());
  const visible = books.filter(
    (book) =>
      (!grade || book.sectionId === grade) &&
      (!subject || book.subject === subject) &&
      (!term || book.term === term) &&
      (!needle || fold(book.title).includes(needle)),
  );
  const filtered = Boolean(grade || subject || term || needle);

  // With one class chosen, shelves are subjects; otherwise they are classes.
  const shelves = grade
    ? subjects.map((item) => ({
        id: item.key,
        name: item.name,
        icon: <SubjectIcon subject={item.key} />,
        books: visible.filter((book) => book.subject === item.key),
      }))
    : grades.map((item) => ({
        id: String(item.id),
        name: item.name,
        icon: <Icon.Layers />,
        books: visible.filter((book) => book.sectionId === item.id),
      }));

  return (
    <>
      <div className="filters" role="search">
        <div className="chips" role="tablist" aria-label={t.section}>
          <button type="button" className="chip" aria-pressed={grade === 0} onClick={() => chooseGrade(0)}>
            {t.allGrades}
          </button>
          {grades.map((item) => (
            <button
              key={item.id}
              type="button"
              className="chip"
              aria-pressed={grade === item.id}
              onClick={() => chooseGrade(item.id)}
            >
              <bdi>{item.name}</bdi>
            </button>
          ))}
        </div>
        <div className="filters-row">
          <div className="segmented" aria-label={t.subject}>
            <button type="button" aria-pressed={subject === ""} onClick={() => setSubject("")}>
              {t.allSubjects}
            </button>
            {subjects.map((item) => (
              <button key={item.key} type="button" aria-pressed={subject === item.key} onClick={() => setSubject(item.key)}>
                <SubjectIcon subject={item.key} />
                <bdi>{item.name}</bdi>
              </button>
            ))}
          </div>
          <div className="segmented" aria-label={t.term}>
            <button type="button" aria-pressed={term === 0} onClick={() => setTerm(0)}>
              {t.allTerms}
            </button>
            {terms.map((item) => (
              <button key={item.id} type="button" aria-pressed={term === item.id} onClick={() => setTerm(item.id)}>
                <bdi>{item.name}</bdi>
              </button>
            ))}
          </div>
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
      </div>

      <div className="results-bar">
        <span className="muted">
          <span className="num">{visible.length}</span> {t.bookCount}
        </span>
        {filtered && (
          <button
            type="button"
            className="link-btn"
            onClick={() => {
              chooseGrade(0);
              setSubject("");
              setTerm(0);
              setQuery("");
            }}
          >
            <Icon.X />
            {t.resetFilters}
          </button>
        )}
      </div>

      {visible.length === 0 && (
        <div className="empty">
          <span className="empty-icon">
            <Icon.Search />
          </span>
          <strong>{t.noResults}</strong>
        </div>
      )}

      {shelves
        .filter((shelf) => shelf.books.length > 0)
        .map((shelf) => (
          <section key={shelf.id} className="shelf">
            <div className="shelf-head">
              <span className="shelf-icon">{shelf.icon}</span>
              <h2 dir="auto">{shelf.name}</h2>
              <span className="pill num">{shelf.books.length}</span>
            </div>
            <div className="products">
              {shelf.books.map((book) => (
                <ProductCard key={book.id} book={book} catalog={catalog} />
              ))}
            </div>
          </section>
        ))}
    </>
  );
}

export function ProductCard({ book, catalog }: { book: StoreBook; catalog: Catalog }) {
  const { t } = useUI();
  const owned = book.status === "owned";
  const free = book.status === "free";
  const readable = owned || free;
  const tone = findSubject(catalog, book.subject, t).tone;
  return (
    <Link href={readable ? `/read/${book.id}` : `/books/${book.id}`} className={`product tone-${tone}`}>
      <div className="product-art">
        <Cover id={book.id} version={book.version} look="3d" />
        {owned && (
          <span className="product-owned" title={t.statusOwned}>
            <Icon.Check />
          </span>
        )}
      </div>
      <div className="product-body">
        <BookTags subject={book.subject} term={book.term} catalog={catalog} t={t} />
        <span className="product-title">
          <bdi>{book.title}</bdi>
        </span>
        <div className="product-foot">
          {free || book.status === "none" ? (
            <span className={free ? "price is-free" : "price"}>
              <strong className="num">{book.price}</strong>
              {!free && (
                <small>
                  <Icon.Infinity />
                  {t.lifetime}
                </small>
              )}
            </span>
          ) : (
            <StatusBadge status={book.status} t={t} />
          )}
          <span className="product-cta">
            {readable ? t.readNow : t.viewDetails}
            <Icon.ChevronEnd />
          </span>
        </div>
      </div>
    </Link>
  );
}
