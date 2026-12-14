"use client";

import { useEffect, useRef, useState } from "react";
import { PREVIEW_PAGES } from "@/lib/preview";
import { Icon } from "./icons";
import { Field } from "./ui";
import { useUI } from "./UIProvider";

/** Free for every reader, or paid: only a paid book asks for its price. */
export function PriceFields({ free: startsFree = false, price }: { free?: boolean; price?: number }) {
  const { t } = useUI();
  const [free, setFree] = useState(startsFree);
  const group = useRef<HTMLFieldSetElement>(null);

  // The add form is emptied after each book: back to the first choice with it.
  useEffect(() => {
    const form = group.current?.form;
    const reset = () => setFree(startsFree);
    form?.addEventListener("reset", reset);
    return () => form?.removeEventListener("reset", reset);
  }, [startsFree]);

  const option = (value: "paid" | "free", label: string, icon: React.ReactNode) => (
    <label className="access-option">
      <input
        type="radio"
        name="access"
        value={value}
        checked={free === (value === "free")}
        onChange={() => setFree(value === "free")}
      />
      {icon}
      {label}
    </label>
  );

  return (
    <>
      <fieldset ref={group} className="field access">
        <legend className="field-label">{t.freeOrPaid}</legend>
        <div className="access-options">
          {option("paid", t.paid, <Icon.Coins />)}
          {option("free", t.free, <Icon.Sparkle />)}
        </div>
        <span className="hint">{free ? t.freeHint : t.paidHint.replace("{n}", String(PREVIEW_PAGES))}</span>
      </fieldset>
      {/* Kept while the book is free, so going back to "paid" finds the old price again. */}
      <div hidden={free}>
        <Field label={`${t.price} · ${t.lifetime}`} hint={t.priceHint}>
          <input
            className="input num"
            name="price"
            type="number"
            min={0.001}
            step="0.001"
            inputMode="decimal"
            dir="ltr"
            required={!free}
            disabled={free}
            defaultValue={price || ""}
          />
        </Field>
      </div>
    </>
  );
}
