# SipLedger V1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build SipLedger V1—a login-gated, multi-state official liquor price catalog (starting with Kerala BEVCO), contextual Member & Curator review system, two-tier cocktail/mocktail recipe book, and Admin PDF-import governance panel.

**Architecture:** Single Next.js 16 (App Router, TypeScript) application backed by PostgreSQL via Prisma 7 (`@prisma/adapter-pg`), Auth.js v5 split config (`src/auth.config.ts` + `src/auth.ts` + `src/proxy.ts`), and a pluggable deterministic PDF table parser (`unpdf`) wired to a list-scoped dry-run diff and transactional upsert engine. Master `Bottle` records stay separated from `StateListing` price rows so price updates never disturb reviews, tasting notes, or recipes.

**Tech Stack:** Next.js 16 (App Router, TypeScript), React 19, Tailwind CSS v4, PostgreSQL, Prisma 7 (`@prisma/adapter-pg`, `pg`), Auth.js v5 (`next-auth@beta`, `bcryptjs`), `zod`, `unpdf`, Vitest, Node v24 + `npm`.

**Spec:** `docs/superpowers/specs/2026-12-11-sipledger-design.md`

## Global Constraints

- **Login-gated members-only:** Only `/`, `/login`, `/signup`, `/verify-age`, and `/api/auth/*` are accessible without an authenticated, age-verified session; all other routes redirect to `/login` (or `/verify-age`) and protected `/api/*` routes return `401`.
- **Exact role enum & strict governance:** Roles are `MEMBER`, `CURATOR`, and `ADMIN` (default `MEMBER`). `ADMIN` strictly governs (imports, bottle cleanup/merge, Curator badges, moderation) and MUST NOT author reviews or recipes (`403`). Only `CURATOR` may author `CURATOR_FEATURED` recipes (`403` for `MEMBER`/`ADMIN`).
- **Age verification:** Signup requires `dateOfBirth` and explicit legal-drinking-age checkbox; server validates age `>= State.legalDrinkingAge` (Kerala `KL` = `23`, fallback default = `21`) before granting access.
- **Deterministic pricing only:** Official MRPs, bottle sizes (`180`, `375`, `500`, `750`, `1000` ml), strength/proof, and product codes are parsed deterministically in code—never LLM-guessed.
- **Zero-budget V1:** No paid cloud object storage (lightweight category SVGs + optional pasted `http(s)` `imageUrl`/`avatarUrl`), no paid email-sending service, no paid ID KYC; works on free PostgreSQL (Neon/Supabase free tier or local Postgres) + `npm`.
- **Compliance copy (exact):** Authenticated app footer must display: `"Official state price reference only; prices and availability are subject to local retail outlets; SipLedger does not sell or deliver alcohol."`
- **Empty-state copy (exact):** Un-enriched bottles with no notes display: `"No tasting notes yet—be the first to review."`
- **Windows + Node 24 / npm 11 environment:** Use `npm` commands and cross-platform scripts; keep folder structure flat and document every folder/command in `GEMINI.md`.

## Review Focus

1. **Cross-category PDF deactivation:** Uploading a Kerala `BEER_WINE` PDF when `IMFL` listings exist must ONLY deactivate missing rows within `(KL, BEER_WINE)` and leave all `IMFL` listings active *(pinned in Task 8 `tests/import-diff.test.ts`)*.
2. **Age-gate calendar & leap-day boundaries:** A user turning 23 *tomorrow* in Kerala (`KL`) must be rejected, a user turning 23 *today* must pass, and a Feb 29 leap-day DOB must not fail due to UTC/local timezone drift *(pinned in Task 2 `tests/auth-and-age.test.ts`)*.
3. **Bottle-merge unique-key collisions:** Merging duplicate Master Bottles when the same user reviewed or favorited both duplicates must never throw a unique-constraint error on `(bottleId, userId)` and must recalculate target bottle aggregates *(pinned in Task 9 `tests/admin-governance.test.ts`)*.
4. **Unsafe pasted image/avatar URLs:** Optional `imageUrl` and `avatarUrl` inputs must reject `javascript:`, `data:`, and non-`http(s)` protocols server-side before persistence *(pinned in Task 7 `tests/profile.test.ts` and shared across bottle/recipe validators)*.
5. **Direct API privilege & governance bypasses:** Calling `/api/recipes` with `tier: "CURATOR_FEATURED"` as a `MEMBER`, posting a review/recipe as an `ADMIN`, or calling `/api/admin/*` as a `MEMBER`/`CURATOR` must all return `403` server-side *(pinned in Tasks 5, 6, and 9)*.

---

## File Structure Map

| File | Responsibility |
|------|----------------|
| `GEMINI.md` | Living plain-English project map (stack, folders, data flow, commands) |
| `prisma.config.ts` | Prisma 7 CLI config (`schema`, `migrations.seed`, `DATABASE_URL`) |
| `prisma/schema.prisma` | PostgreSQL schema: 9 models (`User`, `State`, `Bottle`, `StateListing`, `Review`, `Recipe`, `RecipeLike`, `FavoriteBottle`, `ImportLog`) + enums |
| `prisma/seed.ts` | Idempotent starter seed: Kerala (`KL`), sample bottles/prices, reviews, Curator & Community recipes, dev Admin/Curator/Member accounts |
| `src/lib/db.ts` | Global Prisma 7 singleton using `@prisma/adapter-pg` and `@/generated/prisma/client` |
| `src/lib/taxonomy.ts` | Starter curated lists for tasting notes, mood/company/time tags, everyday home mixers, categories, bottle sizes |
| `src/lib/url-safety.ts` | Shared `isSafeHttpUrl` / Zod optional URL schema rejecting non-`http(s)` URLs |
| `src/lib/age.ts` | Calendar-safe `calculateAge` and `isLegalDrinkingAge` helpers |
| `src/auth.config.ts` | Edge-safe Auth.js v5 config (Google optional provider, pages, JWT/session callbacks) |
| `src/auth.ts` | Full Auth.js v5 instance (Credentials + bcryptjs + Prisma lookup) |
| `src/lib/auth.ts` | Server-side session, fresh-DB role & age-verification guards (`requireAuthenticatedUser`, `requireRole`, `apiErrorResponse`) |
| `src/proxy.ts` | Next.js 16 route-gating proxy redirecting unauthenticated/unverified visitors and blocking `/api/*` |
| `src/lib/catalog-query.ts` | Catalog URL filter parser, `computePricePer100Ml`, Prisma `where` builder, and deterministic sorter |
| `src/lib/bottle-aggregates.ts` | Pure & transactional rollup calculator for `avgRating`, `reviewCount`, `curatorReviewCount`, and community tag arrays |
| `src/lib/recipes.ts` | Recipe Zod schemas, role/tier enforcement rules, slug generator, and transactional like toggle helper |
| `src/lib/profile.ts` | Profile update validation (`name`, normalized `@handle`, `bio`, safe `avatarUrl`) |
| `src/lib/parsers/types.ts` | Pluggable `StateParser` interface, `ParsedListingRow`, `FlaggedRow`, and `ParseResult` types |
| `src/lib/parsers/normalize.ts` | Display-name cleanup, `normalizeBottleName` (grouping 180/375/750/1000ml variants), and spirit category inference |
| `src/lib/parsers/kerala-bevco.ts` | Deterministic Kerala BEVCO PDF extractor (`unpdf`) + tabular row parser |
| `src/lib/parsers/index.ts` | Parser registry keyed by `stateCode` (`getStateParser`) |
| `src/lib/import-diff.ts` | List-type scoped dry-run diff (`computeImportDiff`) and transactional upsert (`applyImportDiff`) |
| `src/lib/admin-merge.ts` | Transactional duplicate Master Bottle merge handling `(bottleId, userId)` collisions cleanly |
| `src/app/page.tsx` | Public landing page (no private catalog/recipe data) |
| `src/app/login/page.tsx`, `signup/page.tsx`, `verify-age/page.tsx` | Auth & age-verification pages |
| `src/app/(app)/layout.tsx` | Authenticated shell: `AppNav` + compliance disclaimer footer |
| `src/app/(app)/catalog/page.tsx`, `favorites/page.tsx` | Instant multi-filter catalog & saved favorites pages |
| `src/app/(app)/bottles/[slug]/page.tsx` | Bottle detail: state prices table, notes/vibe, Curator + Member reviews, Bottle Community Recipes |
| `src/app/(app)/recipes/page.tsx` | Two-tier Recipe Book (Top: By Curators; Below: Community Picks) |
| `src/app/(app)/settings/profile/page.tsx` | Self-service profile editor for Members and Curators |
| `src/app/(app)/admin/page.tsx` | 3-tab Admin governance panel (PDF Import, Master Bottle Cleanup, Curator Badges & Moderation) |
| `src/app/api/**` | Server-validated Route Handlers for auth, catalog, favorites, bottles, reviews, recipes, likes, profile, admin |
| `src/components/**` | Flat UI components (`AppNav`, `CategoryVisual`, `CatalogFilters`, `BottleCard`, `ReviewCard`, `ReviewForm`, `RecipeCard`, `RecipeForm`, `BottleCommunityRecipes`, `AdminImportTab`, `AdminBottlesTab`, `AdminGovernanceTab`) |

