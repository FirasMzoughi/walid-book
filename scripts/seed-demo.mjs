// Builds a self-contained demo store in ./demo-data: primary-school textbooks (classes 3–6,
// mathematics and science, one book per term), drawn here as PDFs, plus demo subscribers
// and requests. Your real library (./data) is never touched.
//
//   npm run demo:seed     (re)create the demo store
//   npm run demo          start the site on it, at http://localhost:3002

import { createCanvas } from "@napi-rs/canvas";
import Database from "better-sqlite3";
import { randomBytes, randomUUID, scrypt } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { promisify } from "node:util";

const ROOT = path.resolve(import.meta.dirname, "..");
const DATA = path.join(ROOT, "demo-data");

/** The admin signs in with this fallback password; subscribers would use Google. */
const ADMIN = { username: "walid", name: "وليد", email: "walid@example.test", password: "walid-demo-2026" };
const READERS = [
  { name: "أم ياسين", email: "oum.yassine@example.test", days: 1 },
  { name: "محمد بن علي", email: "mohamed.benali@example.test", days: 2 },
  { name: "سلمى الطرابلسي", email: "salma.t@example.test", days: 3 },
  { name: "أحمد الجلاصي", email: "ahmed.j@example.test", days: 6 },
  { name: "Sarra Mejri", email: "sarra.mejri@example.test", days: 9 },
  { name: "تلميذ تجريبي", email: "eleve@example.test", days: 14 },
];

const GRADES = [
  { name: "السنة 3 ابتدائي", word: "الثالثة", n: 3 },
  { name: "السنة 4 ابتدائي", word: "الرابعة", n: 4 },
  { name: "السنة 5 ابتدائي", word: "الخامسة", n: 5 },
  { name: "السنة 6 ابتدائي", word: "السادسة", n: 6 },
];
const TERMS = ["الأول", "الثاني", "الثالث"];
const SUBJECTS = {
  math: {
    title: "الرياضيات",
    colors: ["#155f69", "#1f8a97", "#ddf0f2"],
    lessons: ["الأعداد إلى 100000", "الجمع والطرح", "الضرب", "القسمة", "الكسور", "الأشكال الهندسية", "القيس", "حل المسائل"],
    description:
      "كل دروس الرياضيات للثلاثي {term}: شرح مبسّط، أمثلة محلولة، وتمارين متدرجة مع وضعيات إدماجية في آخر كل محور.",
  },
  science: {
    title: "الإيقاظ العلمي",
    colors: ["#2b8a35", "#3aa845", "#e2f5e3"],
    lessons: ["جسم الإنسان", "التغذية", "النبات", "الحيوانات", "الماء", "الهواء", "الضوء", "الطاقة"],
    description:
      "دروس الإيقاظ العلمي للثلاثي {term} مع صور توضيحية وأنشطة ملاحظة وتجارب بسيطة يمكن إنجازها في المنزل.",
  },
};
const PRICES = { 3: { math: 12, science: 10 }, 4: { math: 12, science: 10 }, 5: { math: 15, science: 12 }, 6: { math: 15, science: 12.5 } };

/* ------------------------------------------------------------------ Drawing */

const FONT = '"Segoe UI", Tahoma, Arial, sans-serif';

