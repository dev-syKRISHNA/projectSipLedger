import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import {
  DEFAULT_LEGAL_DRINKING_AGE,
  isLegalDrinkingAge,
} from "@/lib/age";
import { handleApiError } from "@/lib/auth";
import { prisma } from "@/lib/db";

const signupPayloadSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  email: z.string().trim().email("Please enter a valid email address").max(255),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128),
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
  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  try {
    const parsed = signupPayloadSchema.parse(rawBody);
    const email = parsed.email.toLowerCase();

    const state = await prisma.state.findUnique({
      where: { code: parsed.homeStateCode },
      select: { name: true, legalDrinkingAge: true },
    });

    const minAge = state?.legalDrinkingAge ?? DEFAULT_LEGAL_DRINKING_AGE;
    if (!isLegalDrinkingAge(parsed.dateOfBirth, minAge)) {
      return NextResponse.json(
        {
          error: `You must be at least ${minAge} years old in ${state?.name ?? parsed.homeStateCode} to register.`,
        },
        { status: 400 }
      );
    }

    const existingUser = await prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });
    if (existingUser) {
      return NextResponse.json(
        { error: "An account with this email already exists" },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(parsed.password, 12);
    const now = new Date();

    const user = await prisma.user.create({
      data: {
        name: parsed.name,
        email,
        passwordHash,
        dateOfBirth: new Date(`${parsed.dateOfBirth}T00:00:00.000Z`),
        homeStateCode: parsed.homeStateCode,
        role: "MEMBER",
        ageVerifiedAt: now,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        homeStateCode: true,
        ageVerifiedAt: true,
      },
    });

    return NextResponse.json({ user }, { status: 201 });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return NextResponse.json(
        { error: "An account with this email already exists" },
        { status: 409 }
      );
    }
    return handleApiError(error);
  }
}
