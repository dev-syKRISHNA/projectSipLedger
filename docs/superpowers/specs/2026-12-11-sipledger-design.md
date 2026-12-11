# SipLedger — V1 Design Specification

**Date:** 2026-12-11
**Status:** Draft awaiting approval
**Workspace:** `c:\Users\syadh\Documents\SipLedger`

---

## 1. Intent & The Why

Official Indian state government liquor price lists—starting with Kerala's KSBC / BEVCO PDF—are dense, unsearchable multi-page tables. Finding a good bottle within a budget or comparing bottle sizes means manually scrolling through hundreds of cryptic rows.

**SipLedger** turns official state-by-state government liquor price lists into an instant, filterable web app and layers three high-value experiences on top:
1. **Multi-state official catalog:** Know every bottle available in a state, its official MRP by size, and which states carry a given liquor.
2. **Grounded, contextual reviews:** Short, readable peer reviews with tasting notes and context tags (mood, company, time/occasion), clearly separating verified industry professionals (**Curators**) from everyday buyers (**Members**).
3. **Two-tier cocktail & mocktail recipe book:** Top-level featured recipes published by verified **Curators** (built for direct collaboration with bartenders, whisky makers, and liquor educators/influencers such as Chandan Mendiratta / `@mixitupwithmendi`), plus bottle-specific **Community Recipes** posted by users and ranked by simple likes.

**Business & product intent:**
- **Members-only (login-gated) from day one:** The catalog, reviews, and recipes are accessible only to logged-in users so the platform preserves value for future monetization and creator collaborations.
- **Zero-budget friendly V1:** Runs cleanly without paid object storage, paid transactional email services, paid KYC APIs, or per-row LLM parsing costs.
- **Readable architecture:** Clean, flat default Next.js App Router structure plus a living `GEMINI.md` plain-English map so the owner can understand how every part connects at a high level.

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals (Version 1)
- **Login-gated members-only access:** Only the public landing page, Sign In, and Sign Up routes are accessible without authentication. All catalog, bottle, recipe, favorite, profile, and admin pages and APIs enforce server-side authentication.
- **Simple zero-cost auth with age verification:** Email + Password sign-up/sign-in (plus optional Google OAuth ready via env vars) requiring Date of Birth (`dateOfBirth`) and legal drinking age confirmation before account activation (enforced server-side against the user's selected state's legal drinking age, e.g., 23 for Kerala, 21 default).
- **Strict three-role governance (`MEMBER`, `CURATOR`, `ADMIN`):**
  - **Member (default):** Browse/filter catalog, view state prices, manage own profile, save favorites, write/edit short reviews (with tasting notes + mood/company/time tags), post bottle-specific community recipes, and like/unlike recipes.
  - **Curator (verified pro, promoted by Admin):** All Member capabilities + verified **Curator** badge, reviews highlighted in a dedicated Curator section, publish **Top-level Featured Cocktail & Mocktail Recipes**, and manage their own public creator profile (`name`, `handle`, `bio`, optional `avatarUrl`).
  - **Admin (strictly governance only):** Does **not** author reviews or recipes on behalf of creators. Governs the platform via `/admin`: upload & diff-preview state price-list PDFs, clean up Master Bottle metadata / merge duplicate bottles, promote/revoke `CURATOR` badges, and moderate/remove abusive reviews or recipes.
- **Master Liquor vs. State Price Listing separation:**
  - `Bottle` (Master Liquor) holds canonical drink identity, category, optional curated tasting notes/occasions, aggregated community tags/ratings, and linked reviews & recipes.
  - `StateListing` holds state-specific rows imported from government PDFs (state, list type, product code, raw description, size in ml, strength/proof, MRP, previous MRP, active flag, price list date).
  - State availability for any liquor is derived automatically from its active `StateListing` records.
- **Progressive enrichment:** Every bottle imported from a state PDF is searchable immediately by state, name, category, size, strength, and MRP—even before tasting notes or occasions exist. Un-enriched bottles degrade gracefully (*"No tasting notes yet—be the first to review"*).
- **Safe, deterministic PDF import & price updates:** Pluggable state parser adapters (starting with Kerala BEVCO) parse tabular PDFs deterministically in code—never LLM-guessed prices. Imports are scoped by `(stateCode, listType)` so uploading a Beer/Wine PDF never deactivates IMFL whiskies. Dry-run preview shows price updates, new bottles, deactivated items, and flagged rows before Admin confirms. Price updates preserve all reviews, notes, and recipes and record `previousMrp` for price-change deltas.
- **Instant multi-filter catalog:** Filter by State (default Kerala), search text, budget min/max MRP, bottle size (`180ml`, `375ml`, `500ml`, `750ml`, `1000ml`), category (Whisky, Brandy, Rum, Vodka, Gin, Beer, Wine, etc.), tasting notes, and Vibe/Occasion (occasions, mood, company, time); sort by MRP (low/high), price per 100ml, rating, or name.
- **Lightweight visuals:** Clean category-based visual placeholders + optional pasted `imageUrl` / `avatarUrl`—no paid cloud file upload infrastructure in V1.

