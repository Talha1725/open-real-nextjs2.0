"use client";

import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { RouteGuard } from "@/components/auth/route-guard";
import type { AdminSectionPageProps } from "@/types/admin";

export function AdminSectionPage({ title, description }: AdminSectionPageProps) {
    return (
        <RouteGuard requiredRole="ADMIN">
            <DashboardLayout>
                <div className="px-4 md:px-8 pt-4 md:pt-12 w-full flex flex-col h-full">
                    <div className="rounded-2xl border border-border-subtle bg-card p-6 md:p-8 flex flex-col gap-3">
                        <p className="text-xs uppercase tracking-wider text-primary-base font-semibold">
                            Tenant Admin
                        </p>
                        <h1 className="text-2xl md:text-3xl font-semibold text-white">{title}</h1>
                        <p className="text-sm text-txt-muted max-w-3xl">{description}</p>
                    </div>
                </div>
            </DashboardLayout>
        </RouteGuard>
    );
}
