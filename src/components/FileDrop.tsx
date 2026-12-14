"use client";

import { useEffect, useRef, useState } from "react";
import { MAX_PDF_BYTES } from "@/lib/forms";
import { formatSize } from "@/lib/format";
import { Icon } from "./icons";
import { useUI } from "./UIProvider";

export function FileDrop({
  name = "pdf",
  label,
  required = true,
}: {
  name?: string;
  /** Which PDF this is, when a form or dialog has several. */
  label?: string;
  required?: boolean;
}) {
  const { t } = useUI();
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [over, setOver] = useState(false);

  // Forget the chosen file when the form is reset after a successful upload.
  useEffect(() => {
    const form = input.current?.form;
    const clear = () => setFile(null);
    form?.addEventListener("reset", clear);
    return () => form?.removeEventListener("reset", clear);
  }, []);

  return (
    <div className={["drop", over && "over", file && "has-file"].filter(Boolean).join(" ")}>
      <input
        ref={input}
        type="file"
        name={name}
        accept="application/pdf,.pdf"
        required={required}
        aria-label={label ? `${t.pdfFile} · ${label}` : t.pdfFile}
        onChange={(event) => {
          const chosen = event.currentTarget.files?.[0] ?? null;
          event.currentTarget.setCustomValidity(chosen && chosen.size > MAX_PDF_BYTES ? t.tooBig : "");
          setFile(chosen);
        }}
        onDragEnter={() => setOver(true)}
        onDragLeave={() => setOver(false)}
        onDrop={() => setOver(false)}
      />
      <span className="drop-icon">{file ? <Icon.File /> : <Icon.Upload />}</span>
      {file ? (
        <>
          <strong dir="auto">{file.name}</strong>
          <span>{formatSize(file.size)}</span>
        </>
      ) : (
        <>
          <strong>{t.dropHint}</strong>
          <span>{t.dropLimit}</span>
        </>
      )}
    </div>
  );
}