function cover(ctx, w, h, subject, grade, termIndex) {
  const [deep, mid, soft] = subject.colors;
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, mid);
  g.addColorStop(1, deep);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // Playful shapes, different for each term.
  ctx.save();
  ctx.globalAlpha = 0.16;
  ctx.fillStyle = "#ffffff";
  const seeds = [[0.15, 0.62, 0.22], [0.82, 0.5, 0.16], [0.5, 0.78, 0.3], [0.9, 0.86, 0.12], [0.1, 0.9, 0.1]];
  seeds.forEach(([x, y, r], i) => {
    ctx.beginPath();
    if ((i + termIndex) % 3 === 0) ctx.arc(x * w, y * h, r * w, 0, Math.PI * 2);
    else if ((i + termIndex) % 3 === 1) ctx.rect(x * w - r * w * 0.7, y * h - r * w * 0.7, r * w * 1.4, r * w * 1.4);
    else {
      ctx.moveTo(x * w, y * h - r * w);
      ctx.lineTo(x * w + r * w, y * h + r * w * 0.8);
      ctx.lineTo(x * w - r * w, y * h + r * w * 0.8);
      ctx.closePath();
    }
    ctx.fill();
  });
  ctx.restore();

  // Big symbols in the middle: arithmetic for maths, a sun and a leaf for science.
  ctx.fillStyle = "rgba(255,255,255,0.9)";
  ctx.strokeStyle = "rgba(255,255,255,0.9)";
  if (subject.title === "الرياضيات") {
    ctx.textAlign = "center";
    ctx.font = `bold ${w * 0.2}px ${FONT}`;
    const glyphs = ["+", "×", "÷", "="];
    ctx.fillText(glyphs[termIndex] + " " + glyphs[(termIndex + 1) % 4], w / 2, h * 0.66);
  } else {
    const cy = h * 0.6;
    // Sun
    const sx = w * (termIndex === 1 ? 0.68 : 0.32);
    ctx.beginPath();
    ctx.arc(sx, cy, w * 0.07, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = w * 0.018;
    ctx.lineCap = "round";
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      ctx.beginPath();
      ctx.moveTo(sx + Math.cos(a) * w * 0.1, cy + Math.sin(a) * w * 0.1);
      ctx.lineTo(sx + Math.cos(a) * w * 0.14, cy + Math.sin(a) * w * 0.14);
      ctx.stroke();
    }
    // Leaf
    const lx = w * (termIndex === 1 ? 0.32 : 0.68);
    ctx.save();
    ctx.translate(lx, cy);
    ctx.rotate(-Math.PI / 5 + termIndex * 0.3);
    ctx.beginPath();
    ctx.moveTo(0, -w * 0.13);
    ctx.quadraticCurveTo(w * 0.11, 0, 0, w * 0.13);
    ctx.quadraticCurveTo(-w * 0.11, 0, 0, -w * 0.13);
    ctx.fill();
    ctx.strokeStyle = subject.colors[0];
    ctx.lineWidth = w * 0.008;
    ctx.beginPath();
    ctx.moveTo(0, -w * 0.1);
    ctx.lineTo(0, w * 0.16);
    ctx.stroke();
    ctx.restore();
  }

  // Title block.
  ctx.direction = "rtl";
  ctx.textAlign = "right";
  ctx.fillStyle = soft;
  ctx.font = `600 ${w * 0.045}px ${FONT}`;
  ctx.fillText(`السنة ${grade.word} من التعليم الأساسي`, w * 0.9, h * 0.12);
  ctx.fillStyle = "#ffffff";
  ctx.font = `bold ${w * 0.115}px ${FONT}`;
  ctx.fillText(subject.title, w * 0.9, h * 0.25);

  // Term ribbon.
  ctx.fillStyle = "#f2c063";
  const rw = w * 0.5;
  ctx.beginPath();
  ctx.roundRect(w * 0.9 - rw, h * 0.3, rw, h * 0.065, h * 0.032);
  ctx.fill();
  ctx.fillStyle = "#3a2604";
  ctx.font = `bold ${w * 0.048}px ${FONT}`;
  ctx.fillText(`الثلاثي ${TERMS[termIndex]}`, w * 0.86, h * 0.346);

  // Big grade number.
  ctx.textAlign = "left";
  ctx.direction = "ltr";
  ctx.fillStyle = "rgba(255,255,255,0.95)";
  ctx.font = `bold ${w * 0.22}px ${FONT}`;
  ctx.fillText(String(grade.n), w * 0.08, h * 0.3);

  // Footer band.
  ctx.fillStyle = "rgba(0,0,0,0.18)";
  ctx.fillRect(0, h * 0.92, w, h * 0.08);
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.font = `600 ${w * 0.038}px ${FONT}`;
  ctx.fillText("نسخة رقمية · مكتبة وليد", w / 2, h * 0.97);
}

