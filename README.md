# SipLedger

**SipLedger** is a members-only liquor catalog, grounded review platform, and two-tier cocktail & mocktail recipe book that transforms dense, unsearchable state government liquor price list PDFs (starting with **Kerala KSBC / BEVCO**) into an instant search and filtering experience.

## Key Features (V1)

- **Members-Only Access & Age Verification:** Login-gated catalog and community features with server-validated Date of Birth and legal-drinking-age checks (e.g., 23+ for Kerala).
- **Multi-State Official Price Catalog:** Separates canonical **Master Bottles** from **State Price Listings** so every bottle knows which states carry it, its official MRP across bottle sizes (`180ml`, `375ml`, `500ml`, `750ml`, `1000ml`), price per 100ml, and recent price changes.
- **Instant Filtering & Sorting:** Filter by state, name, budget range (min/max MRP), size, category, tasting notes, and Vibe/Occasion; sort by MRP, value per 100ml, or rating.
- **Member & Curator Reviews:** Short, practical tasting notes paired with mood, company, and time context tags—highlighting verified **Curators** (bartenders, whisky makers, and educators) above **Members**.
- **Two-Tier Recipe Book:**
  - **By Curators:** Featured cocktails and mocktails published directly by verified Curators.
  - **Community Picks:** Bottle-specific drink recipes shared by users with everyday home mixers, ranked by likes.
- **Admin Governance Panel (`/admin`):** Deterministic state PDF parser with list-scoped dry-run diff previews (`IMFL`, `BEER_WINE`, `FMFL`, `ALL`), Master Bottle cleanup/merging, Curator badge management, and moderation.

## Tech Stack

- **Framework:** Next.js 16 (App Router, TypeScript) & React 19
- **Styling:** Tailwind CSS v4
- **Database & ORM:** PostgreSQL + Prisma 7 (`@prisma/adapter-pg`)
- **Authentication:** Auth.js v5 (`next-auth@beta`, `bcryptjs`)
- **PDF Parsing & Validation:** `unpdf`, `zod`
- **Testing:** Vitest

## Project Documentation

- [V1 Design Specification](docs/superpowers/specs/2026-12-11-sipledger-design.md)
- [V1 Implementation Plan](docs/superpowers/plans/2026-12-11-sipledger-v1.md)

## Local Setup

> **Note:** The application scaffolding (`package.json`, `.env.example`, `prisma/`, and `src/`) is added starting in Task 1 of the implementation plan, after which the commands below apply.

1. Copy `.env.example` to `.env` and fill in your PostgreSQL `DATABASE_URL` (e.g., free Neon or Supabase) and `AUTH_SECRET`.
2. Install dependencies and generate the Prisma client:
   ```powershell
   npm install
   npm run db:generate
   ```
3. Push the schema and seed the Kerala starter catalog:
   ```powershell
   npm run db:push
   npm run db:seed
   ```
4. Start the development server or run tests:
   ```powershell
   npm run dev
   npm test
   ```

## Disclaimer

Official state price reference only; prices and availability are subject to local retail outlets; SipLedger does not sell or deliver alcohol.
