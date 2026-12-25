"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { CheckCircle2, Info, TriangleAlert, X } from "lucide-react";
import Tr from "@/components/ui/Tr";

export type ToastType = "success" | "info" | "error";

export interface ToastInput {
  type?: ToastType;
  title: string;
  message?: string;
  /** Optional button inside the toast, e.g. "View cart". */
  action?: { label: string; onClick: () => void };
}

interface ToastItem extends ToastInput {
  id: number;
  type: ToastType;
}

interface ToastContextType {
  show: (toast: ToastInput) => void;
  success: (title: string, message?: string, action?: ToastInput["action"]) => void;
  info: (title: string, message?: string) => void;
  error: (title: string, message?: string) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

const QUEUE_KEY = "mewazar-toast";
const MAX_VISIBLE = 4;
const DURATION: Record<ToastType, number> = { success: 3500, info: 3500, error: 5500 };

/** Remember a toast across a full page load (for example right before signing out). */
export function queueToast(toast: Omit<ToastInput, "action">): void {
  try {
    sessionStorage.setItem(QUEUE_KEY, JSON.stringify(toast));
  } catch {
    // Storage can be unavailable (private mode); the toast is simply skipped.
  }
}

const STYLES: Record<ToastType, { icon: typeof Info; ring: string; iconBox: string; bar: string; title: string }> = {
  success: { icon: CheckCircle2, ring: "border-leaf-300", iconBox: "bg-leaf-100 text-leaf-600", bar: "bg-leaf-500", title: "text-leaf-700" },
  info: { icon: Info, ring: "border-gold-300", iconBox: "bg-gold-100 text-gold-700", bar: "bg-gold-500", title: "text-gold-800" },
  error: { icon: TriangleAlert, ring: "border-rose-300", iconBox: "bg-rose-100 text-rose-600", bar: "bg-rose-500", title: "text-rose-700" },
};

function ToastCard({ toast, onClose }: { toast: ToastItem; onClose: () => void }) {
  const s = STYLES[toast.type];
  const Icon = s.icon;

  return (
    <div
      role={toast.type === "error" ? "alert" : "status"}
      className={`toast-in pointer-events-auto relative overflow-hidden rounded-2xl border bg-surface shadow-lift ${s.ring}`}
    >
      <div className="flex items-start gap-3 p-4 pe-10">
        <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full ${s.iconBox}`}>
          <Icon className="h-5 w-5" />
        </span>
        <div className="min-w-0">
          <p className={`text-sm font-extrabold ${s.title}`}><Tr>{toast.title}</Tr></p>
          {toast.message && <p className="mt-0.5 break-words text-xs font-medium text-stone-600"><Tr>{toast.message}</Tr></p>}
          {toast.action && (
            <button
              type="button"
              onClick={() => {
                toast.action?.onClick();
                onClose();
              }}
              className="mt-1.5 text-xs font-bold text-heading underline underline-offset-2 hover:no-underline cursor-pointer"
            >
              {toast.action.label}
            </button>
          )}
        </div>
      </div>
      <button type="button" onClick={onClose} aria-label="Dismiss" className="absolute end-2 top-2 rounded-md p-1 text-stone-400 transition hover:text-stone-700 cursor-pointer">
        <X className="h-4 w-4" />
      </button>
      <span className={`toast-bar absolute inset-x-0 bottom-0 h-1 origin-left ${s.bar}`} style={{ animationDuration: `${DURATION[toast.type]}ms` }} aria-hidden="true" />
    </div>
  );
}

/** App-wide notifications in the shop's own style. Use `useToast()` anywhere inside the app. */
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const nextId = useRef(1);
  const timers = useRef<Map<number, ReturnType<typeof setTimeout>>>(new Map());

  const dismiss = useCallback((id: number) => {
    const timer = timers.current.get(id);
    if (timer) clearTimeout(timer);
    timers.current.delete(id);
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const show = useCallback(
    (input: ToastInput) => {
      const id = nextId.current++;
      const type = input.type ?? "success";
      setToasts((prev) => [...prev.slice(-(MAX_VISIBLE - 1)), { ...input, id, type }]);
      timers.current.set(id, setTimeout(() => dismiss(id), DURATION[type]));
    },
    [dismiss],
  );

  // Show a toast that was queued before a page reload (sign out, for example)
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        const raw = sessionStorage.getItem(QUEUE_KEY);
        if (!raw) return;
        sessionStorage.removeItem(QUEUE_KEY);
        const queued = JSON.parse(raw) as ToastInput;
        if (queued?.title) show(queued);
      } catch {
        // ignore a broken value
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [show]);

  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach((t) => clearTimeout(t));
  }, []);

  const value = useMemo<ToastContextType>(
    () => ({
      show,
      success: (title, message, action) => show({ type: "success", title, message, action }),
      info: (title, message) => show({ type: "info", title, message }),
      error: (title, message) => show({ type: "error", title, message }),
    }),
    [show],
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed inset-x-4 bottom-28 z-[9500] flex flex-col gap-3 sm:inset-x-auto sm:bottom-44 sm:end-6 sm:w-96" aria-live="polite">
        {toasts.map((t) => (
          <ToastCard key={t.id} toast={t} onClose={() => dismiss(t.id)} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextType {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used within a ToastProvider");
  return ctx;
}
