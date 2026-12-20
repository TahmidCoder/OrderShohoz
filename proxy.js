import NextAuth from "next-auth";
import { authConfig } from "./lib/auth.config";
import dbConnect from "./lib/mongodb";
import User from "./models/User";
import { NextResponse } from "next/server";

const { auth } = NextAuth(authConfig);

const dashboardApiPrefixes = [
  "/api/products",
  "/api/orders",
  "/api/customers",
  "/api/forms",
  "/api/analytics",
  "/api/notifications",
  "/api/user/profile",
  "/api/user/branding",
  "/api/upload",
];

const proxyHandler = auth(async (request) => {
  const pathname = request.nextUrl.pathname;
  const origin = request.headers.get('origin');
  if (pathname.startsWith('/api/') && origin) {
    try {
      if (new URL(origin).origin !== request.nextUrl.origin) {
        return NextResponse.json({ error: 'Cross-origin requests are not allowed' }, { status: 403 });
      }
    } catch {
      return NextResponse.json({ error: 'Invalid request origin' }, { status: 403 });
    }
  }
  const isDashboardApi = dashboardApiPrefixes.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );

  if (!isDashboardApi) return;

  if (!request.auth?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    await dbConnect();
    const user = await User.findById(request.auth.user.id).select(
      "plan planExpiresAt trialExpiresAt"
    );
    if (!user) {
      return NextResponse.json({ error: "Account not found" }, { status: 403 });
    }

    const now = Date.now();
    const trialActive = Boolean(
      user.trialExpiresAt && new Date(user.trialExpiresAt).getTime() > now
    );
    const paidActive = Boolean(
      user.plan === "pro" &&
        user.planExpiresAt &&
        new Date(user.planExpiresAt).getTime() > now
    );

    if (!trialActive && !paidActive) {
      return NextResponse.json(
        { error: "Subscription inactive" },
        { status: 403 }
      );
    }
  } catch (error) {
    console.error("Subscription proxy check failed:", error);
    return NextResponse.json(
      { error: "Unable to verify account access" },
      { status: 403 }
    );
  }
});

export const proxy = proxyHandler;
export default proxyHandler;

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/upgrade/:path*",
    "/settings",
    "/login",
    "/signup",
    "/api/products/:path*",
    "/api/orders/:path*",
    "/api/customers/:path*",
    "/api/forms/:path*",
    "/api/analytics/:path*",
    "/api/notifications/:path*",
    "/api/user/profile",
    "/api/user/branding",
    "/api/upload/:path*",
  ],
};