---

### Task 1: Project Scaffold, Prisma 7 Schema, Starter Seed & `GEMINI.md`

**Files:**
- Create: `package.json`, `tsconfig.json`, `next.config.ts`, `vitest.config.ts`, `.env.example`, `.gitignore`
- Create: `prisma.config.ts`, `prisma/schema.prisma`, `prisma/seed.ts`
- Create: `src/lib/db.ts`, `src/lib/taxonomy.ts`, `src/lib/url-safety.ts`
- Create: `GEMINI.md`
- Test: `tests/schema-and-seed.test.ts`

**Interfaces:**
- Consumes: none (foundation task)
- Produces:
  - `src/lib/db.ts`: `export const prisma: PrismaClient`
  - `src/lib/taxonomy.ts`: `export const BOTTLE_CATEGORIES`, `export const BOTTLE_SIZES_ML`, `export const TASTING_NOTES`, `export const MOOD_TAGS`, `export const COMPANY_TAGS`, `export const TIME_TAGS`, `export const HOME_MIXERS`, `export const COMPLIANCE_DISCLAIMER`, `export const EMPTY_NOTES_COPY`
  - `src/lib/url-safety.ts`: `export function isSafeHttpUrl(value: string): boolean`, `export const optionalSafeUrlSchema: z.ZodType<string | null | undefined>`
  - `prisma/schema.prisma`: enums `UserRole` (`MEMBER`, `CURATOR`, `ADMIN`), `BottleCategory`, `ListType` (`IMFL`, `BEER_WINE`, `FMFL`, `ALL`), `DrinkType` (`COCKTAIL`, `MOCKTAIL`), `RecipeTier` (`CURATOR_FEATURED`, `COMMUNITY`) and all 9 models matching spec Section 5.
  - `prisma/seed.ts`: `export const STARTER_SEED_DATA` (pure data module imported by `seed.ts` main runner so tests can verify seed integrity without requiring a live DB).

- [ ] **Step 1: Scaffold Next.js 16 app and install dependencies**

Initialize Next.js 16 (App Router, TypeScript, Tailwind CSS v4, `src/` directory, ESLint) in `c:\Users\syadh\Documents\SipLedger` without overwriting `docs/`, then install runtime & dev dependencies with `npm`:
- Runtime: `prisma`, `@prisma/client`, `@prisma/adapter-pg`, `pg`, `next-auth@beta`, `bcryptjs`, `zod`, `unpdf`, `lucide-react`, `dotenv`
- Dev: `vitest`, `@vitejs/plugin-react`, `tsx`, `@types/bcryptjs`, `@types/pg`
Configure `package.json` scripts: `"dev"`, `"build"`, `"start"`, `"lint"`, `"test": "vitest run"`, `"test:watch": "vitest"`, `"db:generate": "prisma generate"`, `"db:push": "prisma db push"`, `"db:migrate": "prisma migrate dev"`, `"db:seed": "prisma db seed"`.

- [ ] **Step 2: Write `prisma.config.ts`, `prisma/schema.prisma`, `.env.example`, and `vitest.config.ts`**

- `prisma.config.ts`: use Prisma 7 `defineConfig` + `env("DATABASE_URL")` with `schema: "prisma/schema.prisma"` and `migrations.seed: "tsx prisma/seed.ts"`.
- `prisma/schema.prisma`: use `generator client { provider = "prisma-client", output = "../src/generated/prisma" }` and `datasource db { provider = "postgresql" }` (no `url` inside `schema.prisma`), defining all 9 models, enums, unique constraints (`User.email`, `User.handle`, `Bottle.slug`, `StateListing(stateCode, productCode)`, `Review(bottleId, userId)`, `Recipe.slug`, composite PKs on `RecipeLike` and `FavoriteBottle`), and catalog indexes (`(stateCode, isActive, mrp)`, `(stateCode, listType, isActive)`, `(bottleId, stateCode)`).
- `.env.example`: document `DATABASE_URL`, `AUTH_SECRET`, `AUTH_GOOGLE_ID` (optional), `AUTH_GOOGLE_SECRET` (optional), with clear notes for free Neon/Supabase Postgres.
- `vitest.config.ts`: configure `@/` path alias pointing to `./src`.

- [ ] **Step 3: Write the failing test `tests/schema-and-seed.test.ts`**

```ts
import { describe, expect, it } from "vitest";
import {
  BOTTLE_SIZES_ML,
  COMPLIANCE_DISCLAIMER,
  EMPTY_NOTES_COPY,
  HOME_MIXERS,
  TASTING_NOTES,
} from "@/lib/taxonomy";
import { isSafeHttpUrl } from "@/lib/url-safety";
import { STARTER_SEED_DATA } from "../prisma/seed-data";

describe("foundation taxonomy, url safety & starter seed", () => {
  it("pins exact compliance and empty-state copy from spec", () => {
    expect(COMPLIANCE_DISCLAIMER).toBe(
      "Official state price reference only; prices and availability are subject to local retail outlets; SipLedger does not sell or deliver alcohol."
    );
    expect(EMPTY_NOTES_COPY).toBe("No tasting notes yet—be the first to review.");
    expect(BOTTLE_SIZES_ML).toEqual([180, 375, 500, 750, 1000]);
    expect(TASTING_NOTES.length).toBeGreaterThanOrEqual(8);
    expect(HOME_MIXERS.length).toBeGreaterThanOrEqual(6);
  });

  it("allows only http/https URLs and rejects javascript/data URLs", () => {
    expect(isSafeHttpUrl("https://example.com/bottle.png")).toBe(true);
    expect(isSafeHttpUrl("http://example.com/a.jpg")).toBe(true);
    expect(isSafeHttpUrl("javascript:alert(1)")).toBe(false);
    expect(isSafeHttpUrl("data:text/html,<script>alert(1)</script>")).toBe(false);
    expect(isSafeHttpUrl("ftp://example.com/file")).toBe(false);
  });

  it("provides valid Kerala seed data with unique slugs and strict role separation", () => {
    const kerala = STARTER_SEED_DATA.states.find((s) => s.code === "KL");
    expect(kerala).toMatchObject({ name: "Kerala", legalDrinkingAge: 23 });

    const bottleSlugs = STARTER_SEED_DATA.bottles.map((b) => b.slug);
    expect(new Set(bottleSlugs).size).toBe(bottleSlugs.length);
    expect(STARTER_SEED_DATA.bottles.some((b) => b.curatedTastingNotes.length === 0)).toBe(true);

    const adminEmails = new Set(
      STARTER_SEED_DATA.users.filter((u) => u.role === "ADMIN").map((u) => u.email)
    );
    for (const review of STARTER_SEED_DATA.reviews) {
      expect(adminEmails.has(review.userEmail)).toBe(false);
    }
    for (const recipe of STARTER_SEED_DATA.recipes) {
      expect(adminEmails.has(recipe.authorEmail)).toBe(false);
    }
  });
});
```

- [ ] **Step 4: Run test to verify it fails**

Run: `npm test -- tests/schema-and-seed.test.ts`
Expected: FAIL with missing module errors (`@/lib/taxonomy`, `@/lib/url-safety`, `../prisma/seed-data`).

- [ ] **Step 5: Implement `src/lib/db.ts`, `src/lib/taxonomy.ts`, `src/lib/url-safety.ts`, `prisma/seed-data.ts`, `prisma/seed.ts`, and `GEMINI.md`**

