"use client";

import React, { Suspense } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
    adminNavItems,
    authenticatedNavItems,
    issuerNavItems,
    navItems,
    superAdminNavItems,
} from "@/lib/constants/navigation";
import { useAuth } from "@/components/auth/auth-provider";
import { useTenantConfig } from "@/lib/hooks/use-tenant-config";
import { InvestorOverviewSidebarNav } from "@/components/dashboard/investor-overview-sidebar-nav";
import { LogOut } from "lucide-react";
import { cn } from "@/lib/utils";

function getDisplayLabel(label: string) {
    if (label === "Home") return "Dashboard";
    if (label === "Account Settings") return "Settings";
    return label;
}

function isNavItemActive(pathname: string, href: string) {
    return pathname === href || pathname.startsWith(`${href}/`);
}

function isHomeNavItem(label: string) {
    return (
        label === "Market Overview" ||
        label === "Home" ||
        label === "Dashboard" ||
        label === "Platform"
    );
}

export function Sidebar() {
    const pathname = usePathname();
    const { isAuthenticated, user, isAdmin, isIssuer, isSuperAdmin, logout } = useAuth();
    const { logoUrl, tenantName, text } = useTenantConfig();

    let currentNavItems = navItems;
    let homeHref = "/overview";
    let portalLabel = "Public Portal";
    let isInvestorPortal = false;

    // Legacy flag (kept for future buyer-portal sidebar re-enable)
    // const isBuyer = pathname.startsWith("/buyer");
    const isStaffPortal = Boolean(isAuthenticated && (isSuperAdmin || isAdmin || isIssuer));

    // Legacy routing order (kept verbatim for future use).
    //
    // if (isBuyer && isAuthenticated) {
    //     currentNavItems = buyerNavItems;
    //     homeHref = "/buyer/home";
    //     portalLabel = "Buyer Portal";
    // } else if (isStaffPortal) {
    //     if (isSuperAdmin) {
    //         currentNavItems = superAdminNavItems;
    //         homeHref = "/super-admin";
    //         portalLabel = "Super Admin";
    //     } else if (isAdmin) {
    //         currentNavItems = adminNavItems;
    //         homeHref = "/admin";
    //         portalLabel = "Tenant Admin";
    //     } else {
    //         currentNavItems = issuerNavItems;
    //         homeHref = "/issuer/dashboard";
    //         portalLabel = "Issuer Portal";
    //     }
    // } else if (!isAuthenticated) {
    //     currentNavItems = navItems;
    //     homeHref = "/overview";
    //     portalLabel = "Public Portal";
    //     isInvestorPortal = true;
    // } else {
    //     currentNavItems = authenticatedNavItems;
    //     homeHref = user?.role === "VERIFIED" ? "/home/verified" : "/home";
    //     portalLabel = "Investor Portal";
    // }

    if (isStaffPortal) {
        if (isSuperAdmin) {
            currentNavItems = superAdminNavItems;
            homeHref = "/super-admin";
            portalLabel = "Super Admin";
        } else if (isAdmin) {
            currentNavItems = adminNavItems;
            homeHref = "/admin";
            portalLabel = "Tenant Admin";
        } else {
            currentNavItems = issuerNavItems;
            homeHref = "/issuer/dashboard";
            portalLabel = "Issuer Portal";
        }
    } else if (!isAuthenticated) {
        currentNavItems = navItems;
        homeHref = "/overview";
        portalLabel = "Public Portal";
        isInvestorPortal = true;
    } else {
        currentNavItems = authenticatedNavItems;
        homeHref = user?.role === "VERIFIED" ? "/home/verified" : "/home";
        portalLabel = "Investor Portal";
    }

    // NOTE: Intentionally disabled for now.
    // We keep the investor sidebar even on `/buyer/*` routes to avoid switching navigation context.
    // If we later want a dedicated Buyer Portal sidebar, re-enable this block.
    //
    // if (isBuyerRoute && isAuthenticated && !isStaffPortal) {
    //     currentNavItems = buyerNavItems;
    //     homeHref = "/buyer/home";
    //     portalLabel = "Buyer Portal";
    // }

    if (isInvestorPortal) {
        const headingMuted = text.muted ?? "rgba(161, 161, 170, 1)";

        return (
            <aside className="hidden md:flex w-[240px] bg-card shrink-0 flex-col  border-r border-white/10 min-h-screen">
                <div className="flex flex-col items-center pt-6 pb-5 px-4 ">
                    <Link href={homeHref} className="flex flex-col items-center gap-2 text-center">
                        <div className="relative">
                            <Image
                                src={logoUrl}
                                alt={tenantName}
                                className="object-contain"
                                height={71}
                                width={81}
                            />
                        </div>

                    </Link>
                </div>
                <p
                    className="px-4 pt-4 pb-2 text-xs font-medium mb-2 uppercase tracking-widest"
                    style={{ color: headingMuted }}
                >
                    Overview
                </p>
                <Suspense
                    fallback={
                        <div className="px-4 py-6 text-xs opacity-60" style={{ color: headingMuted }}>
                            Loading navigation…
                        </div>
                    }
                >
                    <InvestorOverviewSidebarNav />
                </Suspense>
                {/* <div className="mt-auto w-full border-t border-white/10 bg-white/3 py-3 flex flex-col items-center justify-center px-2">
                    <Link href={homeHref} className="flex flex-col items-center justify-center group text-center px-1">
                        <span className="font-medium italic text-sm leading-tight" style={{ color: titleColor }}>
                            {portalLabel.split(" ").map((word, idx) => (
                                <React.Fragment key={idx}>
                                    {word}
                                    <br />
                                </React.Fragment>
                            ))}
                        </span>
                    </Link>
                </div> */}
            </aside>
        );
    }

    const mainNavItems = currentNavItems.filter((item) => !["Account Settings", "Settings", "Support"].includes(item.label));
    const otherNavItems = currentNavItems.filter((item) => ["Account Settings", "Settings", "Support"].includes(item.label));
    const resolvedNavItems = currentNavItems.map((item) => ({
        item,
        href: isHomeNavItem(item.label) ? homeHref : item.href,
    }));
    const activeHref = resolvedNavItems
        .filter(({ item, href }) => isHomeNavItem(item.label) ? pathname === href : isNavItemActive(pathname, href))
        .sort((a, b) => b.href.length - a.href.length)[0]?.href;

    const renderNavItem = (item: typeof currentNavItems[number]) => {
        const isHomeItem = isHomeNavItem(item.label);
        const currentHref = isHomeItem ? homeHref : item.href;
        const isActive = activeHref === currentHref;
        const displayLabel = getDisplayLabel(item.label);

        return (
            <Link
                key={item.label}
                href={currentHref}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-base focus-visible:ring-offset-2 focus-visible:ring-offset-black",
                    isActive
                        ? "bg-[#10285c] text-white shadow-[0_0_0_1px_rgba(84,144,216,0.18)]"
                        : "text-white/72 hover:bg-white/[0.06] hover:text-white",
                )}
            >
                {typeof item.icon === "string" ? (
                    <Image
                        src={item.icon}
                        alt=""
                        width={20}
                        height={20}
                        className={cn("h-5 w-5 shrink-0 object-contain", !isActive && "opacity-80")}
                        aria-hidden
                    />
                ) : (
                    <item.icon size={20} className="shrink-0" aria-hidden />
                )}
                <span className="truncate">{displayLabel}</span>
            </Link>
        );
    };

    return (
        <aside className="hidden md:flex w-[240px] shrink-0 flex-col border-r border-white/10 bg-card text-white">
            <div className="flex flex-col items-center px-4 pb-5 pt-6">
                <Link href={homeHref} aria-label={`${tenantName} ${portalLabel}`} className="flex items-center justify-center">
                    <Image
                        src={logoUrl}
                        alt={tenantName}
                        className="object-contain"
                        height={71}
                        width={81}
                        priority
                    />
                </Link>
            </div>

            <nav className="flex min-h-0 flex-1 flex-col gap-5" aria-label={portalLabel}>
                <div>
                    <p className="mb-2 px-4 pb-2 pt-4 text-xs font-medium uppercase tracking-widest text-white/42">
                        Main
                    </p>
                    <div className="flex flex-col gap-0.5 px-2">
                        {mainNavItems.map(renderNavItem)}
                    </div>
                </div>

                {otherNavItems.length > 0 ? (
                    <div>
                        <p className="mb-2 px-4 pb-2 pt-1 text-xs font-medium uppercase tracking-widest text-white/42">
                            Others
                        </p>
                        <div className="flex flex-col gap-0.5 px-2">
                            {otherNavItems.map(renderNavItem)}
                        </div>
                    </div>
                ) : null}
            </nav>

            {isAuthenticated ? (
                <div className="border-t border-white/10 px-2 py-3">
                    <Button
                        type="button"
                        variant="ghost"
                        className="h-auto w-full justify-start rounded-lg px-3 py-2.5 text-sm font-medium text-white/72 hover:bg-white/[0.06] hover:text-white"
                        onClick={() => logout()}
                        aria-label="Logout"
                        title="Logout"
                    >
                        <LogOut size={20} className="shrink-0" />
                        <span>Logout</span>
                    </Button>
                </div>
            ) : null}
        </aside>
    );
}
