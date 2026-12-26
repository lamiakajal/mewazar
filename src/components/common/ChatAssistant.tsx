"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUp, ConciergeBell, RotateCcw, ShoppingBag, X } from "lucide-react";
import { useLocale } from "@/i18n/useLocale";
import { useCart } from "@/context/CartContext";
import ProductImage from "@/components/ui/ProductImage";
import { formatPrice } from "@/lib/format";
import type { MessageKey } from "@/i18n/messages";

interface Card {
  slug: string;
  name: string;
  image: string;
  category: string;
  priceFrom: number;
  priceTo: number;
  inStock: boolean;
  variant: { weight: string; price: number } | null;
  productId: string;
}

interface Msg {
  role: "user" | "model";
  text: string;
  cards?: Card[];
}

const CHIPS: MessageKey[] = ["chat.chip1", "chat.chip2", "chat.chip3", "chat.chip4", "chat.chip5"];

function ProductCard({ card, onNavigate }: { card: Card; onNavigate: () => void }) {
  const { t } = useLocale();
  const { addToCart } = useCart();
  const price =
    card.priceFrom === card.priceTo
      ? formatPrice(card.priceFrom)
      : `${t("chat.from")} ${formatPrice(card.priceFrom)}`;

  return (
    <div className="flex gap-3 rounded-2xl border border-stone-200 bg-surface p-3">
      <Link
        href={`/product/${card.slug}`}
        onClick={onNavigate}
        className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-stone-100"
        tabIndex={-1}
        aria-hidden="true"
      >
        <ProductImage src={card.image} alt="" sizes="80px" />
      </Link>
      <div className="min-w-0 flex-1">
        <p className="line-clamp-2 text-sm font-bold text-stone-900">{card.name}</p>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-stone-600">
          <span className="font-bold text-heading price">{price}</span>
          <span
            className={`rounded-full px-2 py-0.5 text-xs font-bold ${
              card.inStock ? "bg-leaf-100 text-leaf-700" : "bg-stone-200 text-stone-700"
            }`}
          >
            {card.inStock ? t("chat.inStock") : t("chat.outOfStock")}
          </span>
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          <Link
            href={`/product/${card.slug}`}
            onClick={onNavigate}
            className="inline-flex min-h-11 items-center rounded-full border border-stone-500 px-3.5 text-sm font-bold text-stone-900 hover:border-primary hover:bg-primary hover:text-white"
          >
            {t("chat.viewProduct")}
          </Link>
          {card.variant && (
            <button
              type="button"
              onClick={() =>
                card.variant &&
                addToCart({
                  productId: card.productId,
                  name: card.name,
                  image: card.image,
                  weight: card.variant.weight,
                  price: card.variant.price,
                  quantity: 1,
                })
              }
              className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full bg-gold-500 px-3.5 text-sm font-bold text-gold-ink hover:bg-gold-400"
            >
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              {t("chat.addToCart")}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * Mewazar Concierge. Answers come from /api/v1/assistant/chat (Gemini runs on the server only).
 * Product cards are built by the server from real catalog records. The conversation lives only in
 * this component's memory: nothing is saved in the browser or on the server.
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
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end", behavior: "smooth" });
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

  const reset = () => {
    abortRef.current?.abort();
    setMsgs([]);
    setInput("");
    setError("");
    setBusy(false);
    inputRef.current?.focus();
  };

  const send = useCallback(
    async (raw: string) => {
      const text = raw.trim();
      if (!text || busy) return;

      const next: Msg[] = [...msgs, { role: "user", text }];
      setMsgs(next);
      setInput("");
      setError("");
      setBusy(true);
      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const res = await fetch("/api/v1/assistant/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({ locale, messages: next.map(({ role, text }) => ({ role, text })) }),
        });
        if (res.status === 429) {
          setError(t("chat.tooMany"));
          return;
        }
        const data = (await res.json().catch(() => null)) as { reply?: string; source?: string; products?: Card[] } | null;
        if (!data?.reply) {
          setError(t("chat.error"));
          return;
        }
        // A message that was blocked for safety is dropped from the history so it is never re-sent
        const history = data.source === "notice" ? next.slice(0, -1) : next;
        setMsgs([...history, { role: "model", text: data.reply, cards: data.products }]);
      } catch (e) {
        if ((e as { name?: string })?.name !== "AbortError") setError(t("chat.error"));
      } finally {
        setBusy(false);
      }
    },
    [busy, locale, msgs, t],
  );

  const closeOnSmallScreens = () => {
    if (window.matchMedia("(max-width: 639px)").matches) setOpen(false);
  };

  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={t("chat.open")}
          data-float="primary"
          className="site-chrome fixed bottom-6 start-6 z-40 grid h-12 w-12 cursor-pointer place-items-center rounded-full bg-primary text-white shadow-lift transition hover:bg-primary-hover"
        >
          <ConciergeBell className="h-5 w-5" aria-hidden="true" />
        </button>
      )}

      {open && (
        <section
          role="dialog"
          aria-label={t("chat.title")}
          className="site-chrome fixed inset-x-3 bottom-3 z-50 flex max-h-[min(38rem,calc(100dvh-1.5rem))] flex-col overflow-hidden rounded-3xl border border-stone-200 bg-surface shadow-lift sm:inset-x-auto sm:start-6 sm:w-[24rem]"
        >
          <header className="flex items-center gap-3 bg-primary px-4 py-3 text-white">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white/15">
              <ConciergeBell className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="text-base font-bold leading-tight">{t("chat.title")}</h2>
              <p className="text-sm leading-snug text-white/85">{t("chat.subtitle")}</p>
            </div>
            <button
              type="button"
              onClick={reset}
              aria-label={t("chat.reset")}
              title={t("chat.reset")}
              className="grid h-11 w-11 shrink-0 cursor-pointer place-items-center rounded-full hover:bg-white/15"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label={t("chat.close")}
              className="grid h-11 w-11 shrink-0 cursor-pointer place-items-center rounded-full hover:bg-white/15"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </header>

          <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4 text-sm" aria-live="polite">
            <p className="max-w-[90%] rounded-2xl bg-stone-100 px-3 py-2 text-stone-800">{t("chat.welcome")}</p>

            {msgs.length === 0 && (
              <div className="flex flex-wrap gap-2" role="group" aria-label={t("chat.title")}>
                {CHIPS.map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => send(t(key))}
                    className="min-h-11 cursor-pointer rounded-full border border-stone-300 bg-surface px-3.5 py-2 text-start text-sm font-semibold text-stone-800 transition hover:border-primary hover:text-primary"
                  >
                    {t(key)}
                  </button>
                ))}
              </div>
            )}

            {msgs.map((m, i) => (
              <div key={i} className={m.role === "user" ? "flex justify-end" : "space-y-2"}>
                <p
                  className={`whitespace-pre-wrap rounded-2xl px-3 py-2 ${
                    m.role === "user" ? "max-w-[85%] bg-primary text-white" : "max-w-[90%] bg-stone-100 text-stone-800"
                  }`}
                >
                  {m.text}
                </p>
                {m.cards && m.cards.length > 0 && (
                  <div className="space-y-2">
                    {m.cards.map((c) => (
                      <ProductCard key={c.slug} card={c} onNavigate={closeOnSmallScreens} />
                    ))}
                  </div>
                )}
              </div>
            ))}

            {busy && (
              <div className="flex items-center gap-1.5 rounded-2xl bg-stone-100 px-3 py-3 w-fit" role="status" aria-label={t("chat.thinking")}>
                {[0, 150, 300].map((d) => (
                  <span key={d} className="h-2 w-2 animate-bounce rounded-full bg-stone-500" style={{ animationDelay: `${d}ms` }} />
                ))}
              </div>
            )}
            {error && (
              <p role="alert" className="text-red-600">
                {error}
              </p>
            )}
            <div ref={endRef} />
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              send(input);
            }}
            className="border-t border-stone-200 p-3"
          >
            <div className="relative">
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
                className="h-12 w-full rounded-full border border-stone-300 bg-surface ps-4 pe-14 text-base text-stone-900 placeholder:text-stone-500"
              />
              <button
                type="submit"
                disabled={busy || !input.trim()}
                aria-label={t("chat.send")}
                className="absolute end-0.5 top-0.5 grid h-11 w-11 cursor-pointer place-items-center rounded-full bg-primary text-white transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
              >
                <ArrowUp className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <p className="mt-2 text-center text-sm leading-snug text-stone-700">{t("chat.disclaimer")}</p>
            <p className="mt-1 text-center text-sm leading-snug text-stone-600">{t("chat.privacy")}</p>
          </form>
        </section>
      )}
    </>
  );
}