- `src/lib/db.ts`: Prisma 7 singleton with `PrismaPg({ connectionString: process.env.DATABASE_URL! })` importing `PrismaClient` from `@/generated/prisma/client`.
- `src/lib/taxonomy.ts`: Export all curated tag arrays, bottle categories, sizes `[180, 375, 500, 750, 1000]`, exact `COMPLIANCE_DISCLAIMER`, and exact `EMPTY_NOTES_COPY`.
- `src/lib/url-safety.ts`: Implement `isSafeHttpUrl` via `new URL(value)` checking `protocol === "http:" || protocol === "https:"` and `optionalSafeUrlSchema`.
- `prisma/seed-data.ts` + `prisma/seed.ts`: Seed Kerala (`KL`, `KSBC / BEVCO`, `legalDrinkingAge: 23`), 10+ realistic Kerala bottles (including multi-size listings + at least 2 un-enriched bottles with empty tasting notes + 1 listing with `previousMrp` for price-change delta), 3 demo accounts (`admin@sipledger.local` `ADMIN`, `curator@sipledger.local` `CURATOR`, `member@sipledger.local` `MEMBER`), sample Curator & Member reviews, and sample `CURATOR_FEATURED` (cocktail + mocktail) & `COMMUNITY` recipes—idempotent via `upsert`.
- `GEMINI.md`: Write concise plain-English architecture map covering stack, every top-level folder, high-level data flow, role rules, and `npm` commands.

- [ ] **Step 6: Validate schema, generate Prisma client, and run tests**

Run:
1. `npx prisma validate` (Expected: `The schema at prisma/schema.prisma is valid`)
2. `npm run db:generate` (Expected: Prisma client generated into `src/generated/prisma`)
3. `npm test -- tests/schema-and-seed.test.ts` (Expected: PASS)

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "feat: scaffold Next.js 16 + Prisma 7 schema, starter seed, and GEMINI.md"
```

---

### Task 2: Age Verification, Auth.js v5 Split Config & Login-Gating Proxy

**Files:**
- Create: `src/lib/age.ts`
- Create: `src/auth.config.ts`, `src/auth.ts`, `src/lib/auth.ts`
- Create: `src/proxy.ts`
- Create: `src/app/api/auth/[...nextauth]/route.ts`
- Create: `src/app/api/auth/signup/route.ts`
- Create: `src/app/api/auth/verify-age/route.ts`
- Test: `tests/auth-and-age.test.ts`

**Interfaces:**
- Consumes: `prisma` (`src/lib/db.ts`), `UserRole` (`@/generated/prisma/client`)
- Produces:
  - `src/lib/age.ts`:
    - `export function calculateAge(dobIsoDate: string, asOfDate?: Date): number`
    - `export function isLegalDrinkingAge(dobIsoDate: string, minAge: number, asOfDate?: Date): boolean`
    - `export const DEFAULT_LEGAL_DRINKING_AGE = 21`
  - `src/lib/auth.ts`:
    - `export type AuthenticatedUser = { id: string; email: string; name: string; role: UserRole; handle: string | null; homeStateCode: string; ageVerifiedAt: Date | null }`
    - `export async function getCurrentUser(): Promise<AuthenticatedUser | null>` (reads Auth.js session and fetches fresh `role` & `ageVerifiedAt` from DB so Admin role changes apply immediately)
    - `export async function requireAuthenticatedUser(): Promise<AuthenticatedUser>` (throws typed `AuthError(401 | 403)`)
    - `export async function requireRole(allowed: UserRole[]): Promise<AuthenticatedUser>`
    - `export function resolveProxyAction(pathname: string, session: { userId?: string; ageVerified?: boolean; role?: UserRole } | null): { type: "next" } | { type: "redirect"; to: string } | { type: "json401" } | { type: "json403" }`
  - `src/auth.ts`: `export const { handlers, auth, signIn, signOut }`

- [ ] **Step 1: Write the failing test `tests/auth-and-age.test.ts`**

```ts
import { describe, expect, it } from "vitest";
import { calculateAge, isLegalDrinkingAge } from "@/lib/age";
import { resolveProxyAction } from "@/lib/auth";

describe("age verification boundaries (Review Focus #2)", () => {
  const refDate = new Date("2026-12-11T12:00:00Z");

  it("allows user turning 23 today for Kerala (minAge 23)", () => {
    expect(calculateAge("2003-12-11", refDate)).toBe(23);
    expect(isLegalDrinkingAge("2003-12-11", 23, refDate)).toBe(true);
  });

  it("rejects user turning 23 tomorrow for Kerala (minAge 23)", () => {
    expect(calculateAge("2003-12-12", refDate)).toBe(22);
    expect(isLegalDrinkingAge("2003-12-12", 23, refDate)).toBe(false);
  });

  it("handles leap-day Feb 29 DOB accurately without off-by-one timezone bugs", () => {
    expect(calculateAge("2000-02-29", new Date("2023-02-28T00:05:00Z"))).toBe(22);
    expect(calculateAge("2000-02-29", new Date("2023-03-01T00:05:00Z"))).toBe(23);
    expect(isLegalDrinkingAge("2000-02-29", 23, new Date("2023-03-01T00:05:00Z"))).toBe(true);
  });
});

