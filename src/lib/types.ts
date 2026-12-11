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
  subject: string;
  term: number;
  price: number;
  description: string;
  created_at: string;
}

export type RequestStatus = "pending" | "approved" | "rejected";

/** What a reader sees on a book: theirs to read, waiting, refused, or not asked yet. */
export type Ownership = "owned" | "pending" | "rejected" | "none";
