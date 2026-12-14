import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { Prisma } from "@/generated/prisma/client";
import {
  DEFAULT_LEGAL_DRINKING_AGE,
  isLegalDrinkingAge,
} from "@/lib/age";
import { handleApiError } from "@/lib/auth";
import { prisma } from "@/lib/db";

const verifyAgePayloadSchema = z.object({
  dateOfBirth: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Date of birth must be YYYY-MM-DD"),
  homeStateCode: z
    .string()
    .trim()
    .toUpperCase()
    .min(2)
    .max(10)
    .default("KL"),
  ageConfirmed: z.literal(true, {
    errorMap: () => ({
      message: "You must confirm that you meet the legal drinking age",
    }),
  }),
});

export async function POST(req: Request): Promise<NextResponse> {
  const session = await auth();
  const userId = session?.user?.userId;
  if (!userId) {
    return NextResponse.json(
      { error: "Authentication required" },
      { status: 401 }
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  try {
    const parsed = verifyAgePayloadSchema.parse(rawBody);

    const state = await prisma.state.findUnique({
      where: { code: parsed.homeStateCode },
      select: { name: true, legalDrinkingAge: true },
    });

    const minAge = state?.legalDrinkingAge ?? DEFAULT_LEGAL_DRINKING_AGE;
    if (!isLegalDrinkingAge(parsed.dateOfBirth, minAge)) {
      return NextResponse.json(
        {
          error: `You must be at least ${minAge} years old in ${state?.name ?? parsed.homeStateCode} to access SipLedger.`,
        },
        { status: 400 }
      );
    }

    const updated = await prisma.user.update({
      where: { id: userId },
      data: {
        dateOfBirth: new Date(`${parsed.dateOfBirth}T00:00:00.000Z`),
        homeStateCode: parsed.homeStateCode,
        ageVerifiedAt: new Date(),
      },
      select: {
        homeStateCode: true,
        ageVerifiedAt: true,
      },
    });

    return NextResponse.json(
      {
        verified: true,
        homeStateCode: updated.homeStateCode,
        ageVerifiedAt: updated.ageVerifiedAt,
      },
      { status: 200 }
    );
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    }
    return handleApiError(error);
  }
}
