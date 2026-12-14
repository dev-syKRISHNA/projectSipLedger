import NextAuth from "next-auth";
import { NextResponse } from "next/server";
import { authConfig } from "@/auth.config";
import { resolveProxyAction, type ProxySessionInfo } from "@/lib/proxy-rules";

const { auth } = NextAuth(authConfig);

export const proxy = auth((req) => {
  const session: ProxySessionInfo = req.auth?.user
    ? {
        userId: req.auth.user.userId,
        ageVerified: req.auth.user.ageVerified,
        role: req.auth.user.role,
      }
    : null;

  const action = resolveProxyAction(req.nextUrl.pathname, session);

  switch (action.type) {
    case "redirect":
      return NextResponse.redirect(new URL(action.to, req.url));
    case "json401":
      return NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      );
    case "json403":
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    case "next":
      return NextResponse.next();
  }
});

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
