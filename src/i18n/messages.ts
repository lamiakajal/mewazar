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
  "chat.open": "Ask our assistant",
  "chat.close": "Close assistant",
  "chat.title": "Mewazar Concierge",
  "chat.welcome": "Hello! I'm your Mewazar shopping concierge. Ask me about our products, prices, delivery or returns. I can't place orders or take payments.",
  "chat.placeholder": "Type your question",
  "chat.send": "Send",
  "chat.thinking": "Thinking…",
  "chat.privacy": "Messages are sent to Google's Gemini to write answers. Mewazar does not store them. Never share passwords, OTPs or card details.",
  "chat.error": "Something went wrong. Please try again.",
  "chat.tooMany": "Too many messages. Please wait a moment and try again.",
  "chat.matches": "Matches from our catalog",
  "chat.subtitle": "Find products & get instant answers",
  "chat.reset": "Start a new chat",
  "chat.chip1": "Best raw honey for immunity?",
  "chat.chip2": "Show me gift boxes under Rs. 3,000",
  "chat.chip3": "What are the prices for Kashmiri Almonds?",
  "chat.chip4": "Do you offer Cash on Delivery?",
  "chat.chip5": "How long does delivery take?",
  "chat.disclaimer": "AI can make mistakes. Please verify product details before buying.",
  "chat.viewProduct": "View Product",
  "chat.addToCart": "Add to Cart",
  "chat.outOfStock": "Out of stock",
  "chat.inStock": "In stock",
  "chat.from": "From",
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
  "chat.open": "ہمارے اسسٹنٹ سے پوچھیں",
  "chat.close": "اسسٹنٹ بند کریں",
  "chat.title": "میوازار کنسیئرج",
  "chat.welcome": "السلام علیکم! میں میوازار کا شاپنگ کنسیئرج ہوں۔ ہماری مصنوعات، قیمتوں، ڈیلیوری یا واپسی کے بارے میں پوچھیں۔ میں آرڈر نہیں دے سکتا اور ادائیگی نہیں لے سکتا۔",
  "chat.placeholder": "اپنا سوال لکھیں",
  "chat.send": "بھیجیں",
  "chat.thinking": "سوچ رہا ہوں…",
  "chat.privacy": "جواب لکھنے کے لیے پیغامات گوگل کے جیمنائی کو بھیجے جاتے ہیں۔ میوازار انہیں محفوظ نہیں کرتا۔ پاس ورڈ، او ٹی پی یا کارڈ کی تفصیلات کبھی شیئر نہ کریں۔",
  "chat.error": "کچھ غلط ہو گیا۔ براہ کرم دوبارہ کوشش کریں۔",
  "chat.tooMany": "بہت زیادہ پیغامات۔ براہ کرم کچھ دیر انتظار کریں اور دوبارہ کوشش کریں۔",
  "chat.matches": "ہمارے کیٹلاگ سے ملتی جلتی چیزیں",
  "chat.subtitle": "مصنوعات تلاش کریں اور فوری جواب پائیں",
  "chat.reset": "نئی گفتگو شروع کریں",
  "chat.chip1": "قوتِ مدافعت کے لیے بہترین خام شہد کون سا ہے؟",
  "chat.chip2": "3,000 روپے سے کم کے گفٹ باکس دکھائیں",
  "chat.chip3": "کشمیری بادام کی قیمتیں کیا ہیں؟",
  "chat.chip4": "کیا آپ کیش آن ڈیلیوری دیتے ہیں؟",
  "chat.chip5": "ڈیلیوری میں کتنا وقت لگتا ہے؟",
  "chat.disclaimer": "اے آئی سے غلطی ہو سکتی ہے۔ خریدنے سے پہلے مصنوعات کی تفصیل ضرور جانچ لیں۔",
  "chat.viewProduct": "پروڈکٹ دیکھیں",
  "chat.addToCart": "ٹوکری میں ڈالیں",
  "chat.outOfStock": "اسٹاک ختم",
  "chat.inStock": "دستیاب",
  "chat.from": "ابتدائی قیمت",
};

export const MESSAGES: Record<Locale, Record<MessageKey, string>> = { en, ur };
