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
    "Do not give medical advice. Keep answers short and friendly. Mention product pages as /product/<slug>.",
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
export function catalogFallback(query: string, products: Product[], faq: StoreSettings["faq"]) {
  const words = query.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 2);
  if (!words.length) return { products: [], faq: [] as StoreSettings["faq"] };
  const score = (hay: string) => words.filter((w) => hay.toLowerCase().includes(w)).length;
  return {
    products: products
      .map((p) => ({ p, s: score(`${p.name} ${p.category}`) }))
      .filter((x) => x.s > 0)
      .sort((a, b) => b.s - a.s)
      .slice(0, 3)
      .map((x) => ({ name: x.p.name, slug: x.p.slug })),
    faq: faq.filter((f) => score(`${f.q} ${f.a}`) >= 2).slice(0, 2),
  };
}
