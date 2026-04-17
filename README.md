# PromptUI

AI-powered prompts for recreating mobile and web app UIs. Browse a curated library of app screenshots and get one-shot AI prompts optimized for v0, Claude CLI, Cursor, React Native, and SwiftUI.

## Tech Stack

- **Framework:** Next.js 16.1 (App Router, React 19, TypeScript strict mode)
- **Database:** PostgreSQL + Drizzle ORM 0.41
- **Auth:** better-auth 1.2 (email/password, Google OAuth, GitHub OAuth)
- **Payments:** Lemon Squeezy (checkout, webhooks, customer portal)
- **UI:** Tailwind CSS 4, shadcn/ui (Radix primitives), lucide-react icons
- **Email:** Postmark + React Email
- **Rate limiting:** Upstash Redis (`@upstash/ratelimit` sliding window) with in-memory fallback for local dev
- **Validation:** Zod
- **Tests:** Vitest 4 (node environment)

## Features

- Browse iOS and Web app screenshots in a responsive grid
- App detail pages with screens, UI elements, and user flows
- Taxonomy filtering (categories, screen patterns, UI elements)
- Screen detail with prev/next navigation
- AI prompts per screen (Pro only): v0, Claude CLI, Cursor, React Native, Swift
- Email + OAuth signup (Google, GitHub)
- Save screens and organize them into public or private collections
- Community: browse public collections
- LemonSqueezy checkout + customer portal + webhook-driven subscription state
- Dark-first theme via `next-themes`

## Project Structure

```
src/
├── app/
│   ├── (public)/                       # Public routes
│   │   ├── discover/apps/[platform]/[sort]/
│   │   ├── apps/[slug]/[versionId]/{screens,ui-elements,flows}/
│   │   ├── screens/[screenId]/
│   │   ├── flows/[flowId]/
│   │   ├── search/apps/[platform]/
│   │   ├── community/[type]/[filter]/
│   │   └── pricing/
│   ├── (auth)/                         # Layout-gated (redirects unauthenticated)
│   │   ├── account/
│   │   └── saved/[type]/screens/
│   ├── auth/{login,signup}/            # Public auth pages
│   ├── actions/                        # Server actions (screens, collections)
│   ├── api/
│   │   ├── auth/[...all]/              # better-auth handler
│   │   ├── prompts/[screenId]/         # GET, Pro-gated
│   │   ├── checkout/                   # POST, auth + CSRF
│   │   ├── billing-portal/             # POST, auth
│   │   └── webhooks/lemonsqueezy/      # POST, HMAC + Redis dedup
│   ├── layout.tsx
│   ├── error.tsx / global-error.tsx / not-found.tsx
│   ├── robots.ts / sitemap.ts
│   └── page.tsx                        # /, redirects to /discover/apps/ios/latest
├── components/
│   ├── ui/                             # shadcn/ui primitives
│   ├── layout/                         # Header
│   ├── apps/ screens/ flows/ filters/ pricing/ shared/
│   └── providers.tsx
├── db/
│   ├── schema/                         # Drizzle schema (apps, users, auth)
│   └── index.ts                        # Pool + drizzle instance (globalThis-cached)
├── lib/
│   ├── auth/                           # better-auth config + cached server helpers
│   ├── queries/                        # Shared Drizzle queries (request-scoped cache)
│   ├── validations/                    # Zod schemas for user inputs
│   ├── email/                          # Postmark + React Email templates
│   ├── lemonsqueezy/                   # Checkout + portal
│   ├── env.ts                          # Zod-validated environment
│   ├── rate-limit.ts                   # Upstash + in-memory fallback
│   ├── request-origin.ts               # Same-origin (CSRF) check
│   ├── subscription.ts                 # checkIsPro + LS status → tier
│   ├── logger.ts                       # JSON structured logger
│   ├── constants.ts                    # Pagination, limits, taxonomy
│   └── utils.ts                        # cn, validatePlatform, isUuid
├── middleware.ts                       # Edge cookie-presence route gating
└── types/                              # Shared runtime types
```

## Prerequisites

- Node.js 20+
- PostgreSQL 15+ (or Docker Compose — see `docker-compose.yml`)

## Environment Variables

Copy `.env.example` to `.env.local` and fill in the required values. See `src/lib/env.ts` for the full schema.

