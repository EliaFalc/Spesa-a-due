// Spesa a Due — Edge Function "scan-receipt"
// Riceve le foto di uno scontrino, le manda al modello AI scelto e restituisce le righe in JSON.
// La chiave dell'AI resta qui sul server (nei "Secrets" di Supabase), mai nel browser.
//
// Secrets da impostare in Supabase (Edge Functions > Secrets):
//   AI_PROVIDER   gemini | openai | anthropic        (predefinito: gemini)
//   AI_API_KEY    la tua chiave API del provider scelto
//   AI_MODEL      facoltativo, es. gemini-flash-latest / gpt-4o-mini / claude-haiku-5-5
import { createClient } from "npm:@supabase/supabase-js@2";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const CATEGORIES: Record<string, string> = {
  alimentari: "groceries: fruit, vegetables, meat, fish, dairy, bread, pasta, pantry, frozen food, condiments",
  bevande: "drinks: water, juice, coffee, tea, beer, wine, spirits",
  snack: "snacks and sweets: chocolate, biscuits, crisps, ice cream, candy",
  pronti: "ready meals and take-away: prepared dishes, sandwiches, sushi, restaurant",
  pulizia: "household cleaning: detergents, sponges, toilet paper, bin bags, laundry",
  igiene: "personal care: shampoo, toothpaste, deodorant, cosmetics, sanitary products",
  casa: "home and furnishing: kitchen tools, light bulbs, batteries, plants, decoration, small appliances",
  farmacia: "pharmacy and health: medicines, plasters, supplements",
  animali: "pets: pet food and pet supplies",
  altro: "other: bags, gift wrap, magazines, anything else",
};
const LANG_NAME: Record<string, string> = { it: "Italian", fr: "French", en: "English" };

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });
}

function buildPrompt(lang: string, currency: string, rules: string[][]) {
  const language = LANG_NAME[lang] || "Italian";
  const cats = Object.entries(CATEGORIES).map(([k, d]) => `  ${k}: ${d}`).join("\n");
  const learned = rules.length
    ? `\nThis household corrected these categories before (printed text => category). Follow them for matching or very similar lines:\n${rules.map(([k, v]) => `${k} => ${v}`).join("\n")}\n`
    : "";
  return `You are reading photos of ONE shop receipt. Text may be in any language. The household's usual currency is ${currency}.
If there are several images they are consecutive parts of the same long receipt: read them in order and do not count twice a line visible in two overlapping photos.

Reply with ONLY this JSON object, no other text:
{"store": string, "date": "YYYY-MM-DD" or null, "currency": "ISO 4217 code" or null, "total": number, "lines": [{"orig": string, "name": string, "qty": number, "unit": "pz" | "kg" | "l", "amount": number, "cat": string}]}

Rules:
- Determine the currency of the actual printed prices from explicit codes/symbols and store country when unambiguous. Do NOT assume the household currency. If uncertain return null. Return amounts exactly in the original currency, never convert.
- Preserve brand, variant and package size in the product name when printed; do not confuse 500g packages with 1kg packages. Use a consistent name for the same product.
- One entry per purchased article. "amount" is the final price of that line as printed (quantity x unit price already applied).
- Discount lines (Aktion, Rabatt, réduction, sconto, coupon, loyalty voucher): a separate entry with NEGATIVE amount and the same "cat" as the article it refers to.
- Leave out subtotals, totals, payment and card lines, change, VAT summaries, loyalty points.
- "qty" is the quantity bought as printed (number of pieces, or the weight/volume for items sold by weight); use 1 when no quantity is printed. "unit" is "kg" for items sold by weight, "l" for items sold by volume, otherwise "pz".
- "name" must not contain the quantity or weight, so the same product gets the same name on every receipt (example: "Mele Gala", not "Mele Gala 0.532 kg").
- "orig" is the line text as printed, max 80 characters. "name" is a short, clear product name in ${language}.
- "store": the shop name as people say it (for example "Migros", "Coop", "Carrefour", "Tesco").
- "total": the total actually paid as printed on the receipt.
- "cat" must be exactly one of these keys:
${cats}
- If the image is not a readable receipt, reply {"error": "short reason in ${language}"}.
${learned}`;
}

