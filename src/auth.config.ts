import type { DefaultSession, NextAuthConfig } from "next-auth";
import type {} from "next-auth/jwt";
import Google from "next-auth/providers/google";
import type { UserRole } from "@/generated/prisma/enums";

declare module "next-auth" {
  interface Session {
    user: {
      userId?: string;
      role?: UserRole;
      ageVerified?: boolean;
    } & DefaultSession["user"];
  }

  interface User {
    role?: UserRole;
    ageVerified?: boolean;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    userId?: string;
    role?: UserRole;
    ageVerified?: boolean;
  }
}

const providers: NextAuthConfig["providers"] = [];

if (process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET) {
  providers.push(
    Google({
      clientId: process.env.AUTH_GOOGLE_ID,
      clientSecret: process.env.AUTH_GOOGLE_SECRET,
    })
  );
}

export const authConfig: NextAuthConfig = {
  providers,
  session: {
    strategy: "jwt",
  },
  pages: {
    signIn: "/login",
  },
  callbacks: {
    jwt({ token, user }) {
      if (user) {
        if (user.id) {
          token.userId = user.id;
        }
        if (user.role) {
          token.role = user.role;
        }
        if (typeof user.ageVerified === "boolean") {
          token.ageVerified = user.ageVerified;
        }
      }
      return token;
    },
    session({ session, token }) {
      if (session.user) {
        session.user.userId = token.userId ?? token.sub;
        session.user.role = token.role;
        session.user.ageVerified = Boolean(token.ageVerified);
      }
      return session;
    },
  },
};
