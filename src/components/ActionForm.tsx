"use client";

import { startTransition, useActionState, useEffect, useRef } from "react";
import type { ActionState } from "@/lib/forms";
import { Icon } from "./icons";
import { useUI } from "./UIProvider";

type Action = (state: ActionState, form: FormData) => Promise<ActionState>;

/** Next's redirect() travels as a thrown error that must be let through. */
export const isNavigation = (error: unknown) =>
  typeof error === "object" && error !== null && String((error as { digest?: unknown }).digest).startsWith("NEXT_");

/**
 * A form bound to a server action. Errors appear above the buttons; success shows a toast
 * and closes the dialog the form sits in, if any.
 */
export function ActionForm({
  action,
  submit,
  children,
  variant = "primary",
  cancel = false,
  block = false,
  resetOnSuccess = false,
  compact = false,
  icon,
}: {
  action: Action;
  submit: string;
  children?: React.ReactNode;
  variant?: "primary" | "danger" | "secondary" | "ghost-danger";
  cancel?: boolean;
  block?: boolean;
  resetOnSuccess?: boolean;
  /** Just the button, inline, for row actions. */
  compact?: boolean;
  icon?: React.ReactNode;
}) {
  const { t, toast } = useUI();
  const form = useRef<HTMLFormElement>(null);
  // Read at submit time: the latest messages, even after the language changed.
  const latest = useRef({ t, toast, compact });
  latest.current = { t, toast, compact };

  // The message is shown here, not in an effect: a row that is approved or deleted leaves
  // the page with its form, and an effect would also fire again on every re-render.
  const [state, dispatch, pending] = useActionState(async (previous: ActionState, data: FormData) => {
    let result: ActionState;
    try {
      result = await action(previous, data);
    } catch (error) {
      if (isNavigation(error)) throw error;
      result = { error: "failed" };
    }
    const { t, toast, compact } = latest.current;
    if (result.ok) toast(t[result.ok]);
    else if (result.error && compact) toast(t[result.error]);
    return result;
  }, {});

  // Once per successful submit: close the dialog the form sits in, and empty it if asked.
  const reset = useRef(resetOnSuccess);
  reset.current = resetOnSuccess;
  useEffect(() => {
    if (!state.ok) return;
    if (reset.current) form.current?.reset();
    form.current?.closest("dialog")?.close();
  }, [state]);

  return (
    <form
      ref={form}
      className={compact ? "form-inline" : "form"}
      method="post" // keeps passwords out of the URL if the form is sent before scripts load
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        startTransition(() => dispatch(data));
      }}
    >
      {children}
      {state.error && !compact && (
        <p className="alert" role="alert">
          <Icon.Alert />
          {t[state.error]}
        </p>
      )}
      <div className={compact ? "form-inline-actions" : "form-actions"}>
        {cancel && (
          <button
            type="button"
            className="btn btn-secondary"
            onClick={(event) => event.currentTarget.closest("dialog")?.close()}
          >
            {t.cancel}
          </button>
        )}
        <button type="submit" className={`btn btn-${variant}${block ? " btn-block" : ""}`} disabled={pending}>
          {pending ? <span className="spinner" /> : icon}
          {submit}
        </button>
      </div>
    </form>
  );
}
