# ATLAS // Career Ops

A personal-intelligence terminal for your job search. Save jobs from any LinkedIn / Greenhouse / Ashby / Lever page with one click, get AI-rated for fit against your CV, track them through a Teal-style pipeline, and generate tailored cover letters.

> **Built for personal use.** Respect job-board terms of service and rate-limit your scraping.

---

## What's inside

```
career-tracker/
├── web/         — Next.js 16 dashboard (deployed on Vercel)
├── extension/   — Chrome MV3 side-panel extension (auto-fills from LinkedIn)
├── scripts/    — Node CLI: AI scoring, data migration
└── supabase/    — DB schema + RLS policies
```

| Component | Stack |
|-----------|-------|
| **Dashboard** | Next.js 16 (App Router) · Tailwind v4 · TypeScript · Supabase realtime |
| **Extension** | Chrome MV3 · Side Panel API · vanilla JS |
| **Database** | Supabase (Postgres + Realtime + Auth-ready) |
| **AI** | Google Gemini 2.5 Flash (free tier — 1,500 req/day) |

---

## Features

- 🎯 **Save from any job page** — Chrome side-panel auto-extracts company, role, location, salary, deadline from LinkedIn, Greenhouse, Ashby, Lever, Wellfound, Workday
- 🤖 **AI scoring** — Gemini rates each job 1-5 vs your CV, detects sponsorship language, suggests archetype
- 📊 **Teal-style pipeline** — Bookmarked → Applying → Applied → Interviewing → Negotiating → Accepted
- ✍️ **Cover letter generator** — one-click tailored draft per role
- ⚡ **Real-time sync** — open dashboard in two tabs, edits flow instantly
- 🌑 **Dark intelligence-terminal UI** — dense, monospace numerals, mission-control aesthetic

---

## Quick start

### 1. Database

1. Create a free [Supabase](https://supabase.com) project
2. Open SQL Editor → paste contents of `supabase/schema.sql` → Run
3. Copy your `Project URL` and `anon public key` from Project Settings → API

### 2. Dashboard (Vercel)

```bash
cd web
cp .env.example .env.local
# Fill in NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, GEMINI_API_KEY
npm install
npm run dev          # localhost:3000
```

To deploy:
```bash
npm i -g vercel
vercel link
vercel env add NEXT_PUBLIC_SUPABASE_URL production
vercel env add NEXT_PUBLIC_SUPABASE_ANON_KEY production
vercel env add GEMINI_API_KEY production
vercel --prod
```

### 3. Chrome extension

1. Open `chrome://extensions/`
2. Enable **Developer mode** (top right)
3. Click **Load unpacked** → select the `extension/` folder
4. Pin the icon, right-click → **Options**
5. Paste your Supabase URL, anon key, and dashboard URL
6. Open any LinkedIn/Greenhouse/etc job page → click the icon → fields auto-fill

### 4. AI scoring (optional, run periodically)

```bash
cd scripts
cp .env.example .env
# Fill in real keys
node score-jobs.mjs --limit 50      # scores up to 50 unrated jobs
```

Get a free Gemini API key at [aistudio.google.com/apikey](https://aistudio.google.com/apikey).

---

## Customizing for yourself

Most personalization happens by editing one file: `web/src/app/api/generate-cover-letter/route.ts`. Replace `CANDIDATE_CONTEXT` with your CV + target roles + deal-breakers. The AI scorer reads from the same context indirectly through your local `~/career-ops/cv.md` if you have it.

---

## Aesthetic credits

The dashboard's "ATLAS" intelligence-terminal aesthetic was designed in collaboration with Claude (Sonnet) using the [frontend-design skill](https://github.com/anthropics/skills). Inspired by Bloomberg Terminal × Teenage Engineering × Denis Villeneuve consoles.

---

## License

MIT — see [LICENSE](./LICENSE).

## Security

For security disclosures, see [SECURITY.md](./SECURITY.md).
