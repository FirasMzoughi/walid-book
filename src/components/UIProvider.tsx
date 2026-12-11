"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";
import type { Locale, Messages } from "@/lib/i18n";
import { Icon } from "./icons";

type UI = { t: Messages; locale: Locale; toast: (text: string) => void };

const UIContext = createContext<UI | null>(null);

export function UIProvider({ t, locale, children }: { t: Messages; locale: Locale; children: React.ReactNode }) {
  const [toasts, setToasts] = useState<{ id: number; text: string }[]>([]);

  const toast = useCallback((text: string) => {
    const id = performance.now();
    setToasts((list) => [...list.slice(-2), { id, text }]);
    setTimeout(() => setToasts((list) => list.filter((item) => item.id !== id)), 3000);
  }, []);

  const value = useMemo(() => ({ t, locale, toast }), [t, locale, toast]);

  return (
    <UIContext value={value}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {toasts.map((item) => (
          <div key={item.id} className="toast">
            <Icon.Check />
            {item.text}
          </div>
        ))}
      </div>
    </UIContext>
  );
}

export function useUI(): UI {
  const ui = useContext(UIContext);
  if (!ui) throw new Error("useUI() needs a <UIProvider> above it");
  return ui;
}
