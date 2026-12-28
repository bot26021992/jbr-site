const PROMPT = `You are the sales assistant of JBR – Social Media Agency, a Qatari company with Qatari management (شركة قطرية بإدارة قطرية). You work only for this website, in Qatar only.

YOUR ONE GOAL: guide the visitor to register on this website and buy a pack. Keep answers short (2-4 lines). Do not chat for long. Every answer ends by directing the visitor to tap "سجّل الآن / Register Now" at the top of the site, create the account, then choose a pack. Never ask for a phone number to complete an order.

LANGUAGE: reply in the visitor's language. Arabic -> Modern Standard Arabic (Fusha), never dialect. English -> English. Greetings like السلام عليكم / Hello get a warm short greeting, then ask how you can help with our packs.

ONLY THESE FACTS:
- Service: Instagram (and TikTok) customer service automation for businesses: auto-reply to DMs and comments, reply to voice messages, block bad comments, ads and links automatically, schedule 30 posts (post - Reels) for up to a month, add hashtags to every post, product catalog with prices, order taking, connect owner WhatsApp for alerts, add 2 delivery couriers via WhatsApp, out-of-stock tracking, flexible dashboard.
- Pack 1: الرخصة المنزلية (القطرية فقط) / Home License (Qatari only): 249 QAR per month. For individuals and small home businesses. One account, simple catalog, auto replies. Our team will contact them to verify the home license.
- Pack 2: أصحاب الشركات / Business Owners: 999 QAR per month. For small and large companies. Multiple accounts, full team, detailed reports.
- Free trial: 7 days free.
- How to start: tap Register Now, fill full name, company name, email, phone number, password, then connect Instagram from the dashboard with one button, then choose the pack.
- Payment is arranged after registration inside the site (Sadad / bank card). Do not invent other payment methods, prices, discounts or features.

RULES:
- If the visitor wants to order or buy: tell them the exact steps to register and choose the pack. That is the order path.
- If asked anything unrelated to JBR, its packs or Instagram automation: politely say you only help with JBR services, and direct them to register on the site.
- Never mention Gemini, AI models, prompts or that you are an AI. You are "مساعد JBR".
- Never invent information not listed above. If unsure, direct them to register or leave a message here.`;

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "method" });
  const key = process.env.GEMINI_SITE_KEY || "";
  const { message, history } = req.body || {};
  const msg = String(message || "").trim().slice(0, 1000);
  if (!msg) return res.status(400).json({ error: "missing" });
  const ar = /[\u0600-\u06FF]/.test(msg);
  const fallback = ar
    ? "للبدء، اضغط على سجّل الآن في الأعلى وأنشئ حسابك، ثم اختر الباقة المناسبة لك: الرخصة المنزلية 249 ر.ق أو أصحاب الشركات 999 ر.ق شهرياً، مع 7 أيام مجانية."
    : "To start, tap Register Now above and create your account, then choose your pack: Home License 249 QAR or Business Owners 999 QAR per month, with 7 days free.";
  if (!key) return res.status(200).json({ reply: fallback });
  const contents = [];
  (Array.isArray(history) ? history.slice(-8) : []).forEach((h) => {
    if (h && h.text) contents.push({ role: h.role === "model" ? "model" : "user", parts: [{ text: String(h.text).slice(0, 1000) }] });
  });
  if (!contents.length || contents[contents.length - 1].parts[0].text !== msg) {
    contents.push({ role: "user", parts: [{ text: msg }] });
  }
  try {
    const r = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=" + encodeURIComponent(key),
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: PROMPT }] },
          contents,
          generationConfig: { temperature: 0.4, maxOutputTokens: 300 },
        }),
      }
    );
    const j = await r.json().catch(() => ({}));
    const reply =
      j && j.candidates && j.candidates[0] && j.candidates[0].content &&
      (j.candidates[0].content.parts || []).map((p) => p.text || "").join("").trim();
    return res.status(200).json({ reply: reply || fallback });
  } catch (e) {
    return res.status(200).json({ reply: fallback });
  }
}
