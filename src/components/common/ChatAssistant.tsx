"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { MessageCircle, Send, X } from "lucide-react";
import { useLocale } from "@/i18n/useLocale";

interface Msg {
  role: "user" | "model";
  text: string;
  matches?: { name: string; slug: string }[];
}

/**
 * Shopping assistant. Answers come from /api/v1/assistant/chat (Gemini runs on the server only).
 * The conversation is kept in this component's memory: nothing is saved in the browser or on the server.
 */
export default function ChatAssistant() {
  const { locale, t } = useLocale();
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [msgs, busy, open]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = input.trim();
    if (!text || busy) return;

    const next: Msg[] = [...msgs, { role: "user", text }];
    setMsgs(next);
    setInput("");
    setError("");
    setBusy(true);

    try {
      const res = await fetch("/api/v1/assistant/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          locale,
          messages: next.map(({ role, text }) => ({ role, text })),
        }),
      });
      if (res.status === 429) {
        setError(t("chat.tooMany"));
        return;
      }
      const data = (await res.json().catch(() => null)) as {
        reply?: string;
        source?: string;
        products?: { name: string; slug: string }[];
      } | null;
      if (!data?.reply) {
        setError(t("chat.error"));
        return;
      }
      // A message that was blocked for safety is dropped from the history so it is never re-sent
      const history = data.source === "notice" ? next.slice(0, -1) : next;
      setMsgs([...history, { role: "model", text: data.reply, matches: data.products }]);
    } catch {
      setError(t("chat.error"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={t("chat.open")}
          data-float="primary" className="site-chrome fixed bottom-6 start-6 z-40 flex h-12 cursor-pointer items-center gap-2 rounded-full bg-primary px-4 text-sm font-bold text-white shadow-lift transition hover:bg-primary-hover"
        >
          <MessageCircle className="h-5 w-5" aria-hidden="true" />
          <span className="hidden sm:inline">{t("chat.open")}</span>
        </button>
      )}

      {open && (
        <section
          role="dialog"
          aria-label={t("chat.title")}
          className="site-chrome fixed inset-x-3 bottom-3 z-50 flex max-h-[min(34rem,calc(100dvh-1.5rem))] flex-col overflow-hidden rounded-3xl border border-stone-200 bg-surface shadow-lift sm:inset-x-auto sm:start-6 sm:w-96"
        >
          <header className="flex items-center justify-between bg-primary px-4 py-3 text-white">
            <h2 className="text-base font-bold">{t("chat.title")}</h2>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label={t("chat.close")}
              className="grid h-11 w-11 cursor-pointer place-items-center rounded-full hover:bg-white/15"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </header>

          <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4 text-sm" aria-live="polite">
            <p className="rounded-2xl bg-stone-100 px-3 py-2 text-stone-800">{t("chat.welcome")}</p>
            {msgs.map((m, i) => (
              <div key={i} className={m.role === "user" ? "flex justify-end" : "flex justify-start"}>
                <div
                  className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-3 py-2 ${
                    m.role === "user" ? "bg-primary text-white" : "bg-stone-100 text-stone-800"
                  }`}
                >
                  {m.text}
                  {m.matches && m.matches.length > 0 && (
                    <div className="mt-2 space-y-1 border-t border-stone-300 pt-2">
                      <p className="text-sm font-bold">{t("chat.matches")}</p>
                      {m.matches.map((p) => (
                        <Link key={p.slug} href={`/product/${p.slug}`} className="block font-semibold text-gold-800 underline">
                          {p.name}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {busy && <p className="text-stone-600">{t("chat.thinking")}</p>}
            {error && (
              <p role="alert" className="text-red-600">
                {error}
              </p>
            )}
            <div ref={endRef} />
          </div>

          <form onSubmit={send} className="border-t border-stone-200 p-3">
            <div className="flex gap-2">
              <label htmlFor="assistant-input" className="sr-only">
                {t("chat.placeholder")}
              </label>
              <input
                id="assistant-input"
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                maxLength={600}
                placeholder={t("chat.placeholder")}
                className="h-11 min-w-0 flex-1 rounded-full border border-stone-300 bg-surface px-4 text-base text-stone-900 placeholder:text-stone-400"
              />
              <button
                type="submit"
                disabled={busy || !input.trim()}
                aria-label={t("chat.send")}
                className="grid h-11 w-11 shrink-0 cursor-pointer place-items-center rounded-full bg-primary text-white disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Send className="rtl-flip h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-stone-600">{t("chat.privacy")}</p>
          </form>
        </section>
      )}
    </>
  );
}
