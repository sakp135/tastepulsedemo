# Taste Pulse

A music taste discovery app for Spotify listeners. Dark UI, Spotify-green accents, AI-generated recommendations via OpenRouter's free models.

## How it works

- `index.html` — the whole frontend (no build step)
- `api/discover.js` — a Vercel serverless function that calls OpenRouter. Your API key lives in an environment variable, never in the browser, so you can share the link freely without anyone stealing your key.
- The function tries several `:free` models in order and falls back automatically if one is rate-limited.

## Deploy for free (≈5 minutes)

### 1. Get a free OpenRouter key
1. Sign up at https://openrouter.ai (no card needed)
2. Go to **Keys** → **Create Key** → copy it

### 2. Deploy to Vercel

**Option A — GitHub (recommended, auto-redeploys on push):**
1. Push this folder to a GitHub repo
2. Go to https://vercel.com → **Add New Project** → import the repo
3. Before deploying, under **Environment Variables** add:
   - `OPENROUTER_API_KEY` = your key
4. Deploy. You get a URL like `https://taste-pulse-yourname.vercel.app`

**Option B — CLI, no GitHub:**
```bash
npm i -g vercel
cd taste-pulse
vercel --prod
vercel env add OPENROUTER_API_KEY production   # paste your key
vercel --prod                                   # redeploy with the env var
```

### 3. Share the URL with your peers
That's it — they need nothing. All requests go through your key on the free model tier (zero cost; occasional rate limits are the only downside).

## Optional tweaks

- Force a specific model: set env var `OPENROUTER_MODEL` (e.g. `google/gemma-3-27b-it:free`). Check https://openrouter.ai/models?max_price=0 for currently available free models.
- Netlify also works: rename `api/discover.js` to `netlify/functions/discover.js` and adapt the handler signature (Netlify uses `(event, context)`), or just stick with Vercel — it runs this structure as-is.
