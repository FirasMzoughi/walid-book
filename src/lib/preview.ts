/** What someone who has not bought a book may read of it. */
export const PREVIEW_PAGES = 10;

/** Never the whole book: one of 10 pages or fewer stops before its last page. */
export const previewPages = (pages: number) => Math.max(0, Math.min(PREVIEW_PAGES, pages - 1));
