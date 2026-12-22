# Swiggy CampusOS

> Hackathon prototype built for **Swiggy Food for Thought 2.0** — **Graphic Era University, Clement Town, Dehradun**.

> **Important Confidentiality Reminder:** Per Swiggy Food for Thought 2.0 competition rules, keep this repository, deployed demo URLs, and any captured credentials/traces **private**. Never commit `.env.local`, `.data/`, or real OAuth tokens.

## Features

- **Dual-Mode Swiggy MCP Adapter (`lib/swiggy-adapter.ts`)**
  - **Simulated Sandbox Mode (default):** Mirrors exact Swiggy MCP tool envelopes using realistic Graphic Era / Clement Town seed data so the prototype runs immediately without OAuth.
  - **Live Swiggy MCP Mode:** Connects server-side via `@modelcontextprotocol/sdk` (`Client` + `StreamableHTTPClientTransport`) to:
    - Food: `POST https://mcp.swiggy.com/food`
    - Dineout: `POST https://mcp.swiggy.com/dineout`
- **OAuth 2.1 + PKCE (S256) with Dynamic Client Registration**
  - `/api/auth/login` — DCR (`POST /auth/register`), PKCE S256 challenge, CSRF `state`, scopes `mcp:tools mcp:resources mcp:prompts`
  - `/api/auth/callback` — Exchanges code + verifier at `POST /auth/token`, stores tokens server-side only, sets an HMAC-signed `HttpOnly` cookie
  - `/api/auth/logout` — Calls `POST /auth/logout` and clears server-side session
  - Proactive refresh when `<= 60s` remain on `expiresAtMs`
- **Verified Swiggy MCP Safety Rules**
  - Reads `structuredContent` first, falling back to JSON envelope in `content[0].text`
  - Checks **both** `result.isError` and `payload.success === false && payload.error != null`
  - **Never** auto-retries non-idempotent mutations (`place_food_order`, `checkout`, `book_table`, `place_event_order`)
  - Explicit human confirmation modal + **₹1,000 cart cap** guardrail before order placement
  - Uses verified `search_menu` parameter `vegFilter: 1` (veg-only) or `0`/omitted (mixed)
- **Core Modules**
  1. **Smart Mess:** Netaji Subhash Chandra Hostel / Sai Hostel meals, skip before cutoff (`+₹45` credit), live Recharts demand forecast, under-₹150 alternative CTA.
  2. **Local Discover & Group Dineout:** Clement Town hyperlocal eateries with `Tibetan`, `Laphing`, `Momos`, `Thukpa`, `North Indian`, `Under ₹100`, `Veg-only` filters + Dineout free table slots (`search_restaurants_dineout`, `get_available_slots`, `book_table`).
  3. **Campus Rescue:** Closing-time surplus marketplace (8:30–9:00 PM) with live countdowns, tamper-sealed badges, instant savings, and Reservation QR Pass modal.
  4. **FoodTrust Transparency Sheet:** Separates FoSCoS 14-digit Uttarakhand FSSAI format validation (`^[1-3]05\d{11}$`), HRAA hygiene audit score, and Student Taste Popularity (`Taste ≠ Hygiene`).
  5. **FoodWatch Confidential Reporting & Private Admin Triage:** Anonymous illness signals with legal guardrail notice and fictional pre-seeded cluster (`Demo Stall A — Clement Town`) triggering `Pending FSSAI/Internal Review`.
  6. **Mess & Vendor Dashboard:** Recharts overproduction avoided (kg), Campus Rescue sell-through %, revenue recovered, and instant Rescue Drop creation form.
  7. **Collapsible MCP Tool Trace Drawer:** Logs endpoint, tool name, args, latency (ms), HTTP/RPC status, and pretty-printed `structuredContent`.

## Local Setup

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open `http://localhost:3000`. The app launches in **Sandbox Mode** by default.

## Switching to Live Swiggy MCP Mode

1. Copy `.env.example` to `.env.local` and set a strong `SESSION_SECRET` (32+ random characters).
2. Ensure `NEXT_PUBLIC_APP_URL` matches your local origin (e.g. `http://localhost:3000`).
3. Click **Live MCP** in the top bar, then click **OAuth Login**.
4. Complete Swiggy's browser-based phone + OTP consent flow.
5. In Live Mode, `place_food_order` requires checking **Confirm real Swiggy order** inside the confirmation modal before the server proxy allows the mutation.

## Scripts

- `npm run dev` — Start local development server
- `npm run typecheck` — Run strict TypeScript check (`tsc --noEmit`)
- `npm run build` — Production Next.js build
- `npm run start` — Serve production build
