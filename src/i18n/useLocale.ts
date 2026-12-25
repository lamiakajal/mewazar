"use client";

import { useCallback, useSyncExternalStore } from "react";
import { DEFAULT_LOCALE, LOCALES, LOCALE_STORAGE_KEY, isLocale, type Locale } from "./config";
import { MESSAGES, type MessageKey } from "./messages";
import { UI_UR } from "./ui-ur";

// The active locale lives on <html lang> (set before first paint by the inline script in
// layout.tsx), the same pattern as the theme. Pages stay statically cached because the
// server never needs to know the visitor's language.
function subscribe(callback: () => void) {
  const observer = new MutationObserver(callback);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  return () => observer.disconnect();
}

function getSnapshot(): Locale {
  const lang = document.documentElement.lang;
  return isLocale(lang) ? lang : DEFAULT_LOCALE;
}

const getServerSnapshot = (): Locale => DEFAULT_LOCALE;

export function applyLocale(locale: Locale) {
  const html = document.documentElement;
  html.lang = locale;
  html.dir = LOCALES[locale].dir;
  try {
    localStorage.setItem(LOCALE_STORAGE_KEY, locale);
  } catch {
    // Storage can be unavailable (private mode); the language still switches for this visit.
  }
}

export function useLocale() {
  const locale = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const t = useCallback((key: MessageKey) => MESSAGES[locale][key] ?? MESSAGES[DEFAULT_LOCALE][key], [locale]);
  // Fixed interface text keyed by its English wording; anything without a translation stays English
  const tr = useCallback((text: string) => (locale === "ur" ? UI_UR[text] ?? text : text), [locale]);
  return { locale, dir: LOCALES[locale].dir, t, tr, setLocale: applyLocale };
}