### Non-Goals (Out of V1)
- Paid subscriptions, paywalls, or payment gateways (login-gating prepares the foundation; monetization comes later).
- Alcohol sales, ordering, delivery, or live retail store stock checks.
- Government-ID KYC (Aadhaar/DigiLocker) age verification (V1 uses server-validated Date of Birth + explicit legal-age declaration).
- Cloud image upload storage (S3/R2/Vercel Blob) or transactional email sending (verification/forgot-password emails deferred until pre-launch).
- Public self-serve "Apply for Curator Badge" application workflows.
- Live PDF parsers for states beyond Kerala BEVCO in V1 (schema and parser interface are multi-state ready; additional states plug in cleanly later).
- Social feeds, DMs, comment threads on reviews/recipes, or native mobile apps.
- Batch AI-generation of tasting notes for obscure regional brands.

### Anti-Goals (Failure Conditions)
- Filtering that feels slower or clunkier than searching the original PDF.
- Re-importing an updated price list deleting, duplicating, or unlinking existing reviews, tasting notes, or recipes.
- Uploading one category PDF (e.g., Beer) accidentally deactivating other categories (e.g., IMFL Whisky).
- Unauthenticated visitors accessing catalog, bottle, or recipe data via direct URLs or API routes.
- Over-engineered, deeply nested folders that obscure how the app works.

---

## 3. Constraints

- **Zero budget:** No paid third-party SaaS dependencies required to build, test, or run V1 (free local PostgreSQL/Docker or Neon/Supabase free tier + Vercel free tier).
- **Deterministic pricing:** Official MRPs, bottle sizes, strength/proof, and product codes are parsed deterministically by code, never guessed by an LLM.
- **Compliance:** Explicit informational disclaimer (*"Official state price reference only; prices and availability are subject to local retail outlets; SipLedger does not sell or deliver alcohol"*). Age verification enforced on signup before accessing any protected route.
- **Security:** Authentication and role checks enforced server-side in middleware + every protected Server Component, Route Handler, and Server Action—never client-side only.
- **Environment:** Empty Windows workspace (`c:\Users\syadh\Documents\SipLedger`). User can download official Kerala BEVCO PDFs from the BEVCO website when testing real imports.

---

## 4. Approaches Considered & Selected

### 1. Next.js (Full-Stack App Router, TypeScript) + PostgreSQL (Prisma) + Auth.js *(Selected)*
- **Structure:** Single repository using standard Next.js App Router layout (`src/app/`, `src/components/`, `src/lib/`, `prisma/schema.prisma`, `GEMINI.md`).
- **Why selected:** SipLedger's core experience is fast relational multi-filtering across linked entities (*State + MRP budget + Bottle Size + Category + Tasting Notes + Vibe/Occasion + Rating*, plus *Community Recipes ranked by Likes*). PostgreSQL handles relational joins, constraints, and transactional upserts cleanly; Prisma keeps models readable and type-safe; Next.js middleware gates the whole app in one file; single deployment target.
- **Trade-off:** Uses SQL/PostgreSQL instead of MongoDB (explicitly accepted by the owner to avoid compromising the best technical fit).

### 2. Next.js (Full-Stack App Router) + MongoDB (Mongoose) + Auth.js *(Rejected)*
- **Trade-off:** Familiar MERN database, but combining filters across separate `Bottle`, `StateListing`, `Review`, and `RecipeLike` collections requires heavier aggregation pipelines or error-prone denormalization.

### 3. Classic Split MERN: React/Vite (`client/`) + Express (`server/`) + MongoDB *(Rejected)*
- **Trade-off:** Familiar split layout, but doubles boilerplate, deployment targets, and auth/CORS plumbing when no separate mobile app exists yet.

---

## 5. Architecture, Folder Structure & Data Model

