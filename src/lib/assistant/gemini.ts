/**
 * Minimal Gemini client (server only). The API key is read from GEMINI_API_KEY and is
 * never sent to the browser, logged, or included in any response.
 *
 * GEMINI_MODEL is configurable because Google retires models regularly. Check which model
 * your key can use on the free tier in Google AI Studio (Rate limits) before deploying.
 */
const DEFAULT_MODEL = "gemini-3.5-flash-lite";
const TIMEOUT_MS = 15_000;

export type ChatTurn = { role: "user" | "model"; text: string };

export type GeminiResult =
  | { ok: true; text: string }
  | { ok: false; kind: "not_configured" | "quota" | "timeout" | "unavailable" | "blocked" };

export async function askGemini(system: string, turns: ChatTurn[]): Promise<GeminiResult> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return { ok: false, kind: "not_configured" };

  const model = process.env.GEMINI_MODEL?.trim() || DEFAULT_MODEL;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: system }] },
          contents: turns.map((t) => ({ role: t.role, parts: [{ text: t.text }] })),
          generationConfig: { temperature: 0.3, maxOutputTokens: 900, responseMimeType: "application/json" },
        }),
        signal: controller.signal,
        cache: "no-store",
      },
    );

    if (res.status === 429) return { ok: false, kind: "quota" };
    if (!res.ok) return { ok: false, kind: "unavailable" };

    const data = (await res.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] }; finishReason?: string }[];
      promptFeedback?: { blockReason?: string };
    };
    if (data.promptFeedback?.blockReason) return { ok: false, kind: "blocked" };

    const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("").trim();
    if (!text) return { ok: false, kind: "blocked" };
    return { ok: true, text };
  } catch (err) {
    return { ok: false, kind: (err as { name?: string })?.name === "AbortError" ? "timeout" : "unavailable" };
  } finally {
    clearTimeout(timer);
  }
}
