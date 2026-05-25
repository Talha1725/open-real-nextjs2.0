"use client";

import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { RouteGuard } from "@/components/auth/route-guard";
import type { UserRole } from "@/types/auth";

type RouteDescriptor = {
    pattern: string;
    title: string;
    description: string;
};

type SectionRouteShellProps = {
    sectionLabel: string;
    requiredRole: UserRole | UserRole[];
    slug?: string[];
    routes: RouteDescriptor[];
};

function normalizePattern(pattern: string): string[] {
    if (!pattern) return [];
    return pattern.split("/").filter(Boolean);
}

function matchesPattern(slug: string[], pattern: string): boolean {
    const patternParts = normalizePattern(pattern);
    if (slug.length !== patternParts.length) return false;

    for (let i = 0; i < patternParts.length; i += 1) {
        const patternPart = patternParts[i];
        const slugPart = slug[i];
        if (patternPart.startsWith(":")) continue;
        if (patternPart !== slugPart) return false;
    }
    return true;
}

function resolveRoute(slug: string[], routes: RouteDescriptor[]): RouteDescriptor | null {
    return routes.find((route) => matchesPattern(slug, route.pattern)) ?? null;
}

export function SectionRouteShell({
    sectionLabel,
    requiredRole,
    slug,
    routes,
}: SectionRouteShellProps) {
    const normalizedSlug = slug ?? [];
    const route = resolveRoute(normalizedSlug, routes);

    return (
        <RouteGuard requiredRole={requiredRole}>
            <DashboardLayout>
                <div className="px-4 md:px-8 pt-4 md:pt-12 w-full flex flex-col h-full">
                    <div className="rounded-2xl border border-border-subtle bg-card p-6 md:p-8 flex flex-col gap-3">
                        <p className="text-xs uppercase tracking-wider text-primary-base font-semibold">
                            {sectionLabel}
                        </p>
                        <h1 className="text-2xl md:text-3xl font-semibold text-white">
                            {route?.title ?? "Page Not Found"}
                        </h1>
                        <p className="text-sm text-txt-muted max-w-3xl">
                            {route?.description ?? "This route is not part of the configured section map."}
                        </p>
                    </div>
                </div>
            </DashboardLayout>
        </RouteGuard>
    );
}
