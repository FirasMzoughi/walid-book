"use client";

import { type CSSProperties, useEffect, useRef, useState } from "react";

/** Bump when the server starts drawing covers differently, so browsers drop the old picture. */
const COVER_FORMAT = 2;

/**
 * A book's cover in a fixed slot. The book inside takes the cover's own shape once the
 * picture has loaded, so a wide or tall first page is shown whole, never cut.
 * `look="3d"` stands it up as a real book: turned a little, with its pages showing.
 */
export function Cover({ id, version, look = "flat" }: { id: number; version: string; look?: "flat" | "3d" }) {
  const image = useRef<HTMLImageElement>(null);
  const [ratio, setRatio] = useState<number | null>(null);
  const measure = (img: HTMLImageElement) => {
    if (img.naturalWidth && img.naturalHeight) setRatio(img.naturalWidth / img.naturalHeight);
  };
  // A cached picture can finish loading before React is listening for it.
  useEffect(() => {
    if (image.current?.complete) measure(image.current);
  }, []);

  return (
    <div className={look === "3d" ? "book-cover is-3d" : "book-cover"}>
      <div
        className={ratio ? "cover-book is-loaded" : "cover-book"}
        style={ratio ? ({ "--r": ratio } as CSSProperties) : undefined}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- private image, served per user */}
        <img
          ref={image}
          src={`/api/books/${id}/cover?v=${version}.${COVER_FORMAT}`}
          alt=""
          loading="lazy"
          draggable={false}
          onLoad={(event) => measure(event.currentTarget)}
        />
        {look === "3d" && <span className="cover-pages" aria-hidden="true" />}
      </div>
    </div>
  );
}
