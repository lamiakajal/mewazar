"use client";

import React from "react";
import { Languages } from "lucide-react";
import { ENABLED_LOCALES, LOCALES } from "@/i18n/config";
import { useLocale } from "@/i18n/useLocale";

/** English / Urdu switch. The choice is remembered in this browser. */
export default function LanguageSwitcher({ className = "", alwaysShowLabel = false }: { className?: string; alwaysShowLabel?: boolean }) {
  const { locale, setLocale, t } = useLocale();
  const other = ENABLED_LOCALES.find((l) => l !== locale) ?? locale;

  return (
    <button
      type="button"
      onClick={() => setLocale(other)}
      aria-label={`${t("lang.switch")}: ${LOCALES[other].label}`}
      lang={other}
      className={`flex h-10 min-w-10 cursor-pointer items-center justify-center gap-1.5 rounded-full px-2 text-sm sm:px-3 font-semibold text-stone-600 transition hover:bg-stone-100 hover:text-gold-700 ${className}`}
    >
      <Languages className="h-4 w-4" aria-hidden="true" />
      <span className={alwaysShowLabel ? "" : "hidden sm:inline"}>{LOCALES[other].nativeLabel}</span>
    </button>
  );
}
