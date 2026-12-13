import { z } from "zod";

export function isSafeHttpUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export const optionalSafeUrlSchema: z.ZodType<string | null | undefined> = z
  .union([z.string(), z.null(), z.undefined()])
  .transform((val, ctx) => {
    if (val === undefined) return undefined;
    if (val === null) return null;
    const trimmed = val.trim();
    if (trimmed === "") return null;
    if (trimmed.length > 2048 || !isSafeHttpUrl(trimmed)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "URL must be a valid http:// or https:// address",
      });
      return z.NEVER;
    }
    return trimmed;
  });
