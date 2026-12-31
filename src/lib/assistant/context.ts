import type { Product } from "@/types";
import type { StoreSettings } from "@/lib/settings-types";

const MAX_PAGE_CHARS = 1500;

const stripMarkup = (text: string) =>
  text.replace(/<[^>]*>/g, " ").replace(/[#*_`>]+/g, " ").replace(/\s+/g, " ").trim();

/** One line per product: only facts that exist in the catalog (name, category, real prices and stock). */
function describeProduct(p: Product): string {
  const variants = p.variants
    .map((v) => {
      const sale = v.comparePrice && v.comparePrice > v.price ? ` (was Rs. ${v.comparePrice})` : "";
      return `${v.weight}: Rs. ${v.price}${sale}, ${v.stock > 0 ? "in stock" : "out of stock"}`;
    })
    .join("; ");
  return `- ${p.name} [${p.category}] /product/${p.slug} | ${variants} | ${stripMarkup(p.description).slice(0, 280)}`;
}

/** Everything the assistant may rely on. Built fresh from the live catalog and settings. */
export function buildGrounding(settings: StoreSettings, products: Product[]): string {
  const s = settings.shipping;
  const lines = [
    `STORE: ${settings.brand.name}`,
    `SHIPPING: delivery fee Rs. ${s.fee}; free delivery from Rs. ${s.freeThreshold}; estimated delivery: ${s.deliveryDays}; returns window: ${s.returnDays} days.`,
    `PAYMENT METHODS AVAILABLE: ${
      settings.payments.filter((p) => p.isActive).map((p) => `${p.name}${p.discountPercent ? ` (${p.discountPercent}% discount)` : ""}`).join(", ") || "none listed"
    }`,
    `ORDERS: ${settings.orders.acceptingOrders ? "currently accepting orders" : `currently NOT accepting orders. ${settings.orders.closedMessage}`}`,
    "",
    "CATALOG:",
    ...products.map(describeProduct),
  ];

  if (settings.faq.length) {
    lines.push("", "FAQ:", ...settings.faq.map((f) => `Q: ${f.q}\nA: ${f.a}`));
  }
  for (const key of ["delivery", "returns"] as const) {
    const text = stripMarkup(settings.pages[key] ?? "");
    if (text) lines.push("", `${key.toUpperCase()} POLICY (owner-written):`, text.slice(0, MAX_PAGE_CHARS));
  }
  return lines.join("\n");
}

export function buildSystemPrompt(grounding: string, locale: "en" | "ur"): string {
  const language =
    locale === "ur"
      ? "Reply in Urdu (Arabic script). Keep prices, product codes and product names readable as written."
      : "Reply in English.";
  return [
    "You are the shopping assistant of an online store selling honey, nuts and dry fruits in Pakistan.",
    "Use ONLY the store data below. Never guess or invent prices, stock, delivery dates, purity, ingredients, health benefits, certifications or policies.",
    "If the data does not contain the answer, say you do not have that information and suggest the Contact page.",
    "You can help people discover and compare products and explain shipping and return rules from the data.",
    "You cannot place or change orders, take payments, give refunds or touch accounts. Never ask for passwords, OTPs, card or bank details; if a customer shares them, tell them not to.",
    "Do not give medical advice or health claims; if asked about health benefits, say you can't advise on that and suggest products only by what the store data says.",
    "Keep answers short and friendly.",
    'OUTPUT FORMAT: reply with ONLY a JSON object: {"reply": "<your answer text>", "productSlugs": ["<slug>", ...]}.',
    "productSlugs: up to 4 slugs copied exactly from the CATALOG (the part after /product/) for products you mention or recommend, including close alternatives when the exact item is not available. Use [] when no product is relevant. Never invent a slug.",
    language,
    "",
    "--- STORE DATA ---",
    grounding,
  ].join("\n");
}

const SENSITIVE =
  /\b(?:\d[ -]?){13,19}\b|\b(otp|one[- ]time (?:pin|password)|password|cvv|cvc|pin code)\b/i;

/** True when a message looks like it contains card numbers, OTPs or passwords. It is never sent to Gemini. */
export const looksSensitive = (text: string) => SENSITIVE.test(text);

/**
 * Honest fallback when Gemini is unavailable: plain catalog keyword matches and FAQ entries.
 * No generated text is presented as an AI answer.
 */
// Urdu stems mapped to the English words used in product names and categories (only for the no-AI fallback)
const URDU_KEYWORDS: [string, string][] = [
  ["شہد", "honey"], ["بادام", "almond"], ["کھجور", "date"], ["زعفران", "saffron"], ["گھی", "ghee"], ["چائے", "tea"],
  ["اخروٹ", "walnut"], ["کاجو", "cashew"], ["انجیر", "fig"], ["پستہ", "pistachio"], ["گفٹ", "gift"], ["مصالح", "spice"],
  ["بیج", "seed"], ["تیل", "oil"], ["کومبو", "combo"], ["خشک", "dry"], ["میوہ", "nut"], ["میوے", "nut"],
];

export function catalogFallback(query: string, products: Product[], faq: StoreSettings["faq"]) {
  const raw = query.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 2);
  const words = new Set<string>();
  for (const w of raw) {
    words.add(w);
    for (const [ur, en] of URDU_KEYWORDS) if (w.includes(ur)) words.add(en);
  }
  if (!words.size) return { products: [], faq: [] as StoreSettings["faq"] };
  const list = Array.from(words);
  const score = (hay: string) => list.filter((w) => hay.toLowerCase().includes(w)).length;
  return {
    products: products
      .map((p) => ({ p, s: score(`${p.name} ${p.nameUr ?? ""} ${p.category}`) }))
      .filter((x) => x.s > 0)
      .sort((a, b) => b.s - a.s)
      .slice(0, 3)
      .map((x) => ({ name: x.p.name, slug: x.p.slug })),
    faq: faq.filter((f) => score(`${f.q} ${f.a}`) >= 2).slice(0, 2),
  };
}

export interface AssistantCard {
  slug: string;
  name: string;
  image: string;
  category: string;
  priceFrom: number;
  priceTo: number;
  inStock: boolean;
  /** The pack the "Add to Cart" button adds: first pack that is in stock. */
  variant: { weight: string; price: number } | null;
  productId: string;
}

/** Cards are built from real catalog records only; unknown slugs are dropped. */
export function buildCards(slugs: string[], products: Product[], locale: "en" | "ur"): AssistantCard[] {
  const bySlug = new Map(products.map((p) => [p.slug, p]));
  const seen = new Set<string>();
  const cards: AssistantCard[] = [];
  for (const slug of slugs) {
    const p = bySlug.get(String(slug).trim());
    if (!p || seen.has(p.slug) || p.variants.length === 0) continue;
    seen.add(p.slug);
    const prices = p.variants.map((v) => v.price);
    const open = p.variants.find((v) => v.stock > 0) ?? null;
    cards.push({
      slug: p.slug,
      name: locale === "ur" && p.nameUr ? p.nameUr : p.name,
      image: p.images[0] ?? "",
      category: p.category,
      priceFrom: Math.min(...prices),
      priceTo: Math.max(...prices),
      inStock: !!open,
      variant: open ? { weight: open.weight, price: open.price } : null,
      productId: p.id,
    });
    if (cards.length === 4) break;
  }
  return cards;
}

/** Reads Gemini's JSON answer. If it is not valid JSON, the raw text is the reply and /product/<slug> mentions become cards. */
export function parseAssistantOutput(raw: string): { reply: string; slugs: string[] } {
  const cleaned = raw.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  try {
    const data = JSON.parse(cleaned) as { reply?: unknown; productSlugs?: unknown };
    if (typeof data.reply === "string" && data.reply.trim()) {
      const slugs = Array.isArray(data.productSlugs) ? data.productSlugs.filter((s): s is string => typeof s === "string") : [];
      return { reply: data.reply.trim(), slugs };
    }
  } catch {
    // fall through to plain text
  }
  const slugs = Array.from(raw.matchAll(/\/product\/([a-z0-9-]+)/gi)).map((m) => m[1]);
  return { reply: raw.trim(), slugs };
}
