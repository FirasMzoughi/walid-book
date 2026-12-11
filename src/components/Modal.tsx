"use client";

import { useRef } from "react";
import { Icon } from "./icons";
import { useUI } from "./UIProvider";

const TRIGGER_CLASS = {
  primary: "btn btn-primary",
  secondary: "btn btn-secondary",
  icon: "icon-btn",
  "icon-danger": "icon-btn danger",
} as const;

/** A button that opens a native <dialog>. Icon-only triggers use the label as their tooltip. */
export function Modal({
  title,
  description,
  label,
  icon,
  variant = "secondary",
  children,
}: {
  title: string;
  description?: string;
  label: string;
  icon?: React.ReactNode;
  variant?: keyof typeof TRIGGER_CLASS;
  children: React.ReactNode;
}) {
  const { t } = useUI();
  const dialog = useRef<HTMLDialogElement>(null);
  const iconOnly = variant.startsWith("icon");

  return (
    <>
      <button
        type="button"
        className={TRIGGER_CLASS[variant]}
        onClick={() => dialog.current?.showModal()}
        aria-label={iconOnly ? label : undefined}
        title={iconOnly ? label : undefined}
      >
        {icon}
        {!iconOnly && label}
      </button>
      <dialog
        ref={dialog}
        className="modal"
        // A click on the backdrop lands on the <dialog> element itself.
        onClick={(event) => event.target === event.currentTarget && event.currentTarget.close()}
      >
        <div className="modal-head">
          <div>
            <h2>{title}</h2>
            {description && <p>{description}</p>}
          </div>
          <button type="button" className="icon-btn" aria-label={t.close} onClick={() => dialog.current?.close()}>
            <Icon.X />
          </button>
        </div>
        <div className="modal-body">{children}</div>
      </dialog>
    </>
  );
}
