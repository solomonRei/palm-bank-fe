# Palm Transactions — Web console

Back-office console for the training project [palm-bank-be](https://github.com/solomonRei/palm-bank-be): orders (journal / ACH),
client accounts, portfolios, market, rebalancing, alerts, and limit policies.

Built on the open-source template [shadcn-admin](https://github.com/satnaing/shadcn-admin) (MIT):
React 19 · Vite · TypeScript · Tailwind CSS 4 · shadcn/ui (Radix) · TanStack Router / Query / Table · Recharts.
From the template we kept the shell (sidebar, header, ⌘K command menu, themes, RTL, appearance settings),
the tables, and the UI components. The demo pages are replaced with Palm screens.

## Screens

| Section | Service | What it does |
|---|---|---|
| **Dashboard** | all | KPIs, orders by status and type, market ticker (last vs EOD), latest orders, and open alerts |
| **Orders** | Eligibility | table with filters; create journal / ACH with a rules **dry run**; order card: lifecycle, status history, rejection reasons, document requirement override (HO), approve (HO, four-eyes) → submit (Idempotency-Key) → cancel, ledger postings |
| **Accounts** | IAM + EsPortfolio | holdings (LAST / EOD), allocation, cash / withdrawable / holds; activity; banks (linking, micro-deposits, verify); money-movement flags (HO); owners and profile; SLOA / LOA / IRA documents with ADA review; FA accounts |
| **Market** | EsPortfolio | quotes with sparklines, session, end-of-day close; daily bar chart (close / adj. close, volume) |
| **Rebalancing** | EsPortfolio | account model, drift from targets with tolerance bands, trade preview, execution, evaluation history |
| **Alerts** | AlertService | live stream over SSE (toasts + counter), filters, deliveries per channel, acknowledge |
| **Policies** | Eligibility | limit catalog, overrides by layer (account → registration → account type → global → code), effective values for an account |
| **Audit trail** | Eligibility | check statistics and event log |

There is no login, same as in the backend. In the sidebar footer you pick the IAM **user** (default `ho-helen`)
and, if needed, the user they act on behalf of (impersonation). Details below.

## Roles, impersonation, and documents

### Roles

| Role | Who | What they see and can do |
|---|---|---|
| `HO` — Home Office | `ho-helen`, `ho-victor` | all accounts and orders; approve orders, ADA review of documents, document requirement overrides, account money-movement flags, limit policies |
| `FA` — Financial Advisor | `fa-anna` (supervisor `ho-helen`), `fa-boris` (supervisor `ho-victor`) | only the accounts they manage (`advisor` on the account); creates orders and uploads documents for them |
| `CLIENT` | `client-a` … `client-d` (each linked to a party) | only the accounts of their own party |

The backend filters visibility (`GET /api/iam/accounts` and `GET /api/orders` are already scoped to the effective user).
The UI hides or disables (with a hint) actions the effective user cannot perform, but the backend has the final say
(`403 HO_REQUIRED`, `403 ACCOUNT_ACCESS_DENIED`, `403 APPROVER_NOT_AUTHORIZED`, `409 FOUR_EYES_VIOLATION`).
Approve: HO only, and neither the order author nor the user who created it through impersonation.

### Impersonation

The "Impersonate…" item in the user switcher and in the ⌘K menu shows `GET /api/iam/users/{me}/impersonable`:
HO can act on behalf of any FA or CLIENT, FA on behalf of the clients of their accounts, CLIENT on behalf of no one.
Before starting, the UI checks `GET /api/iam/users/{me}/impersonation/{target}` (`403 IMPERSONATION_DENIED` means denied).
While impersonation is active, a yellow banner sits above the page: "You (ho-helen) are acting as client-a · Stop".
UI permissions are computed for the **effective** user (the one being acted for). Changing the signed-in
user resets impersonation. On any change, the React Query cache is cleared and data is refetched.
An order created through impersonation stores `impersonatedBy`. The order card shows "created by X (impersonated by Y)".

### Request headers

`src/lib/api/client.ts` adds to **every** request:

| Header | Value |
|---|---|
| `X-User` | the signed-in (real) user |
| `X-Impersonate` | the user being acted for; only during impersonation |
| `X-Correlation-Id` | a new `crypto.randomUUID()` per request; the server returns it in the response |

The API error toast shows a short id (the first 8 characters), for example `… · ref 1a2b3c4d`. Use it
to find the request in the service logs. The `createdBy` / `approvedBy` / `updatedBy` / `canceledBy` body fields
are still sent (the effective user). The backend uses them as a fallback.
The alert SSE stream (`EventSource`) cannot send headers and goes without them.

### Documents and ADA

Account documents (LOA, SLOA, IRA_DISTRIBUTION_FORM) are uploaded on the **Accounts → Documents** tab
by any user with access to the account. They go through ADA (Account Document Approval):

| Status | Meaning |
|---|---|
| `ADA_PENDING` | uploaded, awaiting HO review (ignored by rules) |
| `ADA_APPROVED` | approved by HO; rules accept it |
| `ADA_REJECTED` | rejected by HO (comment required) |
| `ADA_EXPIRED` | expired |
| `USED` | one-time LOA consumed by an order |
| `REVOKED` | revoked |

### Document requirement override

If an order lacks a document, eligibility returns `INELIGIBLE` with reason `DOCUMENT_REQUIRED`
(the message starts with the condition code, for example `LOA_REQUIRED: …`). The Eligibility panel on the order card has
a "Required documents" section with the status of each requirement: `MISSING`, `PENDING_ADA` (with a link to the
account's documents tab), or `OVERRIDDEN`. HO can waive a requirement for a specific order with a mandatory reason
(`POST /api/orders/{id}/document-overrides`) or restore it (`DELETE …/document-overrides/{overrideId}`).
After an override, the order is rechecked and the requirement becomes a `DOCUMENT_OVERRIDDEN` warning.

## Languages

The interface supports three languages: **English**, **Română**, **Русский**. The switcher is in the header (EN / RO / RU),
in the ⌘K menu, and on the *Settings → Language* page. The choice is stored in localStorage. On the first visit, the
browser language is used. Numbers, amounts, dates, and "5 min ago" are formatted with `Intl` in the language's locale
(`en-US`, `ro-RO`, `ru-RU`). Texts from the services (rule rejection reasons, alert messages, audit)
come from the backend and stay in English.

How it works (`src/i18n`): a small typed wrapper with no external libraries.

```ts
export const orders = defineMessages({
  en: { title: 'Orders', rulesChecked: (n: number) => `${n} rules checked` },
  ro: { title: 'Ordine', rulesChecked: (n) => `${n} reguli verificate` },
  ru: { title: 'Заказы', rulesChecked: (n) => `Проверено правил: ${n}` },
})
const t = useMessages(orders)   // t.title, t.rulesChecked(21)
```

The English dictionary is the reference. If `ro` or `ru` is missing a key, or a function has different parameters,
TypeScript will not compile. Backend enum values (statuses, account and order types, roles…) are translated by
`enumLabel()` from `src/i18n/common.ts`.

## Running

You need Node.js 22+ and npm. First start the backend (requires Docker):

```bash
cd ../palm-transactions && docker compose up -d && ./scripts/seed-stocks.sh
```

### Dev

```bash
npm install
npm run dev        # http://localhost:5173
```

Vite proxies requests, so the backend does not need CORS:

| Prefix | Service |
|---|---|
| `/api/iam` | IAM `:8081` |
| `/api/portfolio` | EsPortfolio `:8082` |
| `/api/alerts` | AlertService `:8084` |
| `/api/*` (everything else) | EligibilityService `:8083` |

Override the addresses with the `IAM_URL`, `PORTFOLIO_URL`, `ALERTS_URL`, `ELIGIBILITY_URL` variables.

### Docker

```bash
docker compose up -d --build   # http://localhost:3000
```

Image: build on `node:22-alpine` → static files in `nginx:1.27-alpine`. The same routing is done by
[`nginx/default.conf.template`](nginx/default.conf.template) (SSE without buffering). Upstreams are set
with the `IAM_UPSTREAM`, `PORTFOLIO_UPSTREAM`, `ELIGIBILITY_UPSTREAM`, `ALERTS_UPSTREAM` variables
(default `host.docker.internal:808x`).

### Checks

```bash
npm run build      # TypeScript + production build
npm run lint
npm test           # Vitest in a headless browser (once: npm run test:browser:install)
```

## Clock and business window

EsPortfolio executes transfers only during broker business hours: Mon–Fri excluding NYSE holidays, 09:30–16:00 New York time.
To demo this without waiting, the header has a clock switcher ([`demo-clock.tsx`](src/components/demo-clock.tsx)):

- the indicator shows the service time and the window state: green "open", red "closed"
  with the time of the next opening;
- (HO only) the presets *Real time, Weekend, After cutoff, Before cutoff, Holiday, Midday, Next open* shift the
  EsPortfolio clock (`PUT /api/portfolio/demo-clock`); a shifted clock is highlighted in amber;
- display time zone selection: local, New York, Chișinău, UTC. All interface dates are formatted in it.

An order submitted while the window is closed stays in `PROCESSING` with reason `AWAITING_BUSINESS_HOURS`
(shown in gray; it is not an error) and executes when the window opens. At the review step, the order wizard warns
about the wait and shows the expected execution time.

## Structure

```
src/
  lib/api/          types.ts — service contracts; client.ts — axios; hooks.ts — TanStack Query
  i18n/             index.ts — languages and useMessages; common.ts — shared strings and enums; messages/ — page dictionaries
  stores/           session-store.ts — signed-in user and impersonation (localStorage)
  context/          alert-stream-provider.tsx — SSE subscription to alerts
  components/       app-header, status-badge, stat-card, data-table, pickers, ui (shadcn)
  features/         dashboard, orders, accounts, market, rebalance, alerts, policies, audit, settings
  routes/           TanStack Router file-based routes
```

## Sandbox tips

- ACH: amount cents `.01 / .02 / .03 / .04 / .10` make the bank return the transfer with code R01 / R02 / R03 / R04 / R10.
- Bank linking: the "Peek sandbox amounts" button fills in the micro-deposit amounts.
- All data is fictional.

## License

MIT. Based on [shadcn-admin](https://github.com/satnaing/shadcn-admin) © 2024 Sat Naing — see [LICENSE](LICENSE).
