import { describe, expect, it } from "vitest";
import {
  BOTTLE_CATEGORIES,
  BOTTLE_SIZES_ML,
  COMPLIANCE_DISCLAIMER,
  EMPTY_NOTES_COPY,
  HOME_MIXERS,
  TASTING_NOTES,
} from "@/lib/taxonomy";
import { isSafeHttpUrl, optionalSafeUrlSchema } from "@/lib/url-safety";
import { STARTER_SEED_DATA } from "../prisma/seed-data";

describe("foundation taxonomy, url safety & starter seed", () => {
  it("pins exact compliance and empty-state copy from spec", () => {
    expect(COMPLIANCE_DISCLAIMER).toBe(
      "Official state price reference only; prices and availability are subject to local retail outlets; SipLedger does not sell or deliver alcohol."
    );
    expect(EMPTY_NOTES_COPY).toBe("No tasting notes yet—be the first to review.");
    expect(BOTTLE_SIZES_ML).toEqual([180, 375, 500, 750, 1000]);
    expect(BOTTLE_CATEGORIES.length).toBe(9);
    expect(TASTING_NOTES.length).toBeGreaterThanOrEqual(8);
    expect(HOME_MIXERS.length).toBeGreaterThanOrEqual(6);
  });

  it("allows only http/https URLs and rejects javascript/data URLs", () => {
    expect(isSafeHttpUrl("https://example.com/bottle.png")).toBe(true);
    expect(isSafeHttpUrl("http://example.com/a.jpg")).toBe(true);
    expect(isSafeHttpUrl("javascript:alert(1)")).toBe(false);
    expect(isSafeHttpUrl("data:text/html,<script>alert(1)</script>")).toBe(false);
    expect(isSafeHttpUrl("ftp://example.com/file")).toBe(false);

    expect(optionalSafeUrlSchema.parse(undefined)).toBeUndefined();
    expect(optionalSafeUrlSchema.parse(null)).toBeNull();
    expect(optionalSafeUrlSchema.parse("   ")).toBeNull();
    expect(optionalSafeUrlSchema.parse("https://example.com/avatar.png")).toBe(
      "https://example.com/avatar.png"
    );
    expect(() =>
      optionalSafeUrlSchema.parse("javascript:alert(1)")
    ).toThrow();
  });

  it("provides valid Kerala seed data with unique slugs and strict role separation", () => {
    const kerala = STARTER_SEED_DATA.states.find((s) => s.code === "KL");
    expect(kerala).toMatchObject({ name: "Kerala", legalDrinkingAge: 23 });

    const bottleSlugs = STARTER_SEED_DATA.bottles.map((b) => b.slug);
    expect(new Set(bottleSlugs).size).toBe(bottleSlugs.length);
    expect(STARTER_SEED_DATA.bottles.length).toBeGreaterThanOrEqual(10);
    expect(
      STARTER_SEED_DATA.bottles.some((b) => b.curatedTastingNotes.length === 0)
    ).toBe(true);

    const adminEmails = new Set(
      STARTER_SEED_DATA.users
        .filter((u) => u.role === "ADMIN")
        .map((u) => u.email)
    );
    const curatorEmails = new Set(
      STARTER_SEED_DATA.users
        .filter((u) => u.role === "CURATOR")
        .map((u) => u.email)
    );

    for (const review of STARTER_SEED_DATA.reviews) {
      expect(adminEmails.has(review.userEmail)).toBe(false);
    }
    for (const recipe of STARTER_SEED_DATA.recipes) {
      expect(adminEmails.has(recipe.authorEmail)).toBe(false);
      if (recipe.tier === "CURATOR_FEATURED") {
        expect(curatorEmails.has(recipe.authorEmail)).toBe(true);
      }
    }
  });
});