function inner(ctx, w, h, subject, page, termIndex) {
  const [deep, , soft] = subject.colors;
  ctx.fillStyle = "#fffefa";
  ctx.fillRect(0, 0, w, h);
  const m = w * 0.08;
  const lesson = subject.lessons[(page + termIndex * 3) % subject.lessons.length];

  ctx.fillStyle = soft;
  ctx.fillRect(0, 0, w, h * 0.11);
  ctx.fillStyle = deep;
  ctx.direction = "rtl";
  ctx.textAlign = "right";
  ctx.font = `bold ${w * 0.05}px ${FONT}`;
  ctx.fillText(`الدرس ${page}: ${lesson}`, w - m, h * 0.072);

  // Paragraphs as soft grey lines.
  const line = (y, ratio) => {
    ctx.fillStyle = "#d9d6cf";
    ctx.beginPath();
    ctx.roundRect(w - m - (w - 2 * m) * ratio, y, (w - 2 * m) * ratio, h * 0.009, 4);
    ctx.fill();
  };
  let y = h * 0.16;
  for (let i = 0; i < 6; i++, y += h * 0.024) line(y, i === 5 ? 0.55 : 0.93 - (i % 3) * 0.05);

  // A figure.
  y += h * 0.03;
  ctx.strokeStyle = deep;
  ctx.lineWidth = w * 0.004;
  ctx.fillStyle = soft;
  ctx.beginPath();
  ctx.roundRect(m, y, w - 2 * m, h * 0.25, 18);
  ctx.fill();
  ctx.save();
  ctx.globalAlpha = 0.75;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    const cx = m + (w - 2 * m) * (0.18 + i * 0.21);
    if (subject.title === "الرياضيات") ctx.rect(cx - w * 0.05, y + h * 0.06, w * 0.1, h * 0.12 - i * h * 0.015);
    else ctx.arc(cx, y + h * 0.125, w * (0.035 + i * 0.012), 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
  y += h * 0.29;

  // Exercise box.
  ctx.fillStyle = deep;
  ctx.font = `bold ${w * 0.042}px ${FONT}`;
  ctx.fillText("أتمرّن", w - m, y + h * 0.02);
  y += h * 0.045;
  ctx.strokeStyle = "#e3ded3";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(m, y, w - 2 * m, h * 0.24, 14);
  ctx.stroke();
  let yy = y + h * 0.035;
  for (let i = 0; i < 4; i++, yy += h * 0.05) {
    ctx.fillStyle = deep;
    ctx.beginPath();
    ctx.arc(w - m - w * 0.04, yy + h * 0.004, w * 0.012, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#d9d6cf";
    ctx.beginPath();
    ctx.roundRect(m + w * 0.06, yy, (w - 2 * m) * (0.7 - i * 0.08), h * 0.009, 4);
    ctx.fill();
  }

  ctx.fillStyle = "#9a958b";
  ctx.textAlign = "center";
  ctx.font = `${w * 0.03}px ${FONT}`;
  ctx.fillText(String(page + 1), w / 2, h * 0.965);
}

/* ------------------------------------------------------------------ Minimal PDF of JPEG pages */

function pdfFromJpegs(images) {
  const W = 595, H = 842; // A4 in points
  const chunks = [];
  const offsets = [];
  let length = 0;
  const push = (data) => {
    const buffer = typeof data === "string" ? Buffer.from(data, "latin1") : data;
    chunks.push(buffer);
    length += buffer.length;
  };
  const object = (id, body, stream) => {
    offsets[id] = length;
    push(`${id} 0 obj\n${body}\n`);
    if (stream) {
      push("stream\n");
      push(stream);
      push("\nendstream\n");
    }
    push("endobj\n");
  };

  push("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n");
  const pageIds = images.map((_, i) => 3 + i * 3);
  object(1, "<< /Type /Catalog /Pages 2 0 R >>");
  object(2, `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${images.length} >>`);
  images.forEach(({ data, width, height }, i) => {
    const pageId = 3 + i * 3;
    const content = `q ${W} 0 0 ${H} 0 0 cm /Im0 Do Q`;
    object(
      pageId,
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /XObject << /Im0 ${pageId + 2} 0 R >> >> /Contents ${pageId + 1} 0 R >>`,
    );
    object(pageId + 1, `<< /Length ${content.length} >>`, Buffer.from(content, "latin1"));
    object(
      pageId + 2,
      `<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${data.length} >>`,
      data,
    );
  });
  const count = 3 + images.length * 3;
  const xref = length;
  push(`xref\n0 ${count}\n0000000000 65535 f \n`);
  for (let id = 1; id < count; id++) push(`${String(offsets[id]).padStart(10, "0")} 00000 n \n`);
  push(`trailer\n<< /Size ${count} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  return Buffer.concat(chunks);
}

async function textbook(subject, grade, termIndex, pages) {
  const width = 900, height = 1273;
  const images = [];
  for (let p = 0; p < pages; p++) {
    const canvas = createCanvas(width, height);
    const ctx = canvas.getContext("2d");
    if (p === 0) cover(ctx, width, height, subject, grade, termIndex);
    else inner(ctx, width, height, subject, p, termIndex);
    images.push({ data: await canvas.encode("jpeg", 82), width, height });
  }
  return pdfFromJpegs(images);
}

/* ------------------------------------------------------------------ Database */

// Same tables as src/lib/db.ts (after its migrations) — keep the two in step.
const SCHEMA = `
CREATE TABLE users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL UNIQUE COLLATE NOCASE,
  name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin','user')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  email TEXT
);
CREATE UNIQUE INDEX users_email ON users (email COLLATE NOCASE);
CREATE TABLE sessions (
  token_hash TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL
);
CREATE TABLE sections (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE books (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  section_id INTEGER NOT NULL REFERENCES sections(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  file TEXT NOT NULL,
  pages INTEGER NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  subject TEXT NOT NULL DEFAULT 'other',
  term INTEGER NOT NULL DEFAULT 0,
  price REAL NOT NULL DEFAULT 0,
  description TEXT NOT NULL DEFAULT ''
);
CREATE TABLE permissions (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  book_id INTEGER NOT NULL REFERENCES books(id) ON DELETE CASCADE,
  PRIMARY KEY (user_id, book_id)
);
CREATE TABLE requests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  book_id INTEGER NOT NULL REFERENCES books(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  price REAL NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  decided_at TEXT,
  UNIQUE (user_id, book_id)
);
CREATE INDEX requests_status ON requests (status, created_at);
CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
`;

// Same format as src/lib/password.ts: "salt:key", both hex.
async function hashPassword(password) {
  const salt = randomBytes(16);
  const key = await promisify(scrypt)(password, salt, 64);
  return `${salt.toString("hex")}:${key.toString("hex")}`;
}

fs.rmSync(DATA, { recursive: true, force: true });
fs.mkdirSync(path.join(DATA, "books"), { recursive: true });
fs.mkdirSync(path.join(DATA, "cache"), { recursive: true });

const db = new Database(path.join(DATA, "library.db"));
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");
db.exec(SCHEMA);

const ago = (days, hours = 0) => `datetime('now', '-${days} days', '-${hours} hours')`;

db.prepare("INSERT INTO users (username, name, email, password_hash, role) VALUES (?, ?, ?, ?, 'admin')").run(
  ADMIN.username,
  ADMIN.name,
  ADMIN.email,
  await hashPassword(ADMIN.password),
);
const readerIds = READERS.map(
  (reader) =>
    Number(
      db
        .prepare(`INSERT INTO users (username, name, email, password_hash, role, created_at) VALUES (?, ?, ?, '', 'user', ${ago(reader.days)})`)
        .run(reader.email, reader.name, reader.email).lastInsertRowid,
    ),
);

const books = [];
for (const grade of GRADES) {
  const sectionId = Number(db.prepare("INSERT INTO sections (name) VALUES (?)").run(grade.name).lastInsertRowid);
  for (const [key, subject] of Object.entries(SUBJECTS)) {
    for (let term = 0; term < 3; term++) {
      const pages = 10 + ((grade.n + term) % 3) * 2;
      const data = await textbook(subject, grade, term, pages);
      const file = `${randomUUID()}.pdf`;
      fs.writeFileSync(path.join(DATA, "books", file), data);
      const title = `${subject.title} · الثلاثي ${TERMS[term]}`;
      const price = PRICES[grade.n][key];
      const description = subject.description.replace("{term}", TERMS[term]);
      const id = Number(
        db
          .prepare(
            "INSERT INTO books (section_id, title, file, pages, subject, term, price, description) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
          )
          .run(sectionId, title, file, pages, key, term + 1, price, description).lastInsertRowid,
      );
      books.push({ id, grade: grade.n, subject: key, term: term + 1, price });
      console.log(`  ${grade.name} / ${title} — ${pages} pages, ${price} DT`);
    }
  }
}

// A believable week of activity: [reader index, grade, subject, term, status, days ago].
const find = (grade, subject, term) => books.find((b) => b.grade === grade && b.subject === subject && b.term === term);
const ACTIVITY = [
  [0, 5, "math", 2, "pending", 0],
  [0, 5, "science", 2, "pending", 0],
  [0, 5, "math", 1, "approved", 1],
  [1, 3, "math", 2, "pending", 0],
  [1, 3, "science", 1, "approved", 2],
  [2, 6, "math", 2, "pending", 1],
  [2, 6, "math", 1, "approved", 3],
  [2, 6, "science", 1, "approved", 3],
  [3, 4, "science", 2, "rejected", 4],
  [3, 4, "math", 2, "approved", 5],
  [4, 5, "math", 1, "approved", 7],
  [4, 5, "math", 2, "approved", 6],
  [5, 5, "math", 2, "approved", 10],
  [5, 5, "science", 2, "approved", 10],
  [5, 5, "math", 3, "pending", 0],
];
for (const [reader, grade, subject, term, status, days] of ACTIVITY) {
  const book = find(grade, subject, term);
  const userId = readerIds[reader];
  db.prepare(
    `INSERT INTO requests (user_id, book_id, status, price, created_at, decided_at)
     VALUES (?, ?, ?, ?, ${ago(days, 3)}, ${status === "pending" ? "NULL" : ago(days)})`,
  ).run(userId, book.id, status, book.price);
  if (status === "approved") db.prepare("INSERT INTO permissions (user_id, book_id) VALUES (?, ?)").run(userId, book.id);
}

const setting = db.prepare("INSERT INTO settings (key, value) VALUES (?, ?)");
setting.run(
  "payment_info",
  "ادفع عبر D17 أو حوالة بريدية، ثم أرسل صورة الوصل مع بريدك الإلكتروني عبر واتساب. نوافق على طلبك في نفس اليوم.",
);
setting.run("contact_phone", "+216 00 000 000");
setting.run("contact_email", "contact@example.test");

db.close();
console.log(`\nDemo store ready in demo-data/ with ${books.length} books. Run: npm run demo`);