type Img = { mime: string; data: string };

async function callGemini(key: string, model: string, prompt: string, images: Img[]) {
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: prompt }, ...images.map((i) => ({ inline_data: { mime_type: i.mime, data: i.data } }))] }],
      generationConfig: { responseMimeType: "application/json", temperature: 0.1 },
    }),
  });
  const j = await r.json();
  if (!r.ok) throw new Error(`gemini ${r.status}: ${j?.error?.message || "error"}`);
  return (j.candidates?.[0]?.content?.parts || []).map((p: { text?: string }) => p.text || "").join("");
}

async function callOpenAI(key: string, model: string, prompt: string, images: Img[]) {
  const r = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model,
      response_format: { type: "json_object" },
      messages: [{ role: "user", content: [{ type: "text", text: prompt }, ...images.map((i) => ({ type: "image_url", image_url: { url: `data:${i.mime};base64,${i.data}` } }))] }],
    }),
  });
  const j = await r.json();
  if (!r.ok) throw new Error(`openai ${r.status}: ${j?.error?.message || "error"}`);
  return j.choices?.[0]?.message?.content || "";
}

async function callAnthropic(key: string, model: string, prompt: string, images: Img[]) {
  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" },
    body: JSON.stringify({
      model,
      max_tokens: 8000,
      messages: [{ role: "user", content: [...images.map((i) => ({ type: "image", source: { type: "base64", media_type: i.mime, data: i.data } })), { type: "text", text: prompt }] }],
    }),
  });
  const j = await r.json();
  if (!r.ok) throw new Error(`anthropic ${r.status}: ${j?.error?.message || "error"}`);
  return (j.content || []).filter((c: { type: string }) => c.type === "text").map((c: { text: string }) => c.text).join("");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);

  // Solo utenti con un account della tua app possono usare la funzione
  const token = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY") || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data: { user } } = await supabase.auth.getUser(token);
  if (!user) return json({ error: "unauthorized" }, 401);

  const key = Deno.env.get("AI_API_KEY") || Deno.env.get("GEMINI_API_KEY") || "";
  if (!key) return json({ error: "missing_ai_key" }, 500);
  const provider = (Deno.env.get("AI_PROVIDER") || "gemini").toLowerCase();
  const model = Deno.env.get("AI_MODEL") ||
    (provider === "openai" ? "gpt-4o-mini" : provider === "anthropic" ? "claude-haiku-5-5" : "gemini-flash-latest");

  let body: { images?: Img[]; lang?: string; currency?: string; rules?: string[][] };
  try { body = await req.json(); } catch { return json({ error: "bad_request" }, 400); }
  const images = (body.images || []).slice(0, 4).filter((i) => i && typeof i.data === "string" && /^image\/(jpeg|png|webp)$/.test(i.mime));
  if (!images.length) return json({ error: "no_images" }, 400);
  if (images.reduce((a, i) => a + i.data.length, 0) > 12_000_000) return json({ error: "images_too_large" }, 413);
  const rules = (Array.isArray(body.rules) ? body.rules : []).slice(-150)
    .filter((r) => Array.isArray(r) && typeof r[0] === "string" && r[1] in CATEGORIES)
    .map((r) => [r[0].slice(0, 60), r[1]]);
  const prompt = buildPrompt(String(body.lang || "it"), String(body.currency || "CHF").slice(0, 5), rules);

  try {
    const text = provider === "openai" ? await callOpenAI(key, model, prompt, images)
      : provider === "anthropic" ? await callAnthropic(key, model, prompt, images)
      : await callGemini(key, model, prompt, images);
    return json({ text, provider, model });
  } catch (e) {
    return json({ error: "ai_error", detail: String((e as Error).message).slice(0, 300) }, 502);
  }
});
