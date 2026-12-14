import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { defaultLocale, locales, type Locale } from "./lib/i18n/config";

function getPreferredLocale(request: NextRequest): Locale {
  const acceptLanguage = request.headers.get("accept-language") || "";
  const firstTag = acceptLanguage.split(",")[0]?.trim().toLowerCase() || "";
  if (firstTag.startsWith("en")) {
    return "en";
  }
  return defaultLocale;
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Admin routes protection
  if (pathname.startsWith("/admin") || pathname.startsWith("/api/admin")) {
    const isAdminLoginPage = pathname === "/admin/login";
    const isAdminAuthRoute =
      pathname.startsWith("/api/admin/login") || pathname.startsWith("/api/admin/logout");
    const hasAdminSession = request.cookies.has("sendiko_admin_session");

    if (!isAdminLoginPage && !isAdminAuthRoute && !hasAdminSession) {
      if (pathname.startsWith("/api/admin/")) {
        return NextResponse.json({ error: "Authentication required." }, { status: 401 });
      }
      return NextResponse.redirect(new URL("/admin/login", request.url));
    }

    if (isAdminLoginPage && hasAdminSession) {
      return NextResponse.redirect(new URL("/admin", request.url));
    }

    return NextResponse.next();
  }

  // Customer API routes protection
  if (pathname.startsWith("/api/account")) {
    const isCustomerPublicApi =
      pathname === "/api/account/login" || pathname === "/api/account/register";
    const hasCustomerSession = request.cookies.has("sendiko_customer_session");

    if (!isCustomerPublicApi && !hasCustomerSession) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    }

    return NextResponse.next();
  }

  // Localized customer account routes protection (/id/account/*, /en/account/*)
  const matchedLocale = locales.find(
    (locale) => pathname === `/${locale}/account` || pathname.startsWith(`/${locale}/account/`),
  );
  if (matchedLocale) {
    const isCustomerAuthPage =
      pathname === `/${matchedLocale}/account/login` ||
      pathname === `/${matchedLocale}/account/register`;
    const hasCustomerSession = request.cookies.has("sendiko_customer_session");

    if (isCustomerAuthPage && hasCustomerSession) {
      return NextResponse.redirect(new URL(`/${matchedLocale}/account`, request.url));
    }

    if (!isCustomerAuthPage && !hasCustomerSession) {
      return NextResponse.redirect(new URL(`/${matchedLocale}/account/login`, request.url));
    }

    return NextResponse.next();
  }

  // Redirect unprefixed public routes to /id/... or /en/...
  const hasLocalePrefix = locales.some(
    (locale) => pathname === `/${locale}` || pathname.startsWith(`/${locale}/`),
  );
  if (!hasLocalePrefix) {
    const preferredLocale = getPreferredLocale(request);
    const targetUrl = request.nextUrl.clone();
    targetUrl.pathname = pathname === "/" ? `/${preferredLocale}` : `/${preferredLocale}${pathname}`;
    return NextResponse.redirect(targetUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/",
    "/order",
    "/account",
    "/account/:path*",
    "/invoice/:path*",
    "/id/account",
    "/id/account/:path*",
    "/en/account",
    "/en/account/:path*",
    "/admin/:path*",
    "/api/admin/:path*",
    "/api/account",
    "/api/account/:path*",
  ],
};
