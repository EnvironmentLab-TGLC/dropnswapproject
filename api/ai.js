// Vercel serverless function: the AI helpers (photo check and listing writer).
// Needs environment variables in Vercel: ANTHROPIC_API_KEY, SUPABASE_URL, SUPABASE_ANON_KEY.
// Optional: AI_MODEL (default below). Only signed-in members can call it, which limits cost and abuse.
const MODEL = process.env.AI_MODEL || "claude-haiku-5-5";

const PROMPTS = {
  sort: `You help sort used clothes in Ghana for Drop & Swap Ghana. Look at the photo of one garment and choose its best route.
Routes: "swap" (clean, wearable, no visible damage), "repair" (small fixable damage: seams, buttons, zips, small tears), "upcycle" (fabric still strong but garment too damaged, stained or dated to wear), "recycle" (badly worn, thin or torn throughout), "keep_home" (underwear, socks, visibly wet, mouldy or soiled), "unclear" (photo does not show a garment clearly).
Reply with JSON only: {"route": one of the routes, "garment": short name of the item, "reason": one sentence the user can check against the photo, "tips": up to two short tips}. British spelling, no em dashes. Do not guess brand or value.`,
  listing: `You help Ghanaian tailors and upcyclers sell products made from used clothes. Write a listing in British English with no em dashes and no hype words.
Reply with JSON only: {"title": up to 8 words, "description": 2 or 3 sentences that mention it is made from rescued clothing, "price_low_ghs": number, "price_high_ghs": number, "price_note": one sentence on how you reached the range and that the maker should check local prices}. Do not invent awards, certifications or customer quotes.`,
};

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Use POST" });
  const { ANTHROPIC_API_KEY, SUPABASE_URL, SUPABASE_ANON_KEY } = process.env;
  if (!ANTHROPIC_API_KEY) return res.status(503).json({ error: "The AI helpers are not switched on yet." });

  // Signed-in members only
  const token = (req.headers.authorization || "").replace(/^Bearer\s+/i, "");
  if (!token) return res.status(401).json({ error: "Kindly sign in to use the helper." });
  const who = await fetch(`${SUPABASE_URL}/auth/v1/user`, { headers: { apikey: SUPABASE_ANON_KEY, authorization: `Bearer ${token}` } });
  if (!who.ok) return res.status(401).json({ error: "Kindly sign in again." });

  const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});
  const task = body.task;
  if (!PROMPTS[task]) return res.status(400).json({ error: "Unknown task" });
  if (body.image && body.image.length > 2_500_000) return res.status(413).json({ error: "That photo is too large." });

  const content = [];
  if (body.image) content.push({ type: "image", source: { type: "base64", media_type: "image/jpeg", data: body.image } });
  content.push({ type: "text", text: task === "listing" ? `${PROMPTS.listing}\nProduct: ${String(body.what || "").slice(0, 600)}` : PROMPTS.sort });
  if (task === "sort" && !body.image) return res.status(400).json({ error: "Add a photo first." });

  const r = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "x-api-key": ANTHROPIC_API_KEY, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({ model: MODEL, max_tokens: 500, messages: [{ role: "user", content }] }),
  });
  if (!r.ok) return res.status(502).json({ error: "The helper could not answer just now. Kindly try again." });
  const j = await r.json();
  const text = (j.content || []).map(c => c.text || "").join("");
  const m = text.match(/\{[\s\S]*\}/);
  try { return res.status(200).json(JSON.parse(m ? m[0] : text)); }
  catch { return res.status(502).json({ error: "The helper gave an answer we could not read. Kindly try again." }); }
}
