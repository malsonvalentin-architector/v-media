# Viled Media Hub — Internal Workspace

Internal AI-powered editorial operating system for Viled Media, visualized as 7 working screens with realistic Week 16 (13–17 April 2026) operational data.

> **Live dev preview** runs on port `3000`. Use `npm run dev` for local, `npm run build && npm run preview` for production-style preview.

## Screens

| # | Screen | What it is |
|---|---|---|
| 1 | **Manager Dashboard** | Leadership view: week metrics, top-5 items, materials at risk, team load, queue distribution, crisis banner |
| 2 | **Viled Media Queue** | Kanban board for editorial production: Inbox → In production → Ready for approval → Ready to publish → Published |
| 3 | **SMM Queue** | Instagram Post/Story/Reel pipeline with "awaiting visual" column and format-aware cards |
| 4 | **CRM Queue** | WhatsApp mass / VIP / Email CRM pipeline with compliance check column for price mentions and sensitive content |
| 5 | **Approval Desk** | Grouped-by-approver pending list + full draft review panel + audit log of recent decisions |
| 6 | **Archive Browser** | Semantic search, reusable rating 1–5 stars, tag clusters with frequencies |
| 7 | **Source Map** | Sources grouped into Brand HQ / PR / Media / Internal / Unreliable with reliability scores, 90-day volume, recent activity |

## Data

The interface is populated with a realistic operational dataset for **Week 16, 13–17 April 2026**:
- 18 master records (`VH-YYYYMMDD-####`) across 6 queues
- 14 sources with reliability scoring
- 9 archive items
- 8 audit log entries
- Realistic brand names (Cartier, Van Cleef & Arpels, Chopard, Audemars Piguet, Bulgari, Graff)
- Team: CEO, CMO, Hub Editor, Head of Viled Media, Head of SMM, Head of CRM, Ops Manager

## Running

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # production build
```

## Stack

- Vite + React 18
- Tailwind CSS (dark, luxury-ink palette)
- No external UI libraries — all components hand-built in `src/components/ui.jsx`
- Cormorant Garamond (serif) + Inter (sans) + JetBrains Mono (mono)

## Architecture

```
src/
├── App.jsx                    ← left nav shell + screen routing
├── index.css                  ← Tailwind + semantic component classes
├── data/hub.js                ← master records, sources, archive, audit log, metrics
├── components/ui.jsx          ← Card, Avatar, UrgencyBadge, LayerBadge, QueueChip, Icons, DeadlineText
└── screens/
    ├── ManagerDashboard.jsx
    ├── ViledMediaQueue.jsx
    ├── SMMQueue.jsx
    ├── CRMQueue.jsx
    ├── QueueBoard.jsx         ← shared Kanban board factory with detail drawer
    ├── ApprovalDesk.jsx
    ├── ArchiveBrowser.jsx
    └── SourceMap.jsx
```

## Color semantics

- **Purple** → Editorial layer
- **Green** → Commerce layer / Approved / CRM
- **Coral** → Authority layer
- **Red** → P1 / Rejected / Overdue / Crisis
- **Amber** → Pending / Warnings / Holding
- **Gold** → Viled accent, brand mark, ratings