### Clean, Flat Folder Structure
```text
SipLedger/
├── GEMINI.md                     # Plain-English project map (stack, folders, data flow, commands)
├── docs/superpowers/specs/       # Design specs
├── prisma/
│   ├── schema.prisma             # PostgreSQL schema
│   └── seed.ts                   # Kerala state record, sample bottles/prices, sample recipes, initial admin
├── src/
│   ├── middleware.ts             # Gates all non-public routes behind authentication & age verification
│   ├── app/
│   │   ├── page.tsx              # Public landing page (value prop + Sign In / Sign Up CTA)
│   │   ├── login/page.tsx        # Sign-in form
│   │   ├── signup/page.tsx       # Sign-up form (with Date of Birth + legal-age check)
│   │   ├── verify-age/page.tsx   # Age-verification onboarding gate (for OAuth signups missing DOB)
│   │   ├── (app)/                # Authenticated app layout (nav, disclaimer footer, user menu)
│   │   │   ├── catalog/          # Default logged-in home: instant multi-filter catalog
│   │   │   ├── bottles/[slug]/   # Bottle detail: state prices, Curator & Member reviews, Community recipes
│   │   │   ├── recipes/          # Two-tier Recipe Book (Top: By Curators; Below: Community Picks)
│   │   │   ├── favorites/        # Saved bottles
│   │   │   ├── settings/profile/ # Self-service profile editor (name, handle, bio, avatarUrl)
│   │   │   └── admin/            # Admin governance panel (PDF Import, Bottle Cleanup, Curator Badges, Moderation)
│   │   └── api/                  # Auth, catalog, bottles, reviews, recipes, likes, favorites, profile, admin endpoints
│   ├── components/               # Flat, focused UI components (CatalogFilters, BottleCard, ReviewCard, RecipeCard, etc.)
│   └── lib/
│       ├── db.ts                 # Prisma client singleton
│       ├── auth.ts               # Auth.js session, age check & role guard helpers
│       ├── parsers/              # Pluggable deterministic state PDF parsers (index.ts, kerala-bevco.ts)
│       ├── import-diff.ts        # Dry-run diff & transactional upsert logic for state price lists
│       ├── bottle-aggregates.ts  # Transactional rating & community tag rollup helpers
│       └── catalog-query.ts      # Shared multi-filter & price-per-100ml query builder
└── tests/                        # Unit & integration tests (parsers, import diff, age check, auth guards, filters)
```

### Core PostgreSQL Schema (Prisma Entities)

- **`User`**:
  - `id`, `name`, `email` (unique), `passwordHash?`, `handle?` (unique), `bio?`, `avatarUrl?`
  - `role`: enum `MEMBER | CURATOR | ADMIN` (default `MEMBER`)
  - `dateOfBirth` (`DateTime?`), `homeStateCode` (`String`, default `"KL"`), `ageVerifiedAt` (`DateTime?`)
  - `createdAt`, `updatedAt`
- **`State`**:
  - `code` (PK, e.g., `"KL"`), `name` (`"Kerala"`), `authorityName` (`"KSBC / BEVCO"`), `legalDrinkingAge` (`Int`, e.g., `23`), `lastImportedAt` (`DateTime?`)
- **`Bottle` (Master Liquor)**:
  - `id`, `slug` (unique), `name`, `normalizedName` (indexed), `category` (enum: `WHISKY | BRANDY | RUM | VODKA | GIN | BEER | WINE | LIQUEUR | OTHER`), `subCategory?`, `description?`, `imageUrl?`
  - Curated (Admin-editable) metadata: `curatedTastingNotes` (`String[]`), `curatedOccasions` (`String[]`)
  - Cached community aggregates *(our call — updated transactionally on review writes for instant catalog filtering/sorting)*:
    - `communityTastingNotes` (`String[]`), `communityMoodTags` (`String[]`), `communityCompanyTags` (`String[]`), `communityTimeTags` (`String[]`)
    - `avgRating` (`Float?`), `reviewCount` (`Int`, default `0`), `curatorReviewCount` (`Int`, default `0`)
  - `createdAt`, `updatedAt`
- **`StateListing`**:
  - `id`, `bottleId` (FK → `Bottle`), `stateCode` (FK → `State`)
  - `listType`: enum `IMFL | BEER_WINE | FMFL | ALL` *(our call — scopes PDF import diffs so separate BEVCO PDFs never deactivate other categories)*
  - `productCode` (`String`), `rawDescription` (`String`), `sizeMl` (`Int`), `strengthProof` (`Float?`), `mrp` (`Int`, INR), `previousMrp` (`Int?`), `isActive` (`Boolean`, default `true`), `priceListDate` (`DateTime?`), `updatedAt`
  - Unique constraint: `(stateCode, productCode)`
  - Indexes on `(stateCode, isActive, mrp)`, `(stateCode, listType, isActive)`, `(bottleId, stateCode)`
