# Investor Jinni — Pay-Per-Lead Real Estate Marketplace

> **About this repository**
> This is a **from-scratch rebuild (November 2026)** of Investor Jinni, a client project I originally built and shipped. The production version runs at **[investorjinni.com](https://investorjinni.com)**.
> I no longer have the original source code, so I rebuilt the product here **with AI assistance (Claude Code)** to document its features and architecture. This is **not** the original production code.
> The original used Supabase and Stripe. This rebuild swaps them for an Express + SQLite API and a simulated checkout, so it runs locally with no accounts or keys.

Investor Jinni connects real estate investors, wholesalers, and realtors with **exclusive, scored motivated-seller leads**. Users buy a plan, spend **Jincoins** to unlock leads, and work each deal through a built-in pipeline.

## Features

| Area | What it does |
|---|---|
| **Landing** | Animated marketing site with a scroll-scrubbed 192-frame "genie" sequence drawn on canvas, counters, a gallery, tabbed tools, pricing and testimonials |
| **Auth** | 3-step sign-up (account → buy box → review), JWT sessions, role-based routes (investor / realtor / admin) |
| **Plans & billing** | Pay As You Go and Beginner plans, Jincoin packs, a simulated hosted checkout, a success page, and transaction history |
| **Lead scoring** | Every lead gets a 0–100 **motivation score** from its reason, timeline, condition, occupancy, discount to market value and agent status. The score also sets the lead's Jincoin price |
| **Marketplace** | Search plus filters for state, type, motivation and sort, with paging. Contact details stay masked until purchase |
| **Purchasing** | One transaction checks the plan, the plan's states, ownership and balance, deducts Jincoins, and records the purchase. Exclusive leads leave the marketplace for everyone else |
| **Pipeline** | Kanban across 7 stages with drag and drop. Moves update the screen first and roll back if the server refuses. Lead drawer with notes; win-rate stats |
| **Dashboard** | Balance, weekly spend, average motivation, a monthly spend chart, pipeline health, purchases by state, and refund requests (7-day window) |
| **Submit lead** | Users submit off-market leads. They're scored right away and wait for admin review |
| **Admin panel** | Approve or reject submissions, resolve refunds (which return Jincoins), list users, grant Jincoins, and view platform stats |

## Tech stack

- **Client:** React 18, TypeScript, Vite, Tailwind CSS, Framer Motion, React Router (route-level code splitting), Recharts, lucide-react, sonner
- **Server:** Node.js, Express, TypeScript (`tsx`), SQLite via the built-in `node:sqlite`, Zod validation, JWT, bcrypt
- **Tests:** Vitest + Supertest against an in-memory database

```
InvestorJinni/
├── client/            React app (landing + authenticated app)
│   └── src/
│       ├── components/   ui primitives, landing sections, layout
│       ├── pages/        Landing, auth, plans/checkout, app/*, admin/*
│       └── lib/          typed API client, shared types, helpers
└── server/
    ├── src/
    │   ├── db/           schema, transactions, deterministic seed
    │   ├── lib/          scoring, plans, auth/http helpers
    │   └── routes/       auth, billing, leads, pipeline/dashboard, admin
    └── test/          API + scoring tests
```

## Run it locally

Requires **Node.js 22.13+**. Node's built-in SQLite is used, so there's no database to install.

```bash
npm install
npm run dev        # API on :3001, web app on http://localhost:5180
```

The first run seeds a demo database at `server/data/jinni.db`. Run `npm run seed` to reset it.

**Demo accounts** (password `demo1234`). These are local test data only:

| Email | Role |
|---|---|
| `investor@demo.test` | Investor on the Beginner plan, with Jincoins and a populated pipeline |
| `realtor@demo.test` | Realtor on Pay As You Go |
| `admin@demo.test` | Admin (submission and refund queues are pre-filled) |

```bash
npm test           # 10 API/scoring tests
npm run build      # type-check + production build of the client
npm start          # serves the API and the built client from one port
```

## Notes

- Billing is simulated. No card data is collected and no payment provider is called.
- The genie animation frames and the lamp logo are the product's original brand assets. Property photos are from Unsplash.
