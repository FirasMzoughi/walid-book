"use client";

import { createBook, replaceBookFile } from "@/actions/admin";
import type { ActionState } from "@/lib/forms";
import { ActionForm, isNavigation } from "./ActionForm";
import { useUI } from "./UIProvider";

/**
 * Adds the book with its first PDF, then sends the phone version on its own: two big files
 * never have to fit in one upload. If only the second fails, the book stays and the message says so.
 */
async function addBook(state: ActionState, form: FormData): Promise<ActionState> {
  const phonePdf = form.get("phonePdf");
  form.delete("phonePdf");
  const created = await createBook(state, form);
  if (!created.id || !(phonePdf instanceof File) || phonePdf.size === 0) return created;

  const second = new FormData();
  second.set("id", String(created.id));
  second.set("version", "phone");
  second.set("pdf", phonePdf);
  try {
    const added = await replaceBookFile({}, second);
    return added.ok ? created : { ok: "phoneFileFailed" };
  } catch (error) {
    if (isNavigation(error)) throw error;
    return { ok: "phoneFileFailed" };
  }
}

export function AddBookForm({ children }: { children: React.ReactNode }) {
  const { t } = useUI();
  return (
    <ActionForm action={addBook} submit={t.newBook} cancel resetOnSuccess>
      {children}
    </ActionForm>
  );
}