- **`Review`**:
  - `id`, `bottleId` (FK → `Bottle`), `userId` (FK → `User`)
  - `rating` (`Int`, 1–5), `body` (`String`, short grounded review)
  - `tastingNotes` (`String[]`), `moodTags` (`String[]`), `companyTags` (`String[]`), `timeTags` (`String[]`)
  - `createdAt`, `updatedAt`
  - Unique constraint: `(bottleId, userId)` (1 review per user per bottle, editable)
- **`Recipe`**:
  - `id`, `title`, `slug` (unique)
  - `drinkType`: enum `COCKTAIL | MOCKTAIL`
  - `tier`: enum `CURATOR_FEATURED | COMMUNITY` (enforced server-side: only `CURATOR` users can create `CURATOR_FEATURED`)
  - `bottleId?` (FK → `Bottle`; required for `COMMUNITY`, optional for `CURATOR_FEATURED`—especially mocktails)
  - `authorId` (FK → `User`)
  - `summary`, `ingredients` (`Json` array of `{ name, amount, isHomeMixer }`), `steps` (`String[]`), `homeMixers` (`String[]`), `prepMinutes?`, `imageUrl?`
  - `likeCount` (`Int`, default `0`, updated transactionally with `RecipeLike`)
  - `createdAt`, `updatedAt`
- **`RecipeLike`**: composite PK `(userId, recipeId)`, `createdAt`
- **`FavoriteBottle`**: composite PK `(userId, bottleId)`, `createdAt`
- **`ImportLog`**: `id`, `stateCode`, `listType`, `fileName`, `uploadedById`, `createdCount`, `updatedCount`, `deactivatedCount`, `flaggedCount`, `createdAt`

---

## 6. Key Flows & Screen Sketches

### 1. Public Landing (`/`) & Auth (`/login`, `/signup`, `/verify-age`)
- Public landing explains SipLedger in 3 crisp points (Official State Prices, Curator + Member Notes, Practical Recipes) with Sign In / Join Free CTAs.
- Sign Up collects `Name`, `Email`, `Password`, `Date of Birth`, `Home State` (default Kerala), and legal drinking age checkbox. Server validates age ≥ state's legal drinking age before allowing account creation.
- Any unauthenticated request to `/catalog`, `/bottles/*`, `/recipes`, `/favorites`, `/settings/*`, `/admin`, or protected `/api/*` redirects to `/login` (or returns `401` on API).

### 2. Instant Catalog (`/catalog` — Default Logged-In Home)
```text
+-------------------------------------------------------------------+
| SipLedger   [Catalog] [Recipes] [Favorites]     [Profile] [Admin*]|
+-------------------------------------------------------------------+
| State: [Kerala (BEVCO) v]  [ Search bottle name...              ] |
| Budget: [₹200]--[₹1500]  Size: [180][375][500][750][1L]           |
| Type: [All][Whisky][Brandy][Rum][Gin][Vodka][Beer][Wine]          |
| Notes: [Smoky][Sweet][Smooth]...  Vibe: [Weekend][Party][Solo]... |
| Sort: [Price: Low to High v]                    Showing 142 items |
+-------------------------------------------------------------------+
| +---------------------------+  +---------------------------+      |
| | [Category Icon]  WHISKY   |  | [Category Icon]  RUM      |      |
| | Jameson Irish Whiskey     |  | Old Monk XXX Rum          |      |
| | ₹2,150 · 750ml (₹287/100ml|  | ₹640 · 750ml (₹85/100ml)  |      |
| | ★ 4.6 (18) · Curator Noted|  | ★ 4.4 (52) · ↓ ₹20        |      |
| | Available: [KL]           |  | Available: [KL]           |      |
| +---------------------------+  +---------------------------+      |
+-------------------------------------------------------------------+
```
- **Tag filtering behavior *(our call)*:** Filtering by **Tasting Notes** matches either `curatedTastingNotes` or `communityTastingNotes`. Filtering by **Vibe / Occasion** searches across `curatedOccasions` plus `communityMoodTags`, `communityCompanyTags`, and `communityTimeTags` (grouped cleanly in the filter UI).

