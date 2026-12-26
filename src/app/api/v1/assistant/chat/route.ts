import { NextResponse } from "next/server";
import { getAllProducts } from "@/lib/catalog";
import { getSettings } from "@/lib/settings";
import { clientIp, rateLimit, tooManyRequests } from "@/lib/rate-limit";
import { askGemini, type ChatTurn } from "@/lib/assistant/gemini";
import { buildCards, buildGrounding, buildSystemPrompt, catalogFallback, looksSensitive, parseAssistantOutput } from "@/lib/assistant/context";

// Versioned JSON endpoint so the website and a future mobile app can share it.
// Nothing is stored: the conversation lives in the browser and is re-sent with each request.
const MAX_TURNS = 8;
const MAX_CHARS = 600;

const NOTICE = {
  en: {
    sensitive: "For your safety, please don't share passwords, OTPs or card/bank details here. I can't take payments or change orders. Please rephrase your question without them.",
    busy: "The assistant is busy or unavailable right now, so here are matches from our catalog instead. Please try again shortly or use the Contact page.",
    off: "The assistant is not available right now. Please browse the shop or use the Contact page.",
  },
  ur: {
    sensitive: "آپ کی حفاظت کے لیے یہاں پاس ورڈ، او ٹی پی یا کارڈ/بینک کی تفصیلات شیئر نہ کریں۔ میں ادائیگی یا آرڈر میں تبدیلی نہیں کر سکتا۔ براہ کرم ان کے بغیر سوال دوبارہ لکھیں۔",
    busy: "اسسٹنٹ اس وقت مصروف یا دستیاب نہیں، اس لیے ہمارے کیٹلاگ سے ملتی جلتی چیزیں دکھائی جا رہی ہیں۔ براہ کرم کچھ دیر بعد دوبارہ کوشش کریں یا رابطہ صفحہ استعمال کریں۔",
    off: "اسسٹنٹ اس وقت دستیاب نہیں۔ براہ کرم دکان دیکھیں یا رابطہ صفحہ استعمال کریں۔",
  },
} as const;

function parseTurns(raw: unknown): ChatTurn[] | null {
  if (!Array.isArray(raw) || raw.length === 0) return null;
  const turns: ChatTurn[] = [];
  for (const item of raw.slice(-MAX_TURNS)) {
    const role = item?.role === "model" ? "model" : item?.role === "user" ? "user" : null;
    const text = typeof item?.text === "string" ? item.text.trim().slice(0, MAX_CHARS) : "";
    if (!role || !text) return null;
    turns.push({ role, text });
  }
  return turns[turns.length - 1].role === "user" ? turns : null;
}

export async function POST(req: Request) {
  const ip = clientIp(req);
  if (!(await rateLimit(`assistant-min:${ip}`, 6, 60 * 1000))) return tooManyRequests();
  if (!(await rateLimit(`assistant-hour:${ip}`, 40, 60 * 60 * 1000))) return tooManyRequests();

  const body = await req.json().catch(() => ({}));
  const locale: "en" | "ur" = body.locale === "ur" ? "ur" : "en";
  const turns = parseTurns(body.messages);
  if (!turns) return NextResponse.json({ error: "Invalid message." }, { status: 400 });

  const last = turns[turns.length - 1].text;
  if (turns.some((t) => t.role === "user" && looksSensitive(t.text))) {
    return NextResponse.json({ reply: NOTICE[locale].sensitive, source: "notice" });
  }

  const [settings, products] = await Promise.all([getSettings(), getAllProducts()]);
  const result = await askGemini(buildSystemPrompt(buildGrounding(settings, products), locale), turns);

  if (result.ok) {
    const parsed = parseAssistantOutput(result.text);
    return NextResponse.json({ reply: parsed.reply, source: "ai", products: buildCards(parsed.slugs, products, locale) });
  }

  // Gemini failed (quota, timeout, outage, not configured): say so and offer real catalog matches only.
  const fallback = catalogFallback(last, products, settings.faq);
  return NextResponse.json(
    {
      reply: result.kind === "not_configured" ? NOTICE[locale].off : NOTICE[locale].busy,
      source: "fallback",
      reason: result.kind,
      products: buildCards(fallback.products.map((p) => p.slug), products, locale),
      faq: fallback.faq,
    },
    { status: result.kind === "not_configured" ? 503 : 200 },
  );
}
