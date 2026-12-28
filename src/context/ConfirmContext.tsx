"use client";

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import Tr from "@/components/ui/Tr";

export interface ConfirmOptions {
  title: string;
  message?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  /** Red confirm button, for deletes. */
  danger?: boolean;
}

type ConfirmFn = (options: ConfirmOptions) => Promise<boolean>;

const ConfirmContext = createContext<ConfirmFn | null>(null);

/** Themed replacement for window.confirm(): `if (!(await confirm({ title: "Delete?" }))) return;` */
export function useConfirm(): ConfirmFn {
  const ctx = useContext(ConfirmContext);
  if (!ctx) throw new Error("useConfirm must be used inside <ConfirmProvider>");
  return ctx;
}

export function ConfirmProvider({ children }: { children: React.ReactNode }) {
  const [options, setOptions] = useState<ConfirmOptions | null>(null);
  const resolver = useRef<((v: boolean) => void) | null>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);

  const confirm = useCallback<ConfirmFn>((opts) => {
    returnFocus.current = document.activeElement as HTMLElement | null;
    setOptions(opts);
    return new Promise<boolean>((resolve) => {
      resolver.current = resolve;
    });
  }, []);

  const close = useCallback((result: boolean) => {
    resolver.current?.(result);
    resolver.current = null;
    setOptions(null);
    returnFocus.current?.focus?.();
  }, []);

  useEffect(() => {
    if (!options) return;
    cancelRef.current?.focus(); // the safe choice has focus first
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close(false);
      if (e.key === "Tab") {
        // keep keyboard focus inside the dialog
        const buttons = document.querySelectorAll<HTMLElement>("[data-confirm-dialog] button");
        const first = buttons[0];
        const last = buttons[buttons.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [options, close]);

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      {options && (
        <div className="fixed inset-0 z-[70] grid place-items-center bg-black/50 p-4" onClick={() => close(false)}>
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="confirm-title"
            aria-describedby={options.message ? "confirm-message" : undefined}
            data-confirm-dialog
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-3xl border border-stone-200 bg-surface p-6 shadow-lift"
          >
            <h2 id="confirm-title" className="font-display text-lg font-bold text-stone-900">
              <Tr>{options.title}</Tr>
            </h2>
            {options.message && (
              <p id="confirm-message" className="mt-2 text-sm leading-relaxed text-stone-600">
                <Tr>{options.message}</Tr>
              </p>
            )}
            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                ref={cancelRef}
                type="button"
                onClick={() => close(false)}
                className="min-h-11 cursor-pointer rounded-full border border-stone-300 px-5 text-sm font-bold text-stone-800 hover:bg-stone-100"
              >
                <Tr>{options.cancelLabel ?? "Cancel"}</Tr>
              </button>
              <button
                type="button"
                onClick={() => close(true)}
                className={`min-h-11 cursor-pointer rounded-full px-5 text-sm font-bold text-white ${
                  options.danger ? "bg-rose-700 hover:bg-rose-800" : "bg-primary hover:bg-primary-hover"
                }`}
              >
                <Tr>{options.confirmLabel ?? "Confirm"}</Tr>
              </button>
            </div>
          </div>
        </div>
      )}
    </ConfirmContext.Provider>
  );
}
