/**
 * Locale configuration. English is the default.
 * To add another language later (Punjabi Shahmukhi, Sindhi, Pashto, Saraiki...), add it here,
 * add a dictionary in messages.ts, and set its direction. Do not enable a locale in
 * ENABLED_LOCALES until its translations have been reviewed by a native speaker.
 */
export const LOCALES = {
  en: { label: "English", nativeLabel: "English", dir: "ltr" },
  ur: { label: "Urdu", nativeLabel: "اردو", dir: "rtl" },
} as const;

export type Locale = keyof typeof LOCALES;

export const DEFAULT_LOCALE: Locale = "en";
export const ENABLED_LOCALES: Locale[] = ["en", "ur"];
export const LOCALE_STORAGE_KEY = "mewazar-locale";

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && value in LOCALES;
}