### 3. Bottle Detail (`/bottles/[slug]`)
- Header with bottle name, category, available-state badges, favorite toggle, and clean category graphic (or optional `imageUrl`).
- **Official Prices Table** grouped by state and bottle size (`180ml`, `375ml`, `500ml`, `750ml`, `1000ml`), showing official MRP, price per 100ml, proof/strength, last-updated date, and price change badge (`↓ ₹X` / `↑ ₹X`) when `previousMrp` differs.
- **Tasting Notes & Vibe:** Admin-curated & Curator-reported notes first, followed by community consensus tags; un-enriched bottles display *"No tasting notes yet—be the first to review."*
- **Reviews:**
  - **By Curators** section pinned at the top with verified **Curator** badge + creator handle.
  - **By Members** section below.
  - Inline **"Write / Edit Your Review"** form (1–5 stars, short text, pick/add tasting notes + mood/company/time tags).
- **Community Recipes for this Bottle:** Ranked by `likeCount` descending, with one-click toggleable Like button and inline **"Post a Recipe for this Bottle"** form.

### 4. Two-Tier Recipe Book (`/recipes`)
- Filter bar: **Cocktails / Mocktails**, **Everyday Home Mixers** (Coke, Ginger Ale, Soda, Lime, Coffee, Orange Juice, etc.), and **Base Spirit**.
- **Top Section — By Curators:** Featured cocktails & mocktails published directly by verified `CURATOR` accounts (with Curator badge, handle, linked bottle if cocktail). Verified `CURATOR` users see a **"Publish Curator Recipe"** button; Admins do not post here.
- **Lower Section — Community Picks:** Highest-liked bottle-specific recipes across the community, each linking back to its bottle page.

### 5. Self-Service Profile (`/settings/profile`)
- Allows Members and Curators to edit `name`, `handle` (e.g., `@mixitupwithmendi`), short `bio`, and optional pasted `avatarUrl`, and shows their current role badge.

### 6. Admin Governance Panel (`/admin` — `ADMIN` Role Only)
- **Tab 1 — Import State Price List:** Select `State` (`Kerala - BEVCO`) + `List Type` (`IMFL`, `BEER_WINE`, `FMFL`, `ALL`), upload PDF → runs deterministic parser & dry-run diff → displays counts & preview table (`Price Updates`, `New Bottles`, `Marked Unavailable`, `Flagged Rows`) → click **Confirm Import** to execute transactionally and log to `ImportLog`.
- **Tab 2 — Master Bottle Cleanup:** Search bottles, edit clean display name, category, `curatedTastingNotes`, `curatedOccasions`, optional `imageUrl`, and merge duplicate Master Bottles (re-pointing all `StateListing`, `Review`, `Recipe`, and `FavoriteBottle` rows safely).
- **Tab 3 — Curator Badges & Moderation:** Search users to promote/revoke `CURATOR` role in one click; moderate/delete flagged or spam reviews and recipes.

---

## 7. Calls Made by Designer (For Owner Review)

1. **List-type scoped PDF imports (`IMFL | BEER_WINE | FMFL | ALL`):** Prevents uploading one Kerala BEVCO category PDF from accidentally marking bottles in another category unavailable.
2. **Cached community tag & rating rollups on `Bottle`:** Keeps `/catalog` filtering and sorting fast in SQL while combining Admin-curated tags and user-submitted review tags cleanly.
3. **Auth.js v5 with Email/Password + optional Google OAuth, no email-sending service in V1:** Keeps V1 zero-cost while enforcing server-side DOB age verification on signup (and via `/verify-age` for Google signups); transactional email verification/reset can be added cleanly before public launch.
4. **Self-service profile screen (`/settings/profile`):** Lets Curators and Members set their own `@handle`, `bio`, and optional `avatarUrl` since Admin strictly governs rather than authoring creator content.
5. **Starter Kerala seed dataset alongside the real `kerala-bevco` PDF parser:** Lets you test the entire app end-to-end immediately, then verify/refine the parser directly against the downloaded Kerala BEVCO PDF.

---

## 8. Left to the Builder

- Exact visual design system (palette, typography, dark/light polish, responsive mobile-first layouts following Modern Web Guidance).
- Exact Node PDF text/table extraction library verified against the real Kerala BEVCO PDF text structure.
- Initial curated starter lists of tasting notes, mood tags, company tags, time tags, and everyday home mixers (easy to expand in one config file).
- Local PostgreSQL setup instructions (Docker Compose and/or free Neon/Supabase `.env.example`).
- Pagination implementation for large catalog result sets.
