# Ekocash

**The web storefront and staff console for buying Game Naira, delivered automatically to a player's in-game username.**

Customers in Nigeria and Ghana choose a package, pay in naira or Ghana cedis through Flutterwave (card, USSD, bank transfer or mobile money), and receive their Game Naira in a couple of minutes, at any hour. The delivery system on the backend sends every paid order itself. Staff watch it, pause it when needed, and decide on the rare sends that fail or that the game doesn't confirm.

This repository is the **frontend**: a Next.js application that serves both the public shop and the staff console. The backend, which owns orders, payments, delivery, float and every business rule, is a separate service.

---

## Contents

- [Product overview](#product-overview)
- [Architecture](#architecture)
- [Technology](#technology)
- [Getting started](#getting-started)
- [Configuration](#configuration)
- [Scripts](#scripts)
- [Testing](#testing)
- [Project structure](#project-structure)
- [Engineering conventions](#engineering-conventions)
- [Operations](#operations)
- [Security](#security)
- [Deployment](#deployment)

---

## Product overview

### Storefront

| Area | What customers get |
| --- | --- |
| **Packages** | The active packages, priced in naira, with the cedi price alongside while cedi orders are on. Sold-out packages are marked as sold out. |
| **Sign-in** | A one-time code sent by email, or Google. New customers complete a short profile, including their country (Nigeria or Ghana). |
| **Buying** | The in-game username entered twice to catch typos, a confirmation step where the customer picks naira or cedis (starting on their country's currency), then checkout. |
| **Checkout** | Naira orders: card or USSD through Flutterwave, or a one-time bank account for the exact amount by transfer. Cedi orders: mobile money or card through Flutterwave. |
| **Order status** | A live page that checks every few seconds: Created → Paid → Delivering → Delivered. If delivery can't go through, it explains why and shows the refund. |
| **Tracking** | Orders can be found from an emailed link without signing in. |
| **Account** | Order history, saved usernames, country and phone, data export and account deletion. |
| **Help** | How it works, FAQ, support form, and legal pages. |

While delivery is paused, a banner tells customers. They can still order and pay, and orders are sent once delivery resumes, or refunded.

### Staff console (`/admin`)

Staff sign in with a password plus an authenticator app (TOTP), with backup codes. Access is by role:

| Role | Access |
| --- | --- |
| **Admin** | Everything below |
| **Reporting** | Reports only |

| Page | Purpose |
| --- | --- |
| **Overview** | Today's figures, delivery status with Pause and Resume, float, and items needing attention |
| **Deliveries** | Live delivery state, health and game sign-in. Unconfirmed, on-hold, failed or refunded, and delivered orders, with each attempt and its screenshot. Decisions on unconfirmed sends, and Retry or Refund for orders on hold |
| **Pop-ups** (in Deliveries) | What the game showed while sending, and the rules that tell the delivery system how to close it |
| **Risk review** | Orders held by fraud and limit checks, to approve or reject and refund |
| **Orders** | Search, filter and export (CSV) every order. Full detail with payment, attempts, refunds, disputes, notes and audit trail |
| **Refunds** | Refunds in progress and chargeback disputes, with evidence upload |
| **Float** | Game Naira held in each delivery account, top-ups and counts |
| **Reconciliation** | Nightly comparison of Flutterwave's payments with ours, and resolution of differences |
| **Reports** | Daily figures by Lagos day, exportable as CSV |
| **Blocklist** | Emails, phone numbers, game usernames and IP addresses to block or watch |
| **Audit log** | Every staff and system action. Read-only |
| **Staff** | Invitations, roles, access, and two-step resets |
| **Settings** | Packages, the cedi rate, order limits for each currency, delivery behaviour, and site content |

Staff get **real-time alerts** in the console (server-sent events) and, on devices they turn them on for, **Web Push notifications**, even when the console is closed. Alerts cover:
- unconfirmed deliveries;
- delivery pausing;
- delivery stalling without a pause (the worker has gone quiet, or orders were refunded after waiting too long);
- orders held for review;
- payments to check;
- support messages;
- low float;
- reconciliation problems;
- locked staff accounts.

---

## Architecture

```
            ┌──────────────────────────────────────────────┐
 Browser ──▶│  Next.js (this repo)                         │
            │  • Server Components render every page       │
            │  • Server Actions perform every mutation     │
            │  • Signed, HTTP-only cookies hold sessions   │
            └───────────────┬──────────────────────────────┘
                            │ HTTPS · X-Frontend-Key · Bearer token
                            ▼
            ┌──────────────────────────────────────────────┐
            │  Ekocash API (separate service)              │
            │  orders · payments · delivery · float ·      │
            │  refunds · reconciliation · staff · audit    │
            └───────┬──────────────────────┬───────────────┘
                    ▼                      ▼
              Flutterwave             The game (delivery)
```

**Principles**

- **The backend is the source of truth.** The frontend stores no business data and enforces no business rule on its own. Every check in the UI is for the user's convenience; the API checks it again.
- **No secrets reach the browser.** All API calls are made on the server. The browser only ever talks to this app, and to Flutterwave's and Cloudflare's widgets.
- **Server first.** Pages are Server Components that stream in behind Suspense boundaries with matching skeletons. Client components are kept to interactive islands.
- **Cached where safe.** Public, rarely changing data (site settings, packages, delivery status) uses `"use cache"` with tags. Each mutation clears exactly the tags it affects with `updateTag`, so changes show at once.
- **Every money and delivery action is explicit.** Irreversible staff actions confirm first, and every one is written to the audit log by the backend.

---

## Technology

| Concern | Choice |
| --- | --- |
| Framework | [Next.js 16](https://nextjs.org) (App Router, Cache Components, Partial Prerendering), React 19 |
| Language | TypeScript (strict) |
| Styling | Tailwind CSS 4, shadcn/ui on Base UI primitives |
| Payments | Flutterwave (inline checkout for card, USSD and Ghana mobile money; bank transfer for naira) |
| Bot protection | Cloudflare Turnstile |
| Monitoring | Sentry (errors, traces, source maps) |
| Notifications | Server-sent events and Web Push (service worker at `/admin/sw.js`) |
| Charts | Recharts |
| Testing | Playwright end-to-end tests against a mock of the API |
| Formatting | Prettier with the Tailwind plugin |
| Package manager | pnpm |

> **Note:** this project runs a recent Next.js release whose APIs and conventions differ from older versions. Before using an unfamiliar API, read the bundled documentation in `node_modules/next/dist/docs/`.

---

## Getting started

### Prerequisites

- **Node.js** 20.9 or later
- **pnpm** 10 or later
- For full use: a running Ekocash API. Without one, use the bundled [mock API](#running-without-the-backend).

### Install

```bash
pnpm install
cp .env.example .env.local   # then fill in the values (see Configuration)
```

### Run against the API

Set `BACKEND_API_URL` and `BACKEND_API_KEY` in `.env.local`, then:

```bash
pnpm dev
```

The shop is at <http://localhost:3000>, and the staff console at <http://localhost:3000/admin>.

### Running without the backend

`e2e/mock-backend.mjs` is a small in-memory stand-in for the API. It uses the same response envelope, error codes and rules for every part the frontend uses, and it simulates automatic delivery. It is enough to work on any screen:

```bash
node e2e/mock-backend.mjs                     # API on http://localhost:3999
BACKEND_API_URL=http://localhost:3999 pnpm dev
```

The mock also serves test hooks for creating staff, paying an order, and creating paid orders with a given delivery outcome. Their documentation is at the top of the file. Its data resets whenever it restarts.

---

## Configuration

Settings come from environment variables. Locally, put them in `.env.local`, which is never committed. Variables prefixed `NEXT_PUBLIC_` are built into the browser bundle, so they must never hold secrets.

| Variable | Required | Description |
| --- | --- | --- |
| `BACKEND_API_URL` | Yes | Origin of the Ekocash API, without a path, e.g. `https://api.example.com`. `/api/v1` is added for you. |
| `BACKEND_API_KEY` | Yes | The key the API expects from this frontend in `X-Frontend-Key`. Server only. |
| `SESSION_SECRET` | Production | Secret for signing session cookies. A long random string, at least 32 bytes. |
| `SITE_URL` | Production | Public address of the site, e.g. `https://ekocash.ng`. Used for canonical and share links. |
| `NEXT_PUBLIC_FLUTTERWAVE_PUBLIC_KEY` | Yes | Flutterwave public key for the card checkout. |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Yes | Cloudflare Turnstile site key for sign-in, tracking and support forms. The API verifies the tokens. |
| `GOOGLE_AUTH_URL` | No | The API's Google sign-in start URL. The Google button only shows when this is set. |
| `NEXT_PUBLIC_SENTRY_DSN` | No | Sentry DSN. Without it, nothing is reported. |
| `SENTRY_AUTH_TOKEN` | Build only | Lets production builds upload source maps to Sentry. Set it in CI or on the host, never in the repository. |
| `MAINTENANCE_MODE` | No | `on` shows the maintenance page on every shop route. See [Operations](#operations). |

Without `SESSION_SECRET`, the app falls back to a development-only secret, and in production it refuses to start. The same goes for `SITE_URL`.

---

## Scripts

| Command | Description |
| --- | --- |
| `pnpm dev` | Development server with Turbopack |
| `pnpm build` | Production build |
| `pnpm start` | Serve the production build |
| `pnpm lint` | ESLint (Next.js core web vitals and TypeScript rules) |
| `pnpm format` | Format the whole repository with Prettier |
| `pnpm format:check` | Check formatting without writing (use in CI) |
| `pnpm test:e2e` | Playwright end-to-end tests |
| `pnpm exec tsc --noEmit` | Type-check the project |

---

## Testing

The end-to-end suite drives the real app in Chrome. It covers:
- public pages;
- customer sign-in, buying and payment;
- staff sign-in with two-step setup;
- deliveries (deciding on unconfirmed sends, retrying and refunding held orders, pop-up rules, pausing and resuming);
- risk review;
- reconciliation;
- role access;
- live staff alerts.

```bash
pnpm test:e2e
```

Locally the tests use your installed Google Chrome. In CI they use Playwright's Chromium: run `pnpm exec playwright install --with-deps chromium` first, with `CI=true` set.

- Playwright starts its own dev server on port **3100**, with its own build folder (`.next-e2e`), so it runs beside a normal `pnpm dev` without conflict.
- By default it also starts the **mock API** on port **3999**. To test against a real API instead, set `E2E_BACKEND_URL` and `E2E_BACKEND_KEY`, plus the test-hook URLs described in `e2e/helpers.ts`. Tests whose hooks aren't available are skipped.
- Tests share the mock's in-memory data, so they run one at a time.
- Failures keep a trace, a screenshot and the page state in `test-results/`. Open a trace with `pnpm exec playwright show-trace <path>`.

---

## Project structure

```
app/
  (shop)/              Public pages: home, packages, how it works, FAQ, support, legal, sign-in, tracking
  (signed-in)/         Customer pages: buying, checkout, order status, account
  admin/
    (auth)/            Staff sign-in, two-step verification, invitations
    (console)/         The staff console, one folder per page
    events/            Server-sent events proxy for live staff alerts
  api/orders/          The order status endpoint the status page polls
  maintenance/         Shown to customers while MAINTENANCE_MODE is on
components/
  ui/                  Design-system primitives (shadcn/ui on Base UI)
  layout/              Shop header, footer, banners
  admin/               Components shared across console pages
  order/ packages/     Order and package display
  common/ brand/       Shared pieces, logo and wordmark
lib/
  backend.ts           The only HTTP client for the API
  admin/               Console data access, types and rules, one module per area
  auth/                Customer sessions
  settings.ts          Site settings from the API, cached
  shop-status.ts       Live delivery status, cached briefly
hooks/                 Client hooks (order polling, countdowns, connectivity)
public/admin/sw.js     Service worker for staff push notifications
e2e/                   Playwright tests, helpers and the mock API
proxy.ts               Maintenance switch (Next.js request proxy)
```

Each route folder keeps its own `_components/`, and its server actions sit in `actions.ts` next to the page. Each data module in `lib/` gives the backend's JSON (DTOs) its own types and maps them to the types the UI uses, for example converting ISO timestamps to milliseconds.

---

## Engineering conventions

- **Formatting is automatic and enforced.** Prettier (`.prettierrc.json`) formats everything, including class order, through the Tailwind plugin. Run `pnpm format` before committing; CI should run `pnpm format:check`.
- **Comments explain why, not what.** Write them only where the code can't say it: a constraint, a non-obvious decision, or a trap.
- **Copy is product.** All customer and staff wording is plain, specific and in sentence case. No placeholder or test wording ships.
- **Types follow the API contract.** When the API changes, update the DTO type and its mapper together, and let the compiler find every caller.
- **Mutations live in Server Actions.** Each one checks the staff role or customer session first. It returns an error to show, rather than throwing, and clears only the cache tags it affects.
- **Accessibility is a requirement.** Every interactive element needs a proper label and keyboard support, and every dialog manages focus. Color is never the only signal.
- **Dependencies are vetted.** pnpm only installs releases older than the configured minimum age. Prefer an older version to adding an exception.

---

## Operations

### Maintenance mode

Set `MAINTENANCE_MODE=on` and redeploy, or restart, to show a maintenance page on every shop route. The URL stays the same. The staff console, API routes and static files keep working, so staff can operate during maintenance. Unset it to bring the shop back.

### Pausing delivery

Admins pause and resume automatic delivery from the **Overview** or **Deliveries** page. Resuming requires a written reason. The pause shows on the shop within about 15 seconds. Ordering stays open while delivery is paused, and both actions are audited.

Delivery also pauses itself after repeated failures, or when the game account needs attention. If the game asks for a CAPTCHA, the console shows a banner: a developer signs in with the backend's sign-in command, then an admin resumes delivery.

### Orders on hold

When every retry fails, the order goes on hold instead of being refunded, and admins are emailed. An admin opens **Deliveries → On hold** and retries or refunds it. Customers keep seeing the order as being delivered. The number of retries is set on the backend.

### Monitoring

Errors and performance traces go to Sentry from the browser, the server and the edge runtime. Production builds upload source maps so stack traces stay readable.

### Naira and cedis

Every amount comes from the API in minor units of the order's own currency (kobo or pesewas), whatever the field is called, and the frontend only formats it with `formatMoney()` in `lib/money.ts`: `₦6,000`, `GH₵55.00`. Amounts in different currencies are never added together: the Overview and each reconciliation run show naira and cedi totals separately. A recorded payment carries its own currency. It differs from the order's only when Flutterwave took the wrong one, possibly one we don't sell in, such as USD. The order page then shows the payment in its own currency next to the order total.

Cedi orders are on while **Settings → Limits** has a cedi rate (naira per cedi). Each package's cedi price is set by the API from that rate, and an order keeps the rate it was placed at, shown on its page in the console. Clearing the rate turns cedi orders off; a customer who was already on the confirm step is told and moved to naira. Naira and cedi orders each have their own caps and review threshold.

Phone numbers can be Nigerian (`0803 123 4567`, stored as `+2348031234567`) or Ghanaian (`024 123 4567`, stored as `+233241234567`).

### Staff notifications

Each staff member turns on push notifications per device from the console's **Notifications** dialog. On iPhone and iPad, the console must first be added to the Home Screen. The service worker groups repeated alerts of the same kind ("3 deliveries unconfirmed") and is always served fresh, so fixes reach devices at once.

---

## Security

- **Sessions:** customer and staff sessions are opaque tokens issued by the API. They are kept in signed, `HttpOnly` cookies, marked `Secure` in production. Staff cookies are scoped to `/admin` and sent only on same-site requests (`SameSite=Strict`).
- **Staff access:** staff sign-in always requires a second factor. Every console page and action checks the staff member's role on the server, and the API enforces roles again.
- **Secrets:** API keys and secrets stay on the server. Only the Flutterwave public key, the Turnstile site key and the Sentry DSN are public.
- **Customer data:** the console shows only what each role needs. Data exports and account deletion are handled by the API.
- **Bot protection:** sign-in, order tracking and support forms are protected by Turnstile.
- **Service worker:** `/admin/sw.js` is served with a restrictive Content Security Policy and is never cached.

To report a vulnerability, contact the maintainers privately rather than opening a public issue.

---

## Deployment

The app is built for [Vercel](https://vercel.com), and runs on any host that supports `next build` and `next start` on Node.js 20.9 or later.

1. Set the production variables from [Configuration](#configuration). `SESSION_SECRET` and `SITE_URL` are required, and so is `SENTRY_AUTH_TOKEN` for readable stack traces.
2. Point `BACKEND_API_URL` at the production API, and make sure the API trusts this deployment's `BACKEND_API_KEY`.
3. Use Flutterwave's and Turnstile's live keys. The test keys only work with test payments and test tokens.
4. Before each release, run `pnpm lint`, `pnpm exec tsc --noEmit`, `pnpm format:check` and `pnpm test:e2e`.

---

© Ekocash. All rights reserved. This is proprietary software; no license is granted to use, copy or distribute it.
