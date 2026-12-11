"use client";

import { useState } from "react";
import { fold } from "@/lib/format";
import { Icon } from "./icons";
import { useUI } from "./UIProvider";

type Group = { id: number; name: string; books: { id: number; title: string }[] };

/**
 * Checkboxes named "book", one per title, grouped by chapter. Rows hidden by the search
 * stay in the form, so a filtered save never drops access to books you can't see.
 */
export function PermissionsEditor({ groups, granted }: { groups: Group[]; granted: number[] }) {
  const { t } = useUI();
  const [chosen, setChosen] = useState(() => new Set(granted));
  const [query, setQuery] = useState("");
  const needle = fold(query.trim());
  const total = groups.reduce((sum, group) => sum + group.books.length, 0);

  const set = (ids: number[], on: boolean) =>
    setChosen((current) => {
      const next = new Set(current);
      for (const id of ids) {
        if (on) next.add(id);
        else next.delete(id);
      }
      return next;
    });

  return (
    <div>
      <div className="perm-bar">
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
        <span className="pill num">
          {chosen.size} / {total} {t.selected}
        </span>
      </div>

      <div className="perm-groups">
        {groups.map((group) => {
          const ids = group.books.map((book) => book.id);
          const count = ids.filter((id) => chosen.has(id)).length;
          const groupMatches = fold(group.name).includes(needle);
          const shown = group.books.filter((book) => groupMatches || fold(book.title).includes(needle));
          return (
            <div key={group.id} className="perm-group" hidden={shown.length === 0}>
              <label className="perm-group-head">
                <input
                  type="checkbox"
                  className="checkbox"
                  checked={count === ids.length}
                  ref={(box) => {
                    if (box) box.indeterminate = count > 0 && count < ids.length;
                  }}
                  onChange={(event) => set(ids, event.target.checked)}
                />
                <span dir="auto">{group.name}</span>
                <span className="num">
                  {count} / {ids.length}
                </span>
              </label>
              <div className="perm-items">
                {group.books.map((book) => (
                  <label key={book.id} className="perm-item" hidden={!shown.includes(book)}>
                    <input
                      type="checkbox"
                      className="checkbox"
                      name="book"
                      value={book.id}
                      checked={chosen.has(book.id)}
                      onChange={(event) => set([book.id], event.target.checked)}
                    />
                    <span dir="auto">{book.title}</span>
                  </label>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
