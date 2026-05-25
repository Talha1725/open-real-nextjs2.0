"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import {
    INVESTOR_OVERVIEW_NAV,
    isInvestorNavActive,
    resolveInvestorNavHref,
} from "@/lib/constants/investor-overview-nav";
import { useTenantConfig } from "@/lib/hooks/use-tenant-config";
import { cn } from "@/lib/utils";

export function InvestorOverviewSidebarNav() {
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const categoryParam = searchParams.get("category");
    const { accentColor, colors, text } = useTenantConfig();
    const primary = colors.primary ?? accentColor;
    const inactiveColor = text.secondary ?? "rgba(255, 255, 255, 0.55)";
    const labelColor = text.primary ?? "#ffffff";

    return (
        <nav className="flex flex-col gap-0.5 px-2 pb-4" aria-label="Investor overview">
            {INVESTOR_OVERVIEW_NAV.map((item) => {
                const href = resolveInvestorNavHref(item);
                const isActive = isInvestorNavActive(item, pathname, categoryParam);
                const Icon = item.icon;

                return (
                    <Link
                        key={item.label}
                        href={href}
                        className={cn(
                            "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-base focus-visible:ring-offset-2 focus-visible:ring-offset-card",
                            !isActive && "hover:opacity-90",
                        )}
                        style={{
                            color: isActive ? labelColor : inactiveColor,
                            backgroundColor: isActive
                                ? `color-mix(in srgb, ${primary} 32%, transparent)`
                                : "transparent",
                        }}
                    >
                        <Icon className="h-5 w-5 shrink-0" aria-hidden />
                        <span className="truncate">{item.label}</span>
                    </Link>
                );
            })}
        </nav>
    );
}
