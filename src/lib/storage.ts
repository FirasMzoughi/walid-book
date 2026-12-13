import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Book PDFs and their rendered pages, in Supabase Storage. Both buckets are private:
 * only this server reads them, with the secret key, and only after checking access.
 * Needs SUPABASE_URL and SUPABASE_SECRET_KEY — see README.
 */

export const BOOKS_BUCKET = "books";
export const CACHE_BUCKET = "page-cache";

const globalForStorage = globalThis as unknown as { supabase?: SupabaseClient; buckets?: Promise<void> };

function admin(): SupabaseClient {
  if (!globalForStorage.supabase) {
    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_SECRET_KEY;
    if (!url || !key) throw new Error("SUPABASE_URL and SUPABASE_SECRET_KEY must be set (see README: Supabase).");
    globalForStorage.supabase = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return globalForStorage.supabase;
}

/** Creates the two private buckets the first time, so there is nothing to set up by hand. */
function buckets(): Promise<void> {
  globalForStorage.buckets ??= (async () => {
    const storage = admin().storage;
    for (const name of [BOOKS_BUCKET, CACHE_BUCKET]) {
      const { error } = await storage.getBucket(name);
      if (!error) continue;
      const created = await storage.createBucket(name, { public: false });
      if (created.error && !/already exists/i.test(created.error.message)) throw created.error;
    }
  })().catch((error) => {
    globalForStorage.buckets = undefined;
    throw error;
  });
  return globalForStorage.buckets;
}

export async function putFile(bucket: string, path: string, data: Buffer, contentType: string) {
  await buckets();
  const { error } = await admin().storage.from(bucket).upload(path, data, { contentType, upsert: true });
  if (error) throw error;
}

/** The file's bytes, or null if it does not exist. */
export async function getFile(bucket: string, path: string): Promise<Buffer | null> {
  await buckets();
  const { data, error } = await admin().storage.from(bucket).download(path);
  if (error || !data) return null;
  return Buffer.from(await data.arrayBuffer());
}

/** Names of the files directly inside a folder. */
export async function listFolder(bucket: string, folder: string): Promise<string[]> {
  await buckets();
  const names: string[] = [];
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await admin().storage.from(bucket).list(folder, { limit: 1000, offset });
    if (error || !data) break;
    names.push(...data.map((item) => item.name));
    if (data.length < 1000) break;
  }
  return names;
}

export async function removeFiles(bucket: string, paths: string[]) {
  if (paths.length === 0) return;
  await buckets();
  for (let i = 0; i < paths.length; i += 500) {
    await admin().storage.from(bucket).remove(paths.slice(i, i + 500));
  }
}
