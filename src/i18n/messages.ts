import type { Locale } from "./config";

/**
 * UI strings. Only generic interface wording lives here.
 * Business facts (prices, policies, delivery times, product claims) are never translated
 * from this file: they must come from real data, or be supplied by the owner.
 * Urdu strings need review by a native speaker before launch.
 */
const en = {
  "nav.home": "Home",
  "nav.shop": "Shop",
  "nav.giftBoxes": "Gift Boxes",
  "nav.combos": "Combos",
  "nav.sale": "Sale",
  "nav.about": "About",
  "nav.contact": "Contact",
  "nav.hot": "Hot",
  "lang.switch": "Change language",
  "lang.current": "Language",
} as const;

export type MessageKey = keyof typeof en;

const ur: Record<MessageKey, string> = {
  "nav.home": "ہوم",
  "nav.shop": "دکان",
  "nav.giftBoxes": "گفٹ باکس",
  "nav.combos": "کومبو",
  "nav.sale": "سیل",
  "nav.about": "ہمارے بارے میں",
  "nav.contact": "رابطہ",
  "nav.hot": "نیا",
  "lang.switch": "زبان تبدیل کریں",
  "lang.current": "زبان",
};

export const MESSAGES: Record<Locale, Record<MessageKey, string>> = { en, ur };
