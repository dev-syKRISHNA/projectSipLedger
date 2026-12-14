import type { UserRole } from "@/generated/prisma/enums";

export type ProxySessionInfo = {
  userId?: string;
  ageVerified?: boolean;
  role?: UserRole;
} | null;

export type ProxyAction =
  | { type: "next" }
  | { type: "redirect"; to: string }
  | { type: "json401" }
  | { type: "json403" };

function isAuthApiPath(pathname: string): boolean {
  return pathname === "/api/auth" || pathname.startsWith("/api/auth/");
}

function isApiPath(pathname: string): boolean {
  return pathname === "/api" || pathname.startsWith("/api/");
}

function isAdminPagePath(pathname: string): boolean {
  return pathname === "/admin" || pathname.startsWith("/admin/");
}

function isAdminApiPath(pathname: string): boolean {
  return pathname === "/api/admin" || pathname.startsWith("/api/admin/");
}

export function resolveProxyAction(
  pathname: string,
  session: ProxySessionInfo
): ProxyAction {
  const isAuthApi = isAuthApiPath(pathname);
  const isApi = isApiPath(pathname);

  if (!session?.userId) {
    if (
      pathname === "/" ||
      pathname === "/login" ||
      pathname === "/signup" ||
      isAuthApi
    ) {
      return { type: "next" };
    }
    if (isApi) {
      return { type: "json401" };
    }
    return { type: "redirect", to: "/login" };
  }

  if (!session.ageVerified) {
    if (pathname === "/" || pathname === "/verify-age" || isAuthApi) {
      return { type: "next" };
    }
    if (pathname === "/login" || pathname === "/signup") {
      return { type: "redirect", to: "/verify-age" };
    }
    if (isApi) {
      return { type: "json403" };
    }
    return { type: "redirect", to: "/verify-age" };
  }

  if (
    pathname === "/login" ||
    pathname === "/signup" ||
    pathname === "/verify-age"
  ) {
    return { type: "redirect", to: "/catalog" };
  }

  if (isAdminPagePath(pathname) && session.role !== "ADMIN") {
    return { type: "redirect", to: "/catalog" };
  }

  if (isAdminApiPath(pathname) && session.role !== "ADMIN") {
    return { type: "json403" };
  }

  return { type: "next" };
}
