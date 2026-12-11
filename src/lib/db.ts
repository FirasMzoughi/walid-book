import "server-only";
import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";

/** Everything private (database, PDFs, page cache) lives here, never in /public. */
export const DATA_DIR = path.resolve(
  /* turbopackIgnore: true */ process.env.DATA_DIR || "data",
);
export const BOOKS_DIR = path.join(DATA_DIR, "books");
export const CACHE_DIR = path.join(DATA_DIR, "cache");

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL UNIQUE COLLATE NOCASE,
  name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin','user')),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS sections (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS books (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  section_id INTEGER NOT NULL REFERENCES sections(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  file TEXT NOT NULL,
  pages INTEGER NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS permissions (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  book_id INTEGER NOT NULL REFERENCES books(id) ON DELETE CASCADE,
  PRIMARY KEY (user_id, book_id)
);
`;

/** Changes made after the first release, applied once to older databases. */
function migrate(conn: Database.Database) {
  const columns = conn.prepare("PRAGMA table_info(users)").all() as { name: string }[];
  // Google sign-in: each account is matched by its Gmail address.
  if (!columns.some((column) => column.name === "email")) {
    conn.exec("ALTER TABLE users ADD COLUMN email TEXT");
  }
  conn.exec("CREATE UNIQUE INDEX IF NOT EXISTS users_email ON users (email COLLATE NOCASE)");

  // The store: every book has a subject, a term, a one-time price and a description.
  const bookColumns = (conn.prepare("PRAGMA table_info(books)").all() as { name: string }[]).map((c) => c.name);
  const addBookColumn = (name: string, definition: string) => {
    if (!bookColumns.includes(name)) conn.exec(`ALTER TABLE books ADD COLUMN ${name} ${definition}`);
  };
  addBookColumn("subject", "TEXT NOT NULL DEFAULT 'other'");
  addBookColumn("term", "INTEGER NOT NULL DEFAULT 0");
  addBookColumn("price", "REAL NOT NULL DEFAULT 0");
  addBookColumn("description", "TEXT NOT NULL DEFAULT ''");

  // A reader asks for a book; it opens only after the administrator approves by hand.
  conn.exec(`
    CREATE TABLE IF NOT EXISTS requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      book_id INTEGER NOT NULL REFERENCES books(id) ON DELETE CASCADE,
      status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
      price REAL NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      decided_at TEXT,
      UNIQUE (user_id, book_id)
    );
    CREATE INDEX IF NOT EXISTS requests_status ON requests (status, created_at);
    CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
  `);

  // Subjects and terms, written by the administrator. books.subject holds a subject key,
  // books.term a term id (0 = whole year). An empty name means "use the translation".
  conn.exec(`
    CREATE TABLE IF NOT EXISTS subjects (
      key TEXT PRIMARY KEY,
      name TEXT NOT NULL DEFAULT '',
      tone TEXT NOT NULL DEFAULT 'teal',
      position INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS terms (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL DEFAULT '',
      position INTEGER NOT NULL DEFAULT 0
    );
  `);
  if (!conn.prepare("SELECT 1 FROM subjects LIMIT 1").get()) {
    const add = conn.prepare("INSERT INTO subjects (key, tone, position) VALUES (?, ?, ?)");
    const defaults = [["math", "orange"], ["science", "green"], ["arabic", "purple"], ["french", "purple"], ["english", "purple"], ["other", "teal"]];
    defaults.forEach(([key, tone], index) => add.run(key, tone, index));
  }
  if (!conn.prepare("SELECT 1 FROM terms LIMIT 1").get()) {
    const add = conn.prepare("INSERT INTO terms (id, position) VALUES (?, ?)");
    for (const id of [1, 2, 3]) add.run(id, id);
  }
}

const MIGRATIONS_VERSION = 3;
const globalForDb = globalThis as unknown as { db?: Database.Database; dbVersion?: number };

export function db(): Database.Database {
  if (!globalForDb.db) {
    fs.mkdirSync(BOOKS_DIR, { recursive: true });
    fs.mkdirSync(CACHE_DIR, { recursive: true });
    const conn = new Database(path.join(DATA_DIR, "library.db"));
    conn.pragma("journal_mode = WAL");
    conn.pragma("foreign_keys = ON");
    conn.exec(SCHEMA);
    globalForDb.db = conn;
  }
  // Also runs on a connection kept alive across dev reloads.
  if (globalForDb.dbVersion !== MIGRATIONS_VERSION) {
    migrate(globalForDb.db);
    globalForDb.dbVersion = MIGRATIONS_VERSION;
  }
  return globalForDb.db;
}
