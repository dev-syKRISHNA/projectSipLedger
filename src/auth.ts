import bcrypt from "bcryptjs";
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { z } from "zod";
import { authConfig } from "@/auth.config";
import { prisma } from "@/lib/db";

const credentialsSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1),
});

const jwtUserSelect = {
  id: true,
  email: true,
  name: true,
  role: true,
  ageVerifiedAt: true,
} as const;

async function findAuthoritativeUser(params: {
  trigger?: string;
  tokenUserId?: string;
  tokenEmail?: unknown;
  userId?: string;
  userEmail?: string | null;
}) {
  if (params.trigger === "update" && params.tokenUserId) {
    return prisma.user.findUnique({
      where: { id: params.tokenUserId },
      select: jwtUserSelect,
    });
  }

  const emailFromUser = params.userEmail?.trim().toLowerCase();
  if (emailFromUser) {
    return prisma.user.findUnique({
      where: { email: emailFromUser },
      select: jwtUserSelect,
    });
  }

  if (params.userId) {
    return prisma.user.findUnique({
      where: { id: params.userId },
      select: jwtUserSelect,
    });
  }

  const emailFromToken =
    typeof params.tokenEmail === "string"
      ? params.tokenEmail.trim().toLowerCase()
      : undefined;
  if (emailFromToken) {
    return prisma.user.findUnique({
      where: { email: emailFromToken },
      select: jwtUserSelect,
    });
  }

  return null;
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    ...authConfig.providers,
    Credentials({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const parsed = credentialsSchema.safeParse(credentials);
        if (!parsed.success) {
          return null;
        }

        const email = parsed.data.email.toLowerCase();
        const user = await prisma.user.findUnique({
          where: { email },
          select: {
            id: true,
            name: true,
            email: true,
            passwordHash: true,
            avatarUrl: true,
            role: true,
            ageVerifiedAt: true,
          },
        });

        if (!user || !user.passwordHash) {
          return null;
        }

        const isValid = await bcrypt.compare(
          parsed.data.password,
          user.passwordHash
        );
        if (!isValid) {
          return null;
        }

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          image: user.avatarUrl,
          role: user.role,
          ageVerified: Boolean(user.ageVerifiedAt),
        };
      },
    }),
  ],
  callbacks: {
    ...authConfig.callbacks,
    async signIn({ user, account, profile }) {
      if (!account || account.type === "credentials") {
        return true;
      }

      const rawEmail =
        user.email ?? (typeof profile?.email === "string" ? profile.email : null);
      if (!rawEmail) {
        return false;
      }

      const email = rawEmail.trim().toLowerCase();
      const existing = await prisma.user.findUnique({
        where: { email },
        select: {
          id: true,
          name: true,
          avatarUrl: true,
        },
      });

      if (existing) {
        const updates: { name?: string; avatarUrl?: string } = {};
        if (!existing.name && user.name?.trim()) {
          updates.name = user.name.trim();
        }
        if (!existing.avatarUrl && user.image) {
          updates.avatarUrl = user.image;
        }
        if (Object.keys(updates).length > 0) {
          await prisma.user.update({
            where: { id: existing.id },
            data: updates,
          });
        }
        return true;
      }

      const fallbackName = email.split("@")[0] || "Member";
      await prisma.user.upsert({
        where: { email },
        create: {
          email,
          name: user.name?.trim() || fallbackName,
          avatarUrl: user.image ?? null,
          role: "MEMBER",
          ageVerifiedAt: null,
        },
        update: {},
      });

      return true;
    },
    async jwt({ token, user, trigger }) {
      if (user || trigger === "update") {
        const dbUser = await findAuthoritativeUser({
          trigger,
          tokenUserId: token.userId,
          tokenEmail: token.email,
          userId: user?.id,
          userEmail: user?.email,
        });

        if (dbUser) {
          token.userId = dbUser.id;
          token.sub = dbUser.id;
          token.email = dbUser.email;
          token.name = dbUser.name;
          token.role = dbUser.role;
          token.ageVerified = Boolean(dbUser.ageVerifiedAt);
        }
      }

      return token;
    },
  },
});