| Variable | Required | Notes |
|----------|:---:|---|
| `DATABASE_URL` | yes | Postgres connection string |
| `BETTER_AUTH_SECRET` | yes | At least 32 characters; signs session cookies |
| `BETTER_AUTH_URL` | no | Defaults to `NEXT_PUBLIC_APP_URL` |
| `NEXT_PUBLIC_APP_URL` | no | Used by metadata, CSRF origin check, trusted-origins |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | no | Enables Google OAuth if both set |
| `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET` | no | Enables GitHub OAuth if both set |
| `POSTMARK_API_TOKEN` | no | Enables email sending; requires `EMAIL_FROM` |
| `EMAIL_FROM` | conditional | Required if `POSTMARK_API_TOKEN` is set |
| `LEMONSQUEEZY_API_KEY` | no | Enables checkout; requires `LEMONSQUEEZY_WEBHOOK_SECRET`, `LEMONSQUEEZY_STORE_ID`, `LEMONSQUEEZY_VARIANT_ID` |
| `LEMONSQUEEZY_WEBHOOK_SECRET` | conditional | Required with `LEMONSQUEEZY_API_KEY` |
| `LEMONSQUEEZY_STORE_ID` / `LEMONSQUEEZY_VARIANT_ID` | conditional | Required with `LEMONSQUEEZY_API_KEY` |
| `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` | prod-recommended | Durable rate limits + webhook dedup; falls back to in-memory in dev |

Env validation runs on import. In production, a schema failure throws; in dev it logs to stderr and continues.

## Setup

```bash
npm install

# Start Postgres
docker compose up -d

# Push schema to database
npm run db:push

# (optional) seed sample data
npm run db:seed

# Start dev server
npm run dev
```

## Scripts

| Script | Purpose |
|---|---|
| `npm run dev` | Next.js dev server |
| `npm run build` | Production build |
| `npm run start` | Run production build |
| `npm run lint` | ESLint |
| `npm test` | Run Vitest suite once |
| `npm run test:watch` | Vitest in watch mode |
| `npm run db:generate` | Generate migration files from schema |
| `npm run db:migrate` | Run migrations |
| `npm run db:push` | Push schema directly (dev) |
| `npm run db:studio` | Open Drizzle Studio |
| `npm run db:seed` | Seed the database |
| `npm run email:dev` | React Email template preview server |

## Routes

| Route | Description |
|-------|-------------|
| `/discover/apps/ios/latest` | iOS apps (default landing) |
| `/discover/apps/web/latest` | Web apps browse |
| `/apps/{slug}/{version}/screens` | App detail — screens |
| `/apps/{slug}/{version}/ui-elements` | App detail — UI elements |
| `/apps/{slug}/{version}/flows` | App detail — user flows |
| `/screens/{id}` | Screen detail with prev/next navigation |
| `/flows/{id}` | Flow detail |
| `/search/apps/{platform}` | Search with filters |
| `/community/{type}/{filter}` | Public collections |
| `/saved/{type}/screens` | Signed-in user's saved screens |
| `/account` | Account & subscription management |
| `/pricing` | Pricing page |

## API

| Endpoint | Method | Auth | Notes |
|---|---|---|---|
| `/api/auth/[...all]` | `*` | — | better-auth handler |
| `/api/prompts/{screenId}` | GET | session + Pro tier | Rate limited (30/min/user) |
| `/api/checkout` | POST | session | CSRF same-origin check + rate limit (5/min/user) |
| `/api/billing-portal` | POST | session | Requires existing LemonSqueezy customer ID |
| `/api/webhooks/lemonsqueezy` | POST | HMAC-SHA256 signature | Redis-backed dedup (24h TTL) |

## Architecture Notes

- **Server Components** for data fetching; client boundaries are pushed to leaves (pagination, toggles, search form, dropdowns).
- **React.cache** deduplicates the session + user-profile lookup across a single request — the Header and `/account` page share one DB round trip.
- **Server actions** for mutations (save/rate/collections); all validate input with Zod, verify auth, and are rate-limited.
- **Atomic quota enforcement**: "at most N" constraints (free-tier saves, collections per user, screens per collection) use single-statement `INSERT...SELECT` conditional on a subquery count, so concurrent requests can't exceed quota.
- **Webhook safety**: HMAC-SHA256 signature verification, Redis-backed idempotency via `webhook_id`, and defensive payload typing. Malformed JSON returns 400 (not 500) so LemonSqueezy stops retrying.
- **CSP**: Default-src self; LemonSqueezy whitelisted for checkout + frames. `'unsafe-inline'` + `'unsafe-eval'` in `script-src` are required by Next.js dev; tightening these in production requires per-request nonces (follow-up).
- **Connection pooling**: `pg.Pool` with `max: 3` (serverless-friendly) and `globalThis` caching to survive HMR.

## Testing

Vitest runs in the `node` environment. Tests live next to the code they cover
as `*.test.ts`. The suite is deterministic (no network, no real timers) — all
external calls are mocked at the boundary. See `src/__tests__/setup.ts` for
the global setup (fake env).

```bash
npm test            # one-shot
npm run test:watch  # watch mode
```
