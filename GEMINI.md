# SipLedger — Project Map (`GEMINI.md`)

**SipLedger** is a login-gated, multi-state official liquor price reference, grounded Member & Curator tasting ledger, and two-tier cocktail & mocktail recipe book (starting with Kerala KSBC / BEVCO).

---

## Tech Stack

- **Framework:** Next.js 16 (App Router, TypeScript) + React 19
- **Styling:** Tailwind CSS v4 (`@tailwindcss/postcss`, `@import "tailwindcss";` in `src/app/globals.css`)
- **Database & ORM:** PostgreSQL + Prisma 7 (`prisma.config.ts`, `prisma-client` generator outputting to `src/generated/prisma`, `@prisma/adapter-pg` + `pg`)
- **Authentication:** Auth.js v5 (`next-auth@beta`, `bcryptjs`) with split Edge/Node config and server-side age verification
- **Validation & PDF Parsing:** `zod`, `unpdf` (deterministic row extraction — never LLM-guessed prices)
- **Icons & Testing:** `lucide-react`, Vitest (`tests/`)

---

## Top-Level Folders

- `docs/superpowers/specs/` — Approved V1 design specification
- `docs/superpowers/plans/` — Step-by-step V1 implementation plan
- `prisma/` — PostgreSQL schema (`schema.prisma`), pure seed dataset (`seed-data.ts`), and idempotent seed runner (`seed.ts`)
- `src/` — Next.js App Router source code
  - `src/app/` — App Router pages, layouts, and API Route Handlers (`src/app/api/`)
  - `src/components/` — Flat, focused UI components (filters, cards, forms, admin tabs) *(added as UI tasks progress)*
  - `src/lib/` — Shared server/domain helpers (`db.ts`, `taxonomy.ts`, `url-safety.ts`, plus planned auth, age, catalog, aggregate, recipe, profile, parser, import-diff, and merge modules)
  - `src/generated/prisma/` — Git-ignored Prisma 7 generated client (created by `npm run db:generate`)
- `tests/` — Vitest unit and integration tests

---

## Planned `src/` Modules & High-Level Data Flow

1. **Access & Age Gate (`src/auth.config.ts`, `src/auth.ts`, `src/lib/auth.ts`, `src/lib/age.ts`, `src/proxy.ts`):**
   - Only `/`, `/login`, `/signup`, `/verify-age`, and `/api/auth/*` are public.
   - Sign-up validates `dateOfBirth` against the selected `State.legalDrinkingAge` (Kerala `KL` = `23`, fallback `21`).
   - Protected pages redirect unauthenticated visitors to `/login` (or `/verify-age` if missing DOB verification); protected `/api/*` routes return `401`/`403`.
2. **Master Bottle vs. State Price Listing (`prisma/schema.prisma`, `src/lib/parsers/`, `src/lib/import-diff.ts`):**
   - `Bottle` stores canonical identity, category, curated notes/occasions, and cached community rating/tag rollups.
   - `StateListing` stores state-specific official prices (`stateCode`, `listType`, `productCode`, `sizeMl`, `strengthProof`, `mrp`, `previousMrp`, `isActive`).
   - PDF imports are scoped by `(stateCode, listType)` (`IMFL`, `BEER_WINE`, `FMFL`, `ALL`) with dry-run diff previews before transactional upsert so uploading one category list never deactivates another, and price updates never disturb reviews or recipes.
3. **Catalog, Reviews & Recipes (`src/lib/catalog-query.ts`, `src/lib/bottle-aggregates.ts`, `src/lib/recipes.ts`):**
   - `/catalog` queries active `StateListing` + `Bottle` records with budget, size, category, tasting note, and vibe/occasion filters plus deterministic MRP / per-100ml sorting.
   - Reviews (`Review`) update `Bottle` aggregate rating & community tag arrays transactionally.
   - Recipes (`Recipe`) split into **By Curators** (`CURATOR_FEATURED`, optional bottle link for mocktails) and **Community Picks** (`COMMUNITY`, bottle-linked, ranked by `RecipeLike` count).

---

## Role Governance Rules (`UserRole`)

- **`MEMBER` (default):** Browse catalog, view state prices, manage own profile, favorite bottles, write/edit own reviews (1 per bottle), post bottle-specific `COMMUNITY` recipes, and like/unlike recipes.
- **`CURATOR` (promoted by Admin):** All `MEMBER` permissions + verified Curator badge, reviews pinned in the Curator section, and permission to publish `CURATOR_FEATURED` cocktails and mocktails.
- **`ADMIN` (strict governance only):** Uploads/confirms state price list PDFs, cleans up or merges duplicate `Bottle` records (`src/lib/admin-merge.ts`), promotes/revokes `CURATOR` badges, and moderates reviews/recipes. **`ADMIN` must never author reviews or recipes (`403`).**

---

## Demo Seed Accounts (`npm run db:seed`)

- `admin@sipledger.local` (`ADMIN`, password `Admin@1234`)
- `curator@sipledger.local` (`CURATOR`, `@mixitupwithmendi`, password `Curator@1234`)
- `member@sipledger.local` (`MEMBER`, `@arjunnair`, password `Member@1234`)
- `meera@sipledger.local` (`MEMBER`, `@meeramenon`, password `Member@1234`)

---

## Common Commands (`npm` on Windows)

- `npm install` — Install dependencies
- `npm run db:generate` — Generate Prisma 7 client into `src/generated/prisma/`
- `npm run db:push` — Push Prisma schema to PostgreSQL
- `npm run db:migrate` — Create and apply a Prisma migration in development
- `npm run db:seed` — Seed Kerala (`KL`), demo accounts, bottles, prices, reviews, and recipes
- `npm run dev` — Start Next.js development server
- `npm run build` — Production Next.js build
- `npm run lint` — Run ESLint
- `npm test` — Run Vitest test suite once
- `npm run test:watch` — Run Vitest in watch mode

---

## Compliance Copy

> Official state price reference only; prices and availability are subject to local retail outlets; SipLedger does not sell or deliver alcohol.
