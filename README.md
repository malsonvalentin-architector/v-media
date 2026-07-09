# Viled Media Hub — Internal Workspace

AI-powered editorial operating system for Viled Media.
Raw material goes in (photos / video / PDFs / URLs / text),
AI parses it into structured master records, routes it to
the right channels, and generates ready-to-approve drafts.

---

## 🏗 Architecture at a glance

```
  YOU / TEAM
     │  drop raw material
     ▼
  ┌──────────────────────────────┐
  │  INTAKE (dropzone, URL, text)│
  └──────────────┬───────────────┘
                 ▼
  ┌──────────────────────────────┐
  │  AI INGESTION (Claude 4.5)   │   → functions/api/ai/ingest
  │  • parse into 46-field card  │
  │  • entities, embargo, dup.   │
  └──────────────┬───────────────┘
                 ▼
  ┌──────────────────────────────┐
  │  CHANNEL ROUTER (rules)      │   → src/lib/ai.js:computeRouting
  │  • decides Telegram/IG/…     │
  └──────────────┬───────────────┘
                 ▼
  ┌──────────────────────────────┐
  │  DRAFT GENERATOR             │   → functions/api/ai/draft
  │  per-channel tone & length   │
  └──────────────┬───────────────┘
                 ▼
       APPROVAL DESK → PUBLISH
```

---

## 🖥 Screens (8)

| # | Screen | Role |
|---|---|---|
| 1 | **Manager Dashboard** | Leadership view — metrics, crisis banner, team load |
| 2 | **Intake** ⭐ | Drop raw material. AI parses it and routes to channels |
| 3 | **Viled Media Queue** | Editorial Kanban (Inbox → Production → Approval → Publish) |
| 4 | **SMM Queue** | Instagram Post/Story/Reel pipeline |
| 5 | **CRM Queue** | WhatsApp mass / VIP / Email pipeline with compliance column |
| 6 | **Approval Desk** | Pending reviews grouped by approver + audit log |
| 7 | **Archive Browser** | Search, reusable rating, tag clusters |
| 8 | **Source Map** | 14 sources with reliability scoring |

---

## ⚡ Run — one command

```bash
./go.sh
```

That's it. The script:
- detects if `ANTHROPIC_API_KEY` is set → picks demo or real mode automatically
- kills any stale processes on ports 3000, 3001, 8788
- installs dependencies if needed
- builds the bundle for real mode
- starts the right server and tells you which port to open

Other commands:
```bash
./go.sh demo     # force demo mode (Vite dev :3000)
./go.sh real     # force real mode (Wrangler + Claude :8788)
./go.sh stop     # stop everything
./go.sh status   # what's running, is the key set
```

In **GitHub Codespaces** the `.devcontainer` config runs `./go.sh` automatically when the Codespace attaches.

---

## 🤖 AI modes

The Intake screen has a live **Demo / Real Claude** toggle in the header.
Choice is persisted in localStorage.

### Demo mode (default)
Fully functional with **realistic local simulation**. No API key needed.
Good for UI review and stakeholder demos.

### Real mode — three ways to run

**① Local (Codespaces), with Cloudflare Functions simulated by Wrangler:**
```bash
# ANTHROPIC_API_KEY must be exported (Codespaces Secret is auto-exported)
npm run ai:dev
# serves on :8788 with both the Vite build and /api/ai/* live
```

**② Production (Cloudflare Pages):**
```bash
npx wrangler login
npm run cf:deploy           # first deploy creates the project
npm run cf:secret           # sets ANTHROPIC_API_KEY as a Pages secret
```
Then set `VITE_AI_MODE=real` in CF Pages → Settings → Env vars (or use the UI toggle).

**③ Graceful fallback:** if the Real endpoint fails (bad key, network, timeout),
the UI silently falls back to Demo and marks the result with a `DEMO · FALLBACK` badge —
it never breaks mid-flow.

AI endpoints live in `functions/api/ai/*.js` and are automatically picked up by Cloudflare Pages Functions.

---

## 🚀 Deploy to Cloudflare Pages

```bash
# First time — log in
npx wrangler login

# Deploy
npm run cf:deploy
```

Result: a permanent URL like `https://viled-hub.pages.dev`.

Then set the AI secret once:
```bash
npm run cf:secret
```

Alternative: connect the GitHub repo in the Cloudflare dashboard → Pages → Create project → Connect to Git → select `v-media` → main branch → build command `npm run build`, output dir `dist`. Every push auto-deploys.

---

## 🗄 Optional: Supabase (real persistence & auth)

Schema is in `supabase/migrations/0001_init.sql` and covers: `people`, `sources`, `raw_intake`, `masters`, `drafts`, `audit_log`, `archive`.

To activate:
1. `npm i @supabase/supabase-js`
2. Set env vars: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`
3. `supabase db push` to apply the migration
4. The client (`src/lib/db.js`) auto-activates; until then it runs as a no-op stub.

---

## 📁 Layout

```
.devcontainer/             ← Codespaces auto-setup
functions/api/ai/          ← Cloudflare Functions (Claude)
  ├── ingest.js
  └── draft.js
src/
  ├── App.jsx
  ├── index.css
  ├── data/hub.js          ← demo dataset (18 masters, 14 sources…)
  ├── components/ui.jsx    ← Icons, Card, Avatar, badges
  ├── lib/
  │   ├── ai.js            ← AI client (demo + real)
  │   └── db.js            ← Supabase client stub
  └── screens/
      ├── ManagerDashboard.jsx
      ├── Intake.jsx                ⭐ front door
      ├── ViledMediaQueue.jsx
      ├── SMMQueue.jsx
      ├── CRMQueue.jsx
      ├── QueueBoard.jsx
      ├── ApprovalDesk.jsx
      ├── ArchiveBrowser.jsx
      └── SourceMap.jsx
supabase/migrations/0001_init.sql
wrangler.toml
```

---

## 🎨 Design system

- Vite 5 + React 18
- Tailwind CSS (custom *ink* + *viled* palette)
- Cormorant Garamond (serif) + Inter (sans) + JetBrains Mono
- Zero runtime UI deps — everything hand-coded

## Color semantics

- **Purple** — Editorial
- **Green** — Commerce / Approved / CRM
- **Coral** — Authority
- **Red** — P1 / Rejected / Crisis
- **Amber** — Pending / Holding
- **Gold** — Viled accent, brand mark, ratings

---

## 🧪 Status

| Milestone | Status |
|---|---|
| A. Codespaces devcontainer | ✅ |
| B1. Intake dropzone (files/URL/text) | ✅ |
| B2. AI ingestion → 46-field master | ✅ (demo) · 🔌 real via CF Functions |
| B3. Draft generator per channel | ✅ (demo) · 🔌 real via CF Functions |
| B4. Channel router | ✅ |
| C. Cloudflare Pages + Functions | ✅ config ready · ⏳ deploy = one command |
| D. Supabase persistence & auth | ✅ schema + client stub · ⏳ activate with env vars |
