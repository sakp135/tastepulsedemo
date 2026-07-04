// Vercel serverless function: POST /api/discover
// Keeps the OpenRouter API key server-side so the site can be shared publicly.

const FREE_MODELS = [
  process.env.OPENROUTER_MODEL,                 // optional override via env var
  "meta-llama/llama-3.3-70b-instruct:free",
  "google/gemma-3-27b-it:free",
  "mistralai/mistral-small-3.1-24b-instruct:free",
].filter(Boolean);

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: "Server is missing OPENROUTER_API_KEY" });
  }

  const { mood = "", loves = "", tenure = "", adventure = "" } = req.body || {};
  if (!mood.trim() || !loves.trim()) {
    return res.status(400).json({ error: "Please fill in the mood and artists fields" });
  }

  const prompt = `You are a sharp, warm music curator building a "taste snapshot" for a Spotify listener.

Listener input:
- Current mood: ${mood.slice(0, 600)}
- Artists/songs they love RIGHT NOW: ${loves.slice(0, 600)}
- Time on Spotify: ${tenure}
- Adventurousness preference: ${adventure}

Rules:
- Recommend 5 REAL, existing songs (title + artist must be accurate). Prefer songs likely available on Spotify.
- Match their mood and adventurousness setting. If they've used Spotify 7+ years, avoid the most obvious algorithmic picks; if under 1 year, gentler on obscurity.
- Each reason: 1–2 sentences, specific to THEIR mood/taste, not generic praise.
- "identity_title": a punchy 3–6 word name for their current musical identity.
- "identity_body": 2–3 sentences describing their taste TODAY.
- "freshness": 2–3 sentences on why these picks break out of their usual loop.

Respond with ONLY valid JSON, no markdown fences, exactly this shape:
{"identity_title": string, "identity_body": string, "songs": [{"title": string, "artist": string, "reason": string} x5], "freshness": string}`;

  let lastError = "All free models were unavailable";

  for (const model of FREE_MODELS) {
    try {
      const r = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
          "HTTP-Referer": "https://taste-pulse.vercel.app",
          "X-Title": "Taste Pulse",
        },
        body: JSON.stringify({
          model,
          messages: [{ role: "user", content: prompt }],
          temperature: 0.9,
          max_tokens: 1200,
        }),
      });

      if (!r.ok) {
        lastError = `Model ${model} returned ${r.status}`;
        continue; // try next free model (rate limits are common on :free tiers)
      }

      const data = await r.json();
      const text = data?.choices?.[0]?.message?.content || "";
      const clean = text.replace(/```json|```/g, "").trim();
      const start = clean.indexOf("{");
      const end = clean.lastIndexOf("}");
      if (start === -1 || end === -1) {
        lastError = `Model ${model} returned non-JSON output`;
        continue;
      }

      const parsed = JSON.parse(clean.slice(start, end + 1));
      if (!parsed.identity_title || !Array.isArray(parsed.songs)) {
        lastError = `Model ${model} returned incomplete JSON`;
        continue;
      }

      return res.status(200).json(parsed);
    } catch (e) {
      lastError = e.message;
    }
  }

  return res.status(502).json({ error: lastError });
}
