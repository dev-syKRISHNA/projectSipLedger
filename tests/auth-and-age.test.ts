import { describe, expect, it } from "vitest";
import { z } from "zod";
import {
  calculateAge,
  DEFAULT_LEGAL_DRINKING_AGE,
  isLegalDrinkingAge,
} from "@/lib/age";
import { AuthError, handleApiError, resolveProxyAction } from "@/lib/auth";

describe("age verification boundaries (Review Focus #2)", () => {
  const refDate = new Date("2026-12-11T12:00:00Z");

  it("exports default legal drinking age of 21", () => {
    expect(DEFAULT_LEGAL_DRINKING_AGE).toBe(21);
  });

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

  it("rejects invalid calendar dates, malformed strings, and future DOBs", () => {
    expect(() => calculateAge("2000-02-30", refDate)).toThrow();
    expect(() => calculateAge("2026-13-01", refDate)).toThrow();
    expect(() => calculateAge("not-a-date", refDate)).toThrow();
    expect(() => calculateAge("2026-12-12", refDate)).toThrow();

    expect(isLegalDrinkingAge("2000-02-30", 21, refDate)).toBe(false);
    expect(isLegalDrinkingAge("not-a-date", 21, refDate)).toBe(false);
    expect(isLegalDrinkingAge("2026-12-12", 21, refDate)).toBe(false);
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
    expect(resolveProxyAction("/verify-age", null)).toEqual({ type: "redirect", to: "/login" });
    expect(resolveProxyAction("/api/catalog", null)).toEqual({ type: "json401" });
  });

  it("redirects authenticated users missing age verification to /verify-age", () => {
    const unverified = { userId: "u1", ageVerified: false, role: "MEMBER" as const };
    expect(resolveProxyAction("/", unverified)).toEqual({ type: "next" });
    expect(resolveProxyAction("/catalog", unverified)).toEqual({ type: "redirect", to: "/verify-age" });
    expect(resolveProxyAction("/login", unverified)).toEqual({ type: "redirect", to: "/verify-age" });
    expect(resolveProxyAction("/signup", unverified)).toEqual({ type: "redirect", to: "/verify-age" });
    expect(resolveProxyAction("/verify-age", unverified)).toEqual({ type: "next" });
    expect(resolveProxyAction("/api/auth/verify-age", unverified)).toEqual({ type: "next" });
    expect(resolveProxyAction("/api/catalog", unverified)).toEqual({ type: "json403" });
  });

  it("redirects verified users away from /login, /signup, and /verify-age to /catalog", () => {
    const verified = { userId: "u1", ageVerified: true, role: "MEMBER" as const };
    expect(resolveProxyAction("/login", verified)).toEqual({ type: "redirect", to: "/catalog" });
    expect(resolveProxyAction("/signup", verified)).toEqual({ type: "redirect", to: "/catalog" });
    expect(resolveProxyAction("/verify-age", verified)).toEqual({ type: "redirect", to: "/catalog" });
    expect(resolveProxyAction("/catalog", verified)).toEqual({ type: "next" });
  });

  it("enforces /admin and /api/admin/* gating for MEMBER/CURATOR vs ADMIN", () => {
    const member = { userId: "u1", ageVerified: true, role: "MEMBER" as const };
    const curator = { userId: "u2", ageVerified: true, role: "CURATOR" as const };
    const admin = { userId: "u3", ageVerified: true, role: "ADMIN" as const };

    expect(resolveProxyAction("/admin", member)).toEqual({ type: "redirect", to: "/catalog" });
    expect(resolveProxyAction("/admin/imports", curator)).toEqual({ type: "redirect", to: "/catalog" });
    expect(resolveProxyAction("/api/admin", member)).toEqual({ type: "json403" });
    expect(resolveProxyAction("/api/admin/imports", curator)).toEqual({ type: "json403" });

    expect(resolveProxyAction("/admin", admin)).toEqual({ type: "next" });
    expect(resolveProxyAction("/admin/imports", admin)).toEqual({ type: "next" });
    expect(resolveProxyAction("/api/admin", admin)).toEqual({ type: "next" });
    expect(resolveProxyAction("/api/admin/imports", admin)).toEqual({ type: "next" });
  });
});

describe("AuthError and handleApiError", () => {
  it("formats AuthError 401 and 403 responses", async () => {
    const err401 = new AuthError(401, "Authentication required");
    expect(err401.status).toBe(401);
    const res401 = handleApiError(err401);
    expect(res401.status).toBe(401);
    await expect(res401.json()).resolves.toEqual({ error: "Authentication required" });

    const err403 = new AuthError(403, "Admin role required");
    expect(err403.status).toBe(403);
    const res403 = handleApiError(err403);
    expect(res403.status).toBe(403);
    await expect(res403.json()).resolves.toEqual({ error: "Admin role required" });
  });

  it("formats Zod validation errors as 400 and unexpected errors as 500", async () => {
    const parsed = z.object({ email: z.string().email() }).safeParse({ email: "bad" });
    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      const res400 = handleApiError(parsed.error);
      expect(res400.status).toBe(400);
      const body = (await res400.json()) as { error: string; details?: unknown };
      expect(body.error).toBe("Validation failed");
      expect(body.details).toBeDefined();
    }

    const res500 = handleApiError(new Error("Database offline"));
    expect(res500.status).toBe(500);
    await expect(res500.json()).resolves.toEqual({ error: "Internal server error" });
  });
});
