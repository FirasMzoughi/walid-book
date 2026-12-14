export type Role = "admin" | "user";

export interface User {
  id: number;
  username: string;
  name: string;
  email: string | null;
  role: Role;
}

export interface Section {
  id: number;
  name: string;
}

export interface Book {
  id: number;
  section_id: number;
  title: string;
  file: string;
  pages: number;
  /** The optional second PDF, laid out for phones (see versions.ts). */
  phone_file: string | null;
  phone_pages: number | null;
  subject: string;
  term: number;
  /** Opens for every signed-in reader, without a request. Never guessed from the price. */
  free: boolean;
  /** In dinars; 0 = not decided yet. Kept, but not asked, while the book is free. */
  price: number;
  /** How many pages can be read before buying, in each version. 0 = none (see preview.ts). */
  preview_pages: number;
  description: string;
  created_at: string;
}

export type RequestStatus = "pending" | "approved" | "rejected";

/** What a reader sees on a book: theirs to read, free for all, waiting, refused, or not asked yet. */
export type Ownership = "owned" | "free" | "pending" | "rejected" | "none";

/** How much of a book a reader may open: all of it (theirs, or free for all), or its first pages. */
export type Access = "owned" | "free" | "preview";
