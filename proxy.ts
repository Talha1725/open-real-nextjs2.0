import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const PROTECTED_ROUTE_PREFIXES = [
    "/home",
    "/listings",
    "/portfolio",
    "/account",
    "/support",
    "/kyb",
    "/issuer",
    "/admin",
    "/super-admin",
];

const MARKETING_ROUTES = ["/", "/overview"]; // Redirect to dashboard if logged in
const PUBLIC_CONTENT_ROUTES = ["/education", "/education/article", "/legal"]; // Accessible to everyone

const AUTH_ROUTES = [
    "/auth/login",
    "/auth/register",
    "/auth/forgot-password",
    "/auth/reset-password",
    "/auth/verify-email",
];

const AUTHENTICATED_HOME = "/home";

function matchesRoutePrefix(pathname: string, route: string) {
    return pathname === route || pathname.startsWith(`${route}/`);
}

function matchesExactOrPrefix(pathname: string, route: string) {
    return pathname === route || pathname.startsWith(`${route}/`);
}

export default function proxy(request: NextRequest) {
    const { pathname, searchParams } = request.nextUrl;

    const isListingsRoot = pathname === "/listings" || pathname === "/listings/";
    if (isListingsRoot && searchParams.get("category") === "stablecoins") {
        return NextResponse.redirect(new URL("/stablecoins", request.url));
    }
    if (pathname === "/listings/stablecoins" || pathname === "/listings/stablecoins/") {
        return NextResponse.redirect(new URL("/stablecoins", request.url));
    }
    if (isListingsRoot && searchParams.get("category") === "non-us-govt-debt") {
        return NextResponse.redirect(new URL("/non-us-govt-debt", request.url));
    }
    if (pathname === "/listings/non-us-govt-debt" || pathname === "/listings/non-us-govt-debt/") {
        return NextResponse.redirect(new URL("/non-us-govt-debt", request.url));
    }
    if (isListingsRoot && searchParams.get("category") === "us-treasuries") {
        return NextResponse.redirect(new URL("/us-treasuries", request.url));
    }
    if (pathname === "/listings/us-treasuries" || pathname === "/listings/us-treasuries/") {
        return NextResponse.redirect(new URL("/us-treasuries", request.url));
    }
    if (isListingsRoot && searchParams.get("category") === "stocks") {
        return NextResponse.redirect(new URL("/stocks", request.url));
    }
    if (pathname === "/listings/stocks" || pathname === "/listings/stocks/") {
        return NextResponse.redirect(new URL("/stocks", request.url));
    }
    if (isListingsRoot && searchParams.get("category") === "commodities") {
        return NextResponse.redirect(new URL("/commodities", request.url));
    }
    if (pathname === "/listings/commodities" || pathname === "/listings/commodities/") {
        return NextResponse.redirect(new URL("/commodities", request.url));
    }

    const isAuthenticated = request.cookies.has("or_authenticated");
    // Role-based redirects are intentionally disabled because client-writable role cookies
    // are not safe. Backend RBAC remains the source of truth.
    const roleHomePath = AUTHENTICATED_HOME;

    const isProtectedRoute = PROTECTED_ROUTE_PREFIXES.some((route) =>
        matchesRoutePrefix(pathname, route),
    );
    if (isProtectedRoute && !isAuthenticated) {
        return NextResponse.redirect(new URL("/auth/login", request.url));
    }
    // Note: do not attempt role-based route blocking here unless role is sourced from
    // a server-trusted value (e.g. HttpOnly cookie set by backend). Client-side cookies
    // are user-writable, so using them for RBAC in middleware is insecure.

    const isAuthRoute = AUTH_ROUTES.some((route) => matchesExactOrPrefix(pathname, route));
    if (isAuthRoute && isAuthenticated && pathname !== "/auth/verify-email") {
        return NextResponse.redirect(new URL(roleHomePath, request.url));
    }

    const isMarketingRoute = MARKETING_ROUTES.some((route) => matchesExactOrPrefix(pathname, route));
    if (isMarketingRoute && isAuthenticated) {
        return NextResponse.redirect(new URL(roleHomePath, request.url));
    }

    return NextResponse.next();
}

export const config = {
    matcher: ["/((?!api|_next/static|_next/image|favicon.ico|assets).*)"],
};
