import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import type { UserRole } from "@/generated/prisma/enums";

export {
  resolveProxyAction,
  type ProxyAction,
  type ProxySessionInfo,
} from "./proxy-rules";

export type AuthenticatedUser = {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  handle: string | null;
  homeStateCode: string;
  ageVerifiedAt: Date | null;
};

export class AuthError extends Error {
  public readonly status: 401 | 403;

  constructor(status: 401 | 403, message?: string) {
    super(
      message ?? (status === 401 ? "Authentication required" : "Forbidden")
    );
    this.name = "AuthError";
    this.status = status;
  }
}

export async function getCurrentUser(): Promise<AuthenticatedUser | null> {
  const session = await auth();
  const userId = session?.user?.userId;
  if (!userId) {
    return null;
  }

  return prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      handle: true,
      homeStateCode: true,
      ageVerifiedAt: true,
    },
  });
}

export async function requireAuthenticatedUser(): Promise<AuthenticatedUser> {
  const user = await getCurrentUser();
  if (!user) {
    throw new AuthError(401, "Authentication required");
  }
  if (!user.ageVerifiedAt) {
    throw new AuthError(403, "Age verification required");
  }
  return user;
}

export async function requireRole(
  allowed: UserRole[]
): Promise<AuthenticatedUser> {
  const user = await requireAuthenticatedUser();
  if (!allowed.includes(user.role)) {
    throw new AuthError(403, "Insufficient permissions");
  }
  return user;
}

export function handleApiError(error: unknown): NextResponse {
  if (error instanceof AuthError) {
    return NextResponse.json(
      { error: error.message },
      { status: error.status }
    );
  }

  if (error instanceof ZodError) {
    return NextResponse.json(
      { error: "Validation failed", details: error.flatten() },
      { status: 400 }
    );
  }

  if (process.env.NODE_ENV !== "test") {
    console.error("Unhandled API error:", error);
  }

  return NextResponse.json(
    { error: "Internal server error" },
    { status: 500 }
  );
}