describe("login-gating proxy rules", () => {
  it("allows public pages and auth API without session", () => {
    expect(resolveProxyAction("/", null)).toEqual({ type: "next" });
    expect(resolveProxyAction("/login", null)).toEqual({ type: "next" });
    expect(resolveProxyAction("/signup", null)).toEqual({ type: "next" });
    expect(resolveProxyAction("/api/auth/signin", null)).toEqual({ type: "next" });
  });

  it("redirects unauthenticated page requests to /login and returns 401 on protected APIs", () => {
    expect(resolveProxyAction("/catalog", null)).toEqual({ type: "redirect", to: "/login" });
    expect(resolveProxyAction("/bottles/old-monk", null)).toEqual({ type: "redirect", to: "/login" });
    expect(resolveProxyAction("/recipes", null)).toEqual({ type: "redirect", to: "/login" });
    expect(resolveProxyAction("/api/catalog", null)).toEqual({ type: "json401" });
  });

  it("redirects authenticated users missing age verification to /verify-age", () => {
    const unverified = { userId: "u1", ageVerified: false, role: "MEMBER" as const };
    expect(resolveProxyAction("/catalog", unverified)).toEqual({ type: "redirect", to: "/verify-age" });
    expect(resolveProxyAction("/verify-age", unverified)).toEqual({ type: "next" });
    expect(resolveProxyAction("/api/auth/verify-age", unverified)).toEqual({ type: "next" });
    expect(resolveProxyAction("/api/catalog", unverified)).toEqual({ type: "json403" });
  });

  it("redirects verified users away from /login and /signup to /catalog", () => {
    const verified = { userId: "u1", ageVerified: true, role: "MEMBER" as const };
    expect(resolveProxyAction("/login", verified)).toEqual({ type: "redirect", to: "/catalog" });
    expect(resolveProxyAction("/catalog", verified)).toEqual({ type: "next" });
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- tests/auth-and-age.test.ts`
Expected: FAIL with missing modules `@/lib/age` and `@/lib/auth`.

- [ ] **Step 3: Implement `src/lib/age.ts`, `src/auth.config.ts`, `src/auth.ts`, `src/lib/auth.ts`, `src/proxy.ts`, and auth API routes**

- `src/lib/age.ts`: Parse `YYYY-MM-DD` components directly (integer year/month/day) and compare against UTC year/month/day of `asOfDate` so local timezones never shift birthdays by a day.
- `src/auth.config.ts`: Edge-safe Auth.js config with optional `Google` provider (included only when `AUTH_GOOGLE_ID` & `AUTH_GOOGLE_SECRET` are set), `session: { strategy: "jwt" }`, custom pages (`signIn: "/login"`), and JWT/session callbacks carrying `userId`, `role`, and `ageVerified`.
- `src/auth.ts`: Extend `authConfig` with `Credentials` provider verifying email + `bcryptjs.compare(password, user.passwordHash)` against `prisma.user` and syncing Google OAuth sign-ins into `prisma.user` (with `role: "MEMBER"`, `ageVerifiedAt: null` until `/verify-age` completes).
- `src/lib/auth.ts`: Implement `resolveProxyAction`, `getCurrentUser`, `requireAuthenticatedUser`, `requireRole`, and `handleApiError`.
- `src/proxy.ts`: Export Next.js 16 `proxy` function wrapping Auth.js edge session check and executing `resolveProxyAction`; configure `config.matcher` excluding `_next/static`, `_next/image`, `favicon.ico`, and static image extensions.
- `src/app/api/auth/signup/route.ts`: Validate `{ name, email, password (min 8), dateOfBirth, homeStateCode, ageConfirmed: z.literal(true) }`, look up `State.legalDrinkingAge` (fallback `21`), verify `isLegalDrinkingAge`, hash password with `bcryptjs`, create `MEMBER` user with `ageVerifiedAt: new Date()`, return `201` (or `409` on duplicate email, `400` if underage).
- `src/app/api/auth/verify-age/route.ts`: For logged-in OAuth users missing `ageVerifiedAt`, validate `dateOfBirth`, `homeStateCode`, and `ageConfirmed === true`, enforce `isLegalDrinkingAge`, update `User.dateOfBirth` + `ageVerifiedAt`, and refresh session.

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- tests/auth-and-age.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/lib/age.ts src/auth.config.ts src/auth.ts src/lib/auth.ts src/proxy.ts src/app/api/auth tests/auth-and-age.test.ts
git commit -m "feat: add age verification, Auth.js v5 split config, and login-gating proxy"
```

---

### Task 3: Public Landing, Auth Pages & Authenticated App Shell

**Files:**
- Create: `src/lib/auth-schemas.ts`
- Modify: `src/app/layout.tsx`, `src/app/globals.css`, `src/app/page.tsx`
- Create: `src/app/login/page.tsx`, `src/app/signup/page.tsx`, `src/app/verify-age/page.tsx`
- Create: `src/app/(app)/layout.tsx`, `src/components/AppNav.tsx`, `src/components/CategoryVisual.tsx`
- Test: `tests/app-shell.test.ts`

**Interfaces:**
- Consumes: `getCurrentUser` (`src/lib/auth.ts`), `COMPLIANCE_DISCLAIMER` (`src/lib/taxonomy.ts`), `BottleCategory` (`@/generated/prisma/client`)
- Produces:
  - `src/lib/auth-schemas.ts`: `export const signupSchema`, `export const loginSchema`, `export const verifyAgeSchema`
  - `src/components/CategoryVisual.tsx`: `export function CategoryVisual({ category, imageUrl, alt, className }: { category: BottleCategory; imageUrl?: string | null; alt: string; className?: string }): JSX.Element`
  - `src/app/(app)/layout.tsx`: Server-verified authenticated shell wrapping all protected pages (`Catalog`, `Recipes`, `Favorites`, `Profile`, conditional `Admin` link for `ADMIN`, sign-out button, and `COMPLIANCE_DISCLAIMER` footer).

- [ ] **Step 1: Write the failing test `tests/app-shell.test.ts`**

```ts
import { describe, expect, it } from "vitest";
import { loginSchema, signupSchema, verifyAgeSchema } from "@/lib/auth-schemas";

describe("auth form validation schemas", () => {
  it("requires legal-age checkbox and YYYY-MM-DD dateOfBirth on signup", () => {
    const missingCheckbox = signupSchema.safeParse({
      name: "Aditi",
      email: "aditi@example.com",
      password: "password123",
      dateOfBirth: "1999-05-10",
      homeStateCode: "KL",
      ageConfirmed: false,
    });
    expect(missingCheckbox.success).toBe(false);

    const valid = signupSchema.safeParse({
      name: "Aditi",
      email: "aditi@example.com",
      password: "password123",
      dateOfBirth: "1999-05-10",
      homeStateCode: "KL",
      ageConfirmed: true,
    });
    expect(valid.success).toBe(true);
  });

  it("validates login and OAuth verify-age payloads", () => {
    expect(loginSchema.safeParse({ email: "bad", password: "123" }).success).toBe(false);
    expect(
      verifyAgeSchema.safeParse({
        dateOfBirth: "1998-01-15",
        homeStateCode: "KL",
        ageConfirmed: true,
      }).success
    ).toBe(true);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- tests/app-shell.test.ts`
Expected: FAIL with missing module `@/lib/auth-schemas`.

- [ ] **Step 3: Implement auth schemas, landing/auth pages, and authenticated app shell**

- Follow Modern Web Guidance for accessible semantic HTML (`<main>`, `<nav>`, `<label>` bindings, `autocomplete` attributes, keyboard focus states, responsive mobile-first layout, dark-amber / warm-ledger aesthetic).
- `src/app/page.tsx`: Public landing page explaining SipLedger's 3 pillars (Official State Prices, Curator + Member Notes, Practical Recipes) with Sign In / Join Free CTAs—zero database queries for private catalog/recipe records.
- `src/app/login/page.tsx`, `signup/page.tsx`, `verify-age/page.tsx`: Clean accessible forms calling Auth.js `signIn` / `/api/auth/signup` / `/api/auth/verify-age`, with optional Google sign-in button rendered only when configured.
- `src/app/(app)/layout.tsx`: Calls `getCurrentUser()` server-side; redirects to `/login` or `/verify-age` if missing; renders `AppNav` (`Catalog`, `Recipes`, `Favorites`, `Profile`, plus `Admin` only when `role === "ADMIN"`) and footer containing `COMPLIANCE_DISCLAIMER`.
- `src/components/CategoryVisual.tsx`: Renders optional pasted `imageUrl` (with fallback on error) or crisp category-coded SVG badge/card graphic.

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- tests/app-shell.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/lib/auth-schemas.ts src/app/layout.tsx src/app/globals.css src/app/page.tsx src/app/login src/app/signup src/app/verify-age "src/app/(app)/layout.tsx" src/components/AppNav.tsx src/components/CategoryVisual.tsx tests/app-shell.test.ts
git commit -m "feat: add public landing, auth pages, and login-gated app shell"
```

---

### Task 4: Catalog Query Engine, Instant Multi-Filter `/catalog` & `/favorites`

**Files:**
- Create: `src/lib/catalog-query.ts`
- Create: `src/app/api/catalog/route.ts`, `src/app/api/favorites/route.ts`
- Create: `src/components/CatalogFilters.tsx`, `src/components/BottleCard.tsx`
- Create: `src/app/(app)/catalog/page.tsx`, `src/app/(app)/favorites/page.tsx`
- Test: `tests/catalog-query.test.ts`

**Interfaces:**
- Consumes: `prisma` (`src/lib/db.ts`), `requireAuthenticatedUser` (`src/lib/auth.ts`), `CategoryVisual` (`src/components/CategoryVisual.tsx`), `BOTTLE_CATEGORIES`, `BOTTLE_SIZES_ML`, `TASTING_NOTES`, `MOOD_TAGS`, `COMPANY_TAGS`, `TIME_TAGS` (`src/lib/taxonomy.ts`)
- Produces:
  - `src/lib/catalog-query.ts`:
    - `export type CatalogFilterInput = { state: string; q?: string; minPrice?: number; maxPrice?: number; sizeMl?: number; category?: BottleCategory; notes: string[]; vibes: string[]; sort: "price_asc" | "price_desc" | "value_asc" | "rating_desc" | "name_asc"; page: number; pageSize: number }`
    - `export function parseCatalogFilters(searchParams: Record<string, string | string[] | undefined>): CatalogFilterInput`
    - `export function computePricePer100Ml(mrp: number, sizeMl: number): number | null`
    - `export function buildBottleWhere(filters: CatalogFilterInput): Prisma.BottleWhereInput`
    - `export function sortCatalogItems<T extends CatalogCardItem>(items: T[], sort: CatalogFilterInput["sort"]): T[]`

- [ ] **Step 1: Write the failing test `tests/catalog-query.test.ts`**

```ts
import { describe, expect, it } from "vitest";
import {
  buildBottleWhere,
  computePricePer100Ml,
  parseCatalogFilters,
  sortCatalogItems,
} from "@/lib/catalog-query";

describe("catalog query helpers", () => {
  it("calculates price per 100ml rounded to nearest rupee and handles zero size", () => {
    expect(computePricePer100Ml(640, 750)).toBe(85);
    expect(computePricePer100Ml(2150, 750)).toBe(287);
    expect(computePricePer100Ml(500, 0)).toBeNull();
  });

  it("defaults state to KL and normalizes inverted min/max price ranges", () => {
    const parsed = parseCatalogFilters({ minPrice: "2000", maxPrice: "500", sizeMl: "750" });
    expect(parsed.state).toBe("KL");
    expect(parsed.minPrice).toBe(500);
    expect(parsed.maxPrice).toBe(2000);
    expect(parsed.sizeMl).toBe(750);
  });

  it("matches tasting notes against curated OR community tags and vibes against all context arrays", () => {
    const where = buildBottleWhere(
      parseCatalogFilters({ state: "KL", notes: "Smoky", vibes: "Weekend", category: "WHISKY" })
    );
    expect(where.category).toBe("WHISKY");
    expect(JSON.stringify(where)).toContain("curatedTastingNotes");
    expect(JSON.stringify(where)).toContain("communityTastingNotes");
    expect(JSON.stringify(where)).toContain("communityMoodTags");
    expect(JSON.stringify(where)).toContain("communityTimeTags");
  });

  it("includes un-enriched bottles when no note or vibe filters are selected", () => {
    const where = buildBottleWhere(parseCatalogFilters({ state: "KL" }));
    expect(JSON.stringify(where)).not.toContain("curatedTastingNotes");
  });

  it("sorts catalog items by value per 100ml ascending and rating descending", () => {
    const items = [
      { id: "a", name: "Alpha", displayMrp: 2150, displaySizeMl: 750, pricePer100Ml: 287, avgRating: 4.8 },
      { id: "b", name: "Beta", displayMrp: 640, displaySizeMl: 750, pricePer100Ml: 85, avgRating: null },
    ];
    expect(sortCatalogItems(items, "value_asc").map((i) => i.id)).toEqual(["b", "a"]);
    expect(sortCatalogItems(items, "rating_desc").map((i) => i.id)).toEqual(["a", "b"]);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- tests/catalog-query.test.ts`
Expected: FAIL with missing module `@/lib/catalog-query`.

- [ ] **Step 3: Implement catalog query engine, APIs, filter bar, bottle cards, `/catalog`, and `/favorites`**

- `src/lib/catalog-query.ts`: Implement `parseCatalogFilters`, `computePricePer100Ml`, `buildBottleWhere` (requiring at least one active `StateListing` matching `state`, optional `minPrice`/`maxPrice`, optional `sizeMl`), and `sortCatalogItems`.
- `src/app/api/catalog/route.ts`: Authenticated `GET` returning paginated bottles with selected-size/lowest MRP, `previousMrp` delta, `pricePer100Ml`, active available state codes, `avgRating`, `reviewCount`, `curatorReviewCount`, and `isFavorited`.
- `src/app/api/favorites/route.ts`: Authenticated `GET` (user's saved bottles) and `POST` `{ bottleId }` (toggle `FavoriteBottle`).
- `src/components/CatalogFilters.tsx` + `src/components/BottleCard.tsx` + `src/app/(app)/catalog/page.tsx`: URL-query-driven instant filtering (debounced search + instant chip/dropdown updates) with accessible controls, responsive grid, clear-filters button, and pagination.
- `src/app/(app)/favorites/page.tsx`: Displays saved bottles using `BottleCard` with quick unfavorite toggle.

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- tests/catalog-query.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/lib/catalog-query.ts src/app/api/catalog src/app/api/favorites src/components/CatalogFilters.tsx src/components/BottleCard.tsx "src/app/(app)/catalog" "src/app/(app)/favorites" tests/catalog-query.test.ts
git commit -m "feat: add multi-filter catalog engine, catalog UI, and favorites"
```

---

### Task 5: Transactional Bottle Aggregates, Reviews API & Bottle Detail Page

**Files:**
- Create: `src/lib/bottle-aggregates.ts`, `src/lib/reviews.ts`
- Create: `src/app/api/bottles/[slug]/route.ts`, `src/app/api/bottles/[slug]/reviews/route.ts`
- Create: `src/components/ReviewCard.tsx`, `src/components/ReviewForm.tsx`
- Create: `src/app/(app)/bottles/[slug]/page.tsx`
- Test: `tests/bottle-aggregates-and-reviews.test.ts`

**Interfaces:**
- Consumes: `prisma` (`src/lib/db.ts`), `requireAuthenticatedUser` (`src/lib/auth.ts`), `computePricePer100Ml` (`src/lib/catalog-query.ts`), `EMPTY_NOTES_COPY` (`src/lib/taxonomy.ts`)
- Produces:
  - `src/lib/bottle-aggregates.ts`:
    - `export type BottleAggregateSummary = { avgRating: number | null; reviewCount: number; curatorReviewCount: number; communityTastingNotes: string[]; communityMoodTags: string[]; communityCompanyTags: string[]; communityTimeTags: string[] }`
    - `export function computeBottleAggregates(reviews: Array<{ rating: number; authorRole: UserRole; tastingNotes: string[]; moodTags: string[]; companyTags: string[]; timeTags: string[] }>): BottleAggregateSummary`
    - `export async function recalculateBottleAggregates(tx: Prisma.TransactionClient, bottleId: string): Promise<BottleAggregateSummary>`
  - `src/lib/reviews.ts`:
    - `export const reviewInputSchema`
    - `export function assertCanAuthorReview(role: UserRole): void` (throws `403` for `ADMIN`)

- [ ] **Step 1: Write the failing test `tests/bottle-aggregates-and-reviews.test.ts`**

```ts
import { describe, expect, it } from "vitest";
import { computeBottleAggregates } from "@/lib/bottle-aggregates";
import { assertCanAuthorReview, reviewInputSchema } from "@/lib/reviews";

describe("bottle aggregate rollups and review governance (Review Focus #5)", () => {
  it("returns null avgRating and empty arrays when a bottle has zero reviews", () => {
    expect(computeBottleAggregates([])).toEqual({
      avgRating: null,
      reviewCount: 0,
      curatorReviewCount: 0,
      communityTastingNotes: [],
      communityMoodTags: [],
      communityCompanyTags: [],
      communityTimeTags: [],
    });
  });

  it("computes rounded avgRating, Curator review count, and deduplicated tags sorted by frequency", () => {
    const summary = computeBottleAggregates([
      {
        rating: 5,
        authorRole: "CURATOR",
        tastingNotes: ["Smoky", "Vanilla"],
        moodTags: ["Relaxed"],
        companyTags: ["Friends"],
        timeTags: ["Weekend"],
      },
      {
        rating: 4,
        authorRole: "MEMBER",
        tastingNotes: ["smoky", "Caramel"],
        moodTags: ["Relaxed"],
        companyTags: ["Solo"],
        timeTags: ["Evening"],
      },
    ]);
    expect(summary.avgRating).toBe(4.5);
    expect(summary.reviewCount).toBe(2);
    expect(summary.curatorReviewCount).toBe(1);
    expect(summary.communityTastingNotes[0]).toBe("Smoky");
    expect(summary.communityTastingNotes).toHaveLength(3);
  });

  it("blocks ADMIN from authoring reviews while permitting MEMBER and CURATOR", () => {
    expect(() => assertCanAuthorReview("MEMBER")).not.toThrow();
    expect(() => assertCanAuthorReview("CURATOR")).not.toThrow();
    expect(() => assertCanAuthorReview("ADMIN")).toThrow(/forbidden|admin/i);
  });

  it("validates short review payload bounds (rating 1-5, non-empty body)", () => {
    expect(
      reviewInputSchema.safeParse({
        rating: 6,
        body: "Too high",
        tastingNotes: [],
        moodTags: [],
        companyTags: [],
        timeTags: [],
      }).success
    ).toBe(false);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- tests/bottle-aggregates-and-reviews.test.ts`
Expected: FAIL with missing modules `@/lib/bottle-aggregates` and `@/lib/reviews`.

- [ ] **Step 3: Implement aggregates, review routes, review UI, and `/bottles/[slug]` page**

- `src/lib/bottle-aggregates.ts`: Normalize tag casing (Title Case / trimmed), count occurrences (giving Curator tags a tie-break priority), compute 1-decimal rounded `avgRating`, and persist inside `tx.bottle.update`.
- `src/app/api/bottles/[slug]/reviews/route.ts`: `POST` upserts user's single review on `(bottleId, userId)` + calls `recalculateBottleAggregates` inside `prisma.$transaction`; `DELETE` removes user's own review + recalculates aggregates. Calls `assertCanAuthorReview(user.role)` first.
- `src/app/api/bottles/[slug]/route.ts`: Authenticated `GET` returning full bottle details, active `StateListing` rows grouped by state, Curator reviews separated from Member reviews, and bottle community recipes ordered by `likeCount desc`.
- `src/app/(app)/bottles/[slug]/page.tsx`: Renders header, favorite toggle, Official Prices Table across states & sizes (with `↓ ₹X` / `↑ ₹X` deltas and price/100ml), Tasting Notes & Vibe tags (or exact `EMPTY_NOTES_COPY` when empty), **By Curators** review block pinned above **By Members**, inline `ReviewForm` (hidden for `ADMIN` with governance note), and placeholder mount for `BottleCommunityRecipes` (wired in Task 6).

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- tests/bottle-aggregates-and-reviews.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/lib/bottle-aggregates.ts src/lib/reviews.ts src/app/api/bottles src/components/ReviewCard.tsx src/components/ReviewForm.tsx "src/app/(app)/bottles" tests/bottle-aggregates-and-reviews.test.ts
git commit -m "feat: add bottle detail page, reviews API, and transactional tag/rating rollups"
```

---

### Task 6: Two-Tier Recipe Book (`/recipes`), Bottle Community Recipes & Likes

**Files:**
- Create: `src/lib/recipes.ts`
- Create: `src/app/api/recipes/route.ts`, `src/app/api/recipes/[id]/like/route.ts`
- Create: `src/components/RecipeCard.tsx`, `src/components/RecipeForm.tsx`, `src/components/BottleCommunityRecipes.tsx`
- Create: `src/app/(app)/recipes/page.tsx`
- Modify: `src/app/(app)/bottles/[slug]/page.tsx` (mount `BottleCommunityRecipes`)
- Test: `tests/recipes-and-likes.test.ts`

**Interfaces:**
- Consumes: `prisma` (`src/lib/db.ts`), `requireAuthenticatedUser` (`src/lib/auth.ts`), `optionalSafeUrlSchema` (`src/lib/url-safety.ts`), `HOME_MIXERS` (`src/lib/taxonomy.ts`)
- Produces:
  - `src/lib/recipes.ts`:
    - `export const recipeInputSchema`
    - `export function validateRecipeAuthoring(role: UserRole, input: { tier: RecipeTier; bottleId?: string | null; drinkType: DrinkType }): void` (throws `403` for `ADMIN` or `MEMBER` attempting `CURATOR_FEATURED`; throws `400` if `COMMUNITY` lacks `bottleId`)
    - `export function computeNextLikeCount(currentCount: number, alreadyLiked: boolean): { liked: boolean; likeCount: number }`
    - `export function slugifyRecipeTitle(title: string): string`

- [ ] **Step 1: Write the failing test `tests/recipes-and-likes.test.ts`**

```ts
import { describe, expect, it } from "vitest";
import {
  computeNextLikeCount,
  slugifyRecipeTitle,
  validateRecipeAuthoring,
} from "@/lib/recipes";

describe("two-tier recipe governance and likes (Review Focus #5)", () => {
  it("blocks ADMIN from authoring any recipe tier", () => {
    expect(() =>
      validateRecipeAuthoring("ADMIN", { tier: "CURATOR_FEATURED", drinkType: "COCKTAIL", bottleId: null })
    ).toThrow(/forbidden|admin/i);
    expect(() =>
      validateRecipeAuthoring("ADMIN", { tier: "COMMUNITY", drinkType: "COCKTAIL", bottleId: "b1" })
    ).toThrow(/forbidden|admin/i);
  });

  it("blocks MEMBER from authoring CURATOR_FEATURED recipes", () => {
    expect(() =>
      validateRecipeAuthoring("MEMBER", { tier: "CURATOR_FEATURED", drinkType: "COCKTAIL", bottleId: "b1" })
    ).toThrow(/curator/i);
  });

  it("requires bottleId for COMMUNITY recipes but allows bottle-free CURATOR_FEATURED mocktails", () => {
    expect(() =>
      validateRecipeAuthoring("MEMBER", { tier: "COMMUNITY", drinkType: "COCKTAIL", bottleId: null })
    ).toThrow(/bottle/i);
    expect(() =>
      validateRecipeAuthoring("CURATOR", { tier: "CURATOR_FEATURED", drinkType: "MOCKTAIL", bottleId: null })
    ).not.toThrow();
    expect(() =>
      validateRecipeAuthoring("MEMBER", { tier: "COMMUNITY", drinkType: "COCKTAIL", bottleId: "b1" })
    ).not.toThrow();
  });

  it("toggles like counts cleanly without ever going negative", () => {
    expect(computeNextLikeCount(0, false)).toEqual({ liked: true, likeCount: 1 });
    expect(computeNextLikeCount(1, true)).toEqual({ liked: false, likeCount: 0 });
    expect(computeNextLikeCount(0, true)).toEqual({ liked: false, likeCount: 0 });
  });

  it("slugifies recipe titles cleanly", () => {
    expect(slugifyRecipeTitle("Kerala Ginger Highball!")).toBe("kerala-ginger-highball");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- tests/recipes-and-likes.test.ts`
Expected: FAIL with missing module `@/lib/recipes`.

- [ ] **Step 3: Implement recipes domain logic, APIs, like toggle, `/recipes` page, and bottle community recipes**

- `src/app/api/recipes/route.ts`: Authenticated `GET` (supports `drinkType`, `homeMixer`, `category`, `bottleId`, `tier`) and `POST` (runs `recipeInputSchema` + `validateRecipeAuthoring`, generates unique slug, derives `homeMixers` from ingredients marked `isHomeMixer: true`).
- `src/app/api/recipes/[id]/like/route.ts`: Authenticated `POST` executing inside `prisma.$transaction`: checks `RecipeLike(userId, recipeId)`, creates or deletes row, and updates `Recipe.likeCount` via exact `tx.recipeLike.count({ where: { recipeId } })` so concurrent clicks can never drift or go negative.
- `src/app/(app)/recipes/page.tsx`: Filter bar (`All / Cocktails / Mocktails`, `Everyday Home Mixers`, `Base Spirit`); **Top Section — By Curators** (with Verified Curator badge, creator `@handle`, and **"Publish Curator Recipe"** modal/drawer visible ONLY to `CURATOR` accounts); **Lower Section — Community Picks** ordered by `likeCount desc` linking back to each bottle.
- `src/components/BottleCommunityRecipes.tsx`: Mounted on `/bottles/[slug]` showing bottle-specific `COMMUNITY` recipes ordered by `likeCount desc`, one-click toggleable Like button, and inline **"Post a Recipe for this Bottle"** form (hidden for `ADMIN`).

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- tests/recipes-and-likes.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/lib/recipes.ts src/app/api/recipes src/components/RecipeCard.tsx src/components/RecipeForm.tsx src/components/BottleCommunityRecipes.tsx "src/app/(app)/recipes" "src/app/(app)/bottles/[slug]/page.tsx" tests/recipes-and-likes.test.ts
git commit -m "feat: add two-tier recipe book, bottle community recipes, and transactional likes"
```

---

### Task 7: Self-Service Profile Editor (`/settings/profile`)

**Files:**
- Create: `src/lib/profile.ts`
- Create: `src/app/api/profile/route.ts`
- Create: `src/app/(app)/settings/profile/page.tsx`
- Test: `tests/profile.test.ts`

**Interfaces:**
- Consumes: `prisma` (`src/lib/db.ts`), `requireAuthenticatedUser` (`src/lib/auth.ts`), `optionalSafeUrlSchema` (`src/lib/url-safety.ts`)
- Produces:
  - `src/lib/profile.ts`:
    - `export function normalizeHandle(raw: string): string` (strips leading `@`, lowercases, trims)
    - `export const profileUpdateSchema` (validates `name`, optional `handle` `/^[a-z0-9_]{3,30}$/`, optional `bio` max 280 chars, optional safe `avatarUrl`)

- [ ] **Step 1: Write the failing test `tests/profile.test.ts`**

```ts
import { describe, expect, it } from "vitest";
import { normalizeHandle, profileUpdateSchema } from "@/lib/profile";

describe("self-service profile validation (Review Focus #4)", () => {
  it("normalizes @handles cleanly", () => {
    expect(normalizeHandle(" @MixItUpWithMendi ")).toBe("mixitupwithmendi");
  });

  it("accepts valid creator profile with https avatarUrl", () => {
    const res = profileUpdateSchema.safeParse({
      name: "Chandan Mendiratta",
      handle: "@mixitupwithmendi",
      bio: "Bartender & drinks educator",
      avatarUrl: "https://example.com/avatar.jpg",
    });
    expect(res.success).toBe(true);
    if (res.success) expect(res.data.handle).toBe("mixitupwithmendi");
  });

  it("rejects unsafe javascript: and data: avatarUrl payloads", () => {
    expect(
      profileUpdateSchema.safeParse({
        name: "Test",
        avatarUrl: "javascript:alert(1)",
      }).success
    ).toBe(false);

    expect(
      profileUpdateSchema.safeParse({
        name: "Test",
        avatarUrl: "data:text/html;base64,PHNjcmlwdD4=",
      }).success
    ).toBe(false);
  });

  it("rejects malformed handles with spaces or invalid symbols", () => {
    expect(
      profileUpdateSchema.safeParse({ name: "Test", handle: "bad handle!" }).success
    ).toBe(false);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- tests/profile.test.ts`
Expected: FAIL with missing module `@/lib/profile`.

- [ ] **Step 3: Implement `src/lib/profile.ts`, `/api/profile`, and `/settings/profile`**

- `src/app/api/profile/route.ts`: Authenticated `GET` and `PATCH`; maps Prisma `P2002` unique handle violation to clean `409 Conflict` JSON error (`"That handle is already taken."`).
- `src/app/(app)/settings/profile/page.tsx`: Displays user's current role badge (`Member`, `Verified Curator`, or `Admin`) and accessible form for `name`, `@handle`, `bio`, and optional pasted `avatarUrl` with live preview.

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- tests/profile.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/lib/profile.ts src/app/api/profile "src/app/(app)/settings" tests/profile.test.ts
git commit -m "feat: add self-service profile editor with handle normalization and safe URL validation"
```

---

### Task 8: Deterministic Kerala BEVCO PDF Parser & List-Scoped Upsert Diff Engine

**Files:**
- Create: `src/lib/parsers/types.ts`, `src/lib/parsers/normalize.ts`, `src/lib/parsers/kerala-bevco.ts`, `src/lib/parsers/index.ts`
- Create: `src/lib/import-diff.ts`
- Test: `tests/kerala-bevco-parser.test.ts`, `tests/import-diff.test.ts`

**Interfaces:**
- Consumes: `BottleCategory`, `ListType` (`@/generated/prisma/client`), `prisma` (`src/lib/db.ts`)
- Produces:
  - `src/lib/parsers/types.ts`: `ParsedListingRow`, `FlaggedRow`, `ParseResult`, `StateParser`
  - `src/lib/parsers/normalize.ts`: `cleanDisplayName(raw: string): string`, `normalizeBottleName(raw: string): string`, `inferBottleCategory(raw: string, listType: ListType): BottleCategory`, `slugifyBottleName(cleanName: string): string`
  - `src/lib/parsers/kerala-bevco.ts`: `parseKeralaBevcoText(text: string, listType: ListType): ParseResult` (pure text parser for fast unit testing) and `keralaBevcoParser: StateParser` (extracts PDF text via `unpdf` and delegates to `parseKeralaBevcoText`)
  - `src/lib/parsers/index.ts`: `getStateParser(stateCode: string): StateParser | null`
  - `src/lib/import-diff.ts`:
    - `export function computeImportDiff(input: { stateCode: string; listType: ListType; parsed: ParseResult; existingListings: ExistingListingSnapshot[]; existingBottles: ExistingBottleSnapshot[] }): ImportDiffPreview`
    - `export async function applyImportDiff(db: PrismaClient, diff: ImportDiffPreview, meta: { fileName: string; uploadedById: string; priceListDate?: Date }): Promise<ImportApplyResult>`

- [ ] **Step 1: Write the failing tests `tests/kerala-bevco-parser.test.ts` and `tests/import-diff.test.ts`**

`tests/kerala-bevco-parser.test.ts`:
```ts
import { describe, expect, it } from "vitest";
import { parseKeralaBevcoText } from "@/lib/parsers/kerala-bevco";
import { normalizeBottleName } from "@/lib/parsers/normalize";

const SAMPLE_BEVCO_TEXT = `
KERALA STATE BEVERAGES CORPORATION LTD - FL-1 PRICE LIST
Sl.No  Product Code  Description                     UOM ml  Bot/Case  Proof  Landed  Excise  WH_Net  FL1_Pre  Tax    FL1_MRP
1      11010131X     OLD MONK XXX RUM                750     12        75.00  110.00  220.00  340.00  420.00   220.00 640.00
2      11010132X     OLD MONK XXX RUM                375     24        75.00  58.00   110.00  175.00  215.00   115.00 330.00
3      22040510A     JAMESON IRISH WHISKY            750     12        70.00  780.00  520.00  1350.00 1550.00  600.00 2,150.00
4      BADROW        CORRUPT LINE MISSING PRICE
`;

describe("Kerala BEVCO deterministic parser", () => {
  it("extracts productCode, cleaned name, category, sizeMl, strengthProof, and integer MRP", () => {
    const result = parseKeralaBevcoText(SAMPLE_BEVCO_TEXT, "IMFL");
    expect(result.rows).toHaveLength(3);
    expect(result.rows[0]).toMatchObject({
      productCode: "11010131X",
      sizeMl: 750,
      strengthProof: 75,
      mrp: 640,
      category: "RUM",
    });
    expect(result.rows[2]).toMatchObject({
      productCode: "22040510A",
      sizeMl: 750,
      mrp: 2150,
      category: "WHISKY",
    });
    expect(result.flaggedRows).toHaveLength(1);
    expect(result.flaggedRows[0].rawLine).toContain("BADROW");
  });

  it("normalizes multi-size variants to the same master bottle key", () => {
    expect(normalizeBottleName("OLD MONK XXX RUM 750ML")).toBe(
      normalizeBottleName("Old Monk XXX Rum")
    );
  });
});
```

`tests/import-diff.test.ts`:
```ts
import { describe, expect, it } from "vitest";
import { computeImportDiff } from "@/lib/import-diff";

describe("list-type scoped import diff engine (Review Focus #1)", () => {
  const existingBottles = [
    { id: "b-oldmonk", normalizedName: "old monk xxx rum", name: "Old Monk XXX Rum" },
  ];
  const existingListings = [
    {
      id: "l-imfl-1",
      bottleId: "b-oldmonk",
      stateCode: "KL",
      listType: "IMFL" as const,
      productCode: "11010131X",
      sizeMl: 750,
      mrp: 620,
      isActive: true,
    },
    {
      id: "l-beer-1",
      bottleId: "b-kf",
      stateCode: "KL",
      listType: "BEER_WINE" as const,
      productCode: "99001",
      sizeMl: 650,
      mrp: 180,
      isActive: true,
    },
  ];

  it("updates changed MRP with previousMrp and never deactivates other listTypes", () => {
    const diff = computeImportDiff({
      stateCode: "KL",
      listType: "IMFL",
      parsed: {
        rows: [
          {
            productCode: "11010131X",
            rawDescription: "OLD MONK XXX RUM",
            cleanName: "Old Monk XXX Rum",
            normalizedName: "old monk xxx rum",
            category: "RUM",
            sizeMl: 750,
            strengthProof: 75,
            mrp: 640,
          },
          {
            productCode: "11010132X",
            rawDescription: "OLD MONK XXX RUM",
            cleanName: "Old Monk XXX Rum",
            normalizedName: "old monk xxx rum",
            category: "RUM",
            sizeMl: 375,
            strengthProof: 75,
            mrp: 330,
          },
        ],
        flaggedRows: [],
      },
      existingListings,
      existingBottles,
    });

    expect(diff.toUpdate).toHaveLength(1);
    expect(diff.toUpdate[0]).toMatchObject({ productCode: "11010131X", previousMrp: 620, newMrp: 640 });
    expect(diff.toCreate).toHaveLength(1);
    expect(diff.toCreate[0].matchedBottleId).toBe("b-oldmonk");
    // Crucial: BEER_WINE row must NOT be deactivated when importing IMFL
    expect(diff.toDeactivate).toHaveLength(0);
  });

  it("deactivates missing rows ONLY within the uploaded (stateCode, listType) scope", () => {
    const diff = computeImportDiff({
      stateCode: "KL",
      listType: "BEER_WINE",
      parsed: { rows: [], flaggedRows: [] },
      existingListings,
      existingBottles,
    });
    expect(diff.toDeactivate.map((d) => d.productCode)).toEqual(["99001"]);
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm test -- tests/kerala-bevco-parser.test.ts tests/import-diff.test.ts`
Expected: FAIL with missing parser and import-diff modules.

- [ ] **Step 3: Implement parser registry, Kerala BEVCO parser, normalizer, and import-diff engine**

- `src/lib/parsers/normalize.ts`: Strip volume suffixes (`750ML`, `180 ML`, `1L`), normalize whitespace/punctuation, infer `BottleCategory` from keywords (`WHISKY|WHISKEY|SCOTCH|MALT`, `BRANDY`, `RUM`, `GIN`, `VODKA`, `BEER|LAGER|STOUT`, `WINE`, `LIQUEUR`), and Title-Case display names.
- `src/lib/parsers/kerala-bevco.ts`: Extract text with `unpdf` (`extractText`), skip headers/page-number/summary lines, match BEVCO tabular rows (`Sl.No? + ProductCode + Description + SizeMl + numeric trailing columns ending in FL-1 MRP`), parse comma-separated decimals to rounded integer INR (`Math.round`), reject `mrp <= 0`, deduplicate duplicate product codes within one PDF into `flaggedRows`, and emit unparseable candidate rows into `flaggedRows`.
- `src/lib/import-diff.ts`: Filter `existingListings` strictly to `stateCode` AND (unless `listType === "ALL"`) `listType`; compute `toCreate` (linking to existing or newly-batched `Bottle` by `normalizedName`), `toUpdate` (recording `previousMrp` when `mrp` changed or reactivating `isActive: false` rows), `unchangedCount`, `toDeactivate`, and `flaggedRows`. Implement `applyImportDiff` in `prisma.$transaction` creating missing Master Bottles, upserting `StateListing` rows, setting `isActive: false` on `toDeactivate`, updating `State.lastImportedAt`, and inserting an `ImportLog`.

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm test -- tests/kerala-bevco-parser.test.ts tests/import-diff.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/lib/parsers src/lib/import-diff.ts tests/kerala-bevco-parser.test.ts tests/import-diff.test.ts
git commit -m "feat: add deterministic Kerala BEVCO PDF parser and list-scoped import diff engine"
```

---

### Task 9: Admin Governance Panel (`/admin` — Import, Bottle Cleanup/Merge, Curator Badges & Moderation)

**Files:**
- Create: `src/lib/admin-merge.ts`, `src/lib/admin-pdf-guard.ts`
- Create: `src/app/api/admin/import/preview/route.ts`, `src/app/api/admin/import/confirm/route.ts`
- Create: `src/app/api/admin/bottles/route.ts`, `src/app/api/admin/bottles/[id]/route.ts`, `src/app/api/admin/bottles/merge/route.ts`
- Create: `src/app/api/admin/users/route.ts`, `src/app/api/admin/users/[id]/role/route.ts`
- Create: `src/app/api/admin/moderation/route.ts`
- Create: `src/components/AdminImportTab.tsx`, `src/components/AdminBottlesTab.tsx`, `src/components/AdminGovernanceTab.tsx`
- Create: `src/app/(app)/admin/page.tsx`
- Test: `tests/admin-governance.test.ts`

**Interfaces:**
- Consumes: `requireRole` (`src/lib/auth.ts`), `getStateParser` (`src/lib/parsers`), `computeImportDiff`, `applyImportDiff` (`src/lib/import-diff.ts`), `recalculateBottleAggregates` (`src/lib/bottle-aggregates.ts`), `optionalSafeUrlSchema` (`src/lib/url-safety.ts`)
- Produces:
  - `src/lib/admin-pdf-guard.ts`: `export function validatePdfUpload(file: { name: string; size: number; bytes: Uint8Array }): void` (checks `%PDF-` magic header and `size <= 4 * 1024 * 1024` for serverless safety)
  - `src/lib/admin-merge.ts`: `export function resolveMergeCollisions(sourceUserIds: string[], targetUserIds: string[]): { toReassign: string[]; toDropDuplicates: string[] }` and `export async function mergeBottles(db: PrismaClient, sourceBottleId: string, targetBottleId: string): Promise<void>`
  - `src/lib/admin-roles.ts`: `export function validateRoleChange(input: { actorId: string; targetUserId: string; targetCurrentRole: UserRole; nextRole: UserRole; adminCount: number }): void`

- [ ] **Step 1: Write the failing test `tests/admin-governance.test.ts`**

```ts
import { describe, expect, it } from "vitest";
import { resolveMergeCollisions } from "@/lib/admin-merge";
import { validatePdfUpload } from "@/lib/admin-pdf-guard";
import { validateRoleChange } from "@/lib/admin-roles";

describe("admin governance safety rules (Review Focus #3 & #5)", () => {
  it("drops colliding (bottleId, userId) rows on source when merging duplicate bottles", () => {
    const plan = resolveMergeCollisions(["u1", "u2", "u3"], ["u2", "u4"]);
    expect(plan.toReassign).toEqual(["u1", "u3"]);
    expect(plan.toDropDuplicates).toEqual(["u2"]);
  });

  it("rejects non-PDF files and oversized uploads (>4MB)", () => {
    expect(() =>
      validatePdfUpload({
        name: "fake.pdf",
        size: 100,
        bytes: new TextEncoder().encode("<html>not pdf</html>"),
      })
    ).toThrow(/pdf/i);

    expect(() =>
      validatePdfUpload({
        name: "huge.pdf",
        size: 5 * 1024 * 1024,
        bytes: new TextEncoder().encode("%PDF-1.7"),
      })
    ).toThrow(/size|4\s*mb/i);

    expect(() =>
      validatePdfUpload({
        name: "bevco.pdf",
        size: 1024,
        bytes: new TextEncoder().encode("%PDF-1.7\n..."),
      })
    ).not.toThrow();
  });

  it("prevents demoting the last remaining ADMIN", () => {
    expect(() =>
      validateRoleChange({
        actorId: "a1",
        targetUserId: "a1",
        targetCurrentRole: "ADMIN",
        nextRole: "MEMBER",
        adminCount: 1,
      })
    ).toThrow(/last admin/i);

    expect(() =>
      validateRoleChange({
        actorId: "a1",
        targetUserId: "u2",
        targetCurrentRole: "MEMBER",
        nextRole: "CURATOR",
        adminCount: 1,
      })
    ).not.toThrow();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npm test -- tests/admin-governance.test.ts`
Expected: FAIL with missing admin helper modules.

- [ ] **Step 3: Implement admin helpers, role-guarded API routes, and 3-tab `/admin` UI**

- Every `/api/admin/**` route and `/app/(app)/admin/page.tsx` enforces `requireRole(["ADMIN"])` first (`403` / redirect to `/catalog` for non-Admins).
- `src/lib/admin-merge.ts`: Inside `prisma.$transaction`, reassigns `StateListing` & `Recipe` rows from `sourceBottleId` → `targetBottleId`, uses `resolveMergeCollisions` to delete colliding `Review` and `FavoriteBottle` rows before reassigning non-colliding ones, merges `curatedTastingNotes`/`curatedOccasions`, calls `recalculateBottleAggregates(tx, targetBottleId)`, and deletes `sourceBottleId`.
- `src/app/api/admin/import/preview/route.ts` + `confirm/route.ts`: Validates PDF upload (`validatePdfUpload`), parses with `getStateParser(stateCode)`, runs `computeImportDiff`, returns preview JSON (counts + rows); `confirm` executes `applyImportDiff` and records `ImportLog`.
- `src/app/api/admin/moderation/route.ts`: Allows `ADMIN` to list recent reviews/recipes and delete abusive items (recalculating `Bottle` aggregates transactionally whenever a review is deleted).
- `src/app/(app)/admin/page.tsx`: 3 clean accessible tabs—**Import Price List** (State + List Type selector, PDF upload, preview diff table with Price Updates / New / Unavailable / Flagged counts, Confirm button + recent `ImportLog` history), **Master Bottle Cleanup** (search, inline edit notes/occasions/name/category/imageUrl, merge duplicate tool), and **Curator Badges & Moderation** (user search + 1-click Member ↔ Curator toggle + review/recipe moderation list).

- [ ] **Step 4: Run test to verify it passes**

Run: `npm test -- tests/admin-governance.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/lib/admin-merge.ts src/lib/admin-pdf-guard.ts src/lib/admin-roles.ts src/app/api/admin src/components/AdminImportTab.tsx src/components/AdminBottlesTab.tsx src/components/AdminGovernanceTab.tsx "src/app/(app)/admin" tests/admin-governance.test.ts
git commit -m "feat: add Admin governance panel (PDF import, bottle cleanup/merge, Curator badges, moderation)"
```

---

### Task 10: Full Verification, Live Smoke Check & `GEMINI.md` Final Sync

**Files:**
- Modify: `GEMINI.md` (verify every folder, API route, script, and data flow matches final V1 codebase)
- Modify: `docs/superpowers/specs/2026-12-11-sipledger-design.md` (note `src/proxy.ts` convention if needed, keeping spec & code aligned)

**Interfaces:**
- Consumes: all prior tasks
- Produces: verified production build, passing full test suite, zero lint errors, and up-to-date `GEMINI.md`.

- [ ] **Step 1: Run full automated verification suite**

Run:
1. `npm test` (Expected: all test suites across Tasks 1–9 PASS)
2. `npm run lint` (Expected: 0 errors)
3. `npm run build` (Expected: Next.js production build succeeds cleanly with zero TypeScript errors)

- [ ] **Step 2: Verify database migration & seed (when `DATABASE_URL` is configured)**

If `.env` has a reachable PostgreSQL `DATABASE_URL`:
1. `npm run db:push` (Expected: schema synced cleanly)
2. `npm run db:seed` (Expected: idempotent seed completes with Kerala state, bottles, Curator & Member accounts/recipes)
3. Verify login-gating, `/catalog` filtering, `/bottles/[slug]`, `/recipes`, `/settings/profile`, and `/admin` live in Chrome DevTools (checking console errors, accessibility landmarks, and responsive layout).
If no `DATABASE_URL` is configured yet, document exact 3-step free Neon/Supabase setup commands in `GEMINI.md` so the user can plug in their free Postgres URL immediately.

- [ ] **Step 3: Sync `GEMINI.md` and commit**

Ensure `GEMINI.md` accurately lists every folder, key file, role rule, PDF import flow, and `npm` command.
```bash
git add GEMINI.md
git commit -m "docs: finalize GEMINI.md project map for SipLedger V1"
```
