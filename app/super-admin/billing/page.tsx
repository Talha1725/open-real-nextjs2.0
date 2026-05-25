"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { RouteGuard } from "@/components/auth/route-guard";
import { PageHeader } from "@/components/dashboard/page-header";
import { fetchTenants } from "@/lib/api/super-admin";
import type { TenantOverview } from "@/types/super-admin";
import { DataTable, type Column } from "@/components/issuer/data-table";

const TIER_BADGE: Record<string, string> = {
    STARTER: "text-txt-muted bg-white/5",
    PROFESSIONAL: "text-primary-base bg-primary-base/10",
    ENTERPRISE: "text-warning-base bg-warning-base/10",
};

export default function SuperAdminBillingPage() {
    const router = useRouter();
    const [tenants, setTenants] = useState<TenantOverview[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const loadTenants = async () => {
        setLoading(true);
        setError(null);
        try {
            const data = await fetchTenants();
            setTenants(data);
        } catch {
            setError("Unable to load billing data.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        void loadTenants();
    }, []);

    const activeCount = tenants.filter(t => t.status === "ACTIVE").length;
    const suspendedCount = tenants.filter(t => t.status === "SUSPENDED").length;

    return (
        <RouteGuard requiredRole="SUPER_ADMIN">
            <DashboardLayout>
                <div className="px-4 md:px-8 pt-4 md:pt-12 pb-12 md:pb-20 w-full flex flex-col gap-8">
                    <PageHeader
                        title="Platform Billing"
                        description="Monitor tenant subscriptions, licensing tiers, and revenue oversight."
                    />

                    {error && (
                        <div className="rounded-xl border border-error-base/30 bg-error-base/10 p-4 text-sm text-error-base">
                            {error}
                        </div>
                    )}

                    {/* Summary KPIs — all from real API */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="rounded-xl border border-border-subtle bg-card px-5 py-4 flex flex-col gap-1">
                            <p className="text-xs text-txt-muted uppercase tracking-widest font-semibold">Total Tenants</p>
                            <p className="text-2xl font-bold text-white">{loading ? "..." : tenants.length}</p>
                        </div>
                        <div className="rounded-xl border border-border-subtle bg-card px-5 py-4 flex flex-col gap-1">
                            <p className="text-xs text-txt-muted uppercase tracking-widest font-semibold">Active</p>
                            <p className="text-2xl font-bold text-success-base">{loading ? "..." : activeCount}</p>
                        </div>
                        <div className="rounded-xl border border-border-subtle bg-card px-5 py-4 flex flex-col gap-1">
                            <p className="text-xs text-txt-muted uppercase tracking-widest font-semibold">Suspended</p>
                            <p className="text-2xl font-bold text-error-base">{loading ? "..." : suspendedCount}</p>
                        </div>
                    </div>

                    {/* Tenant Subscription Table */}
                    <div className="rounded-2xl border border-border-subtle bg-card overflow-hidden">
                        <div className="px-6 py-4 border-b border-border-subtle">
                            <h2 className="text-sm font-semibold text-white">Tenant Subscriptions</h2>
                        </div>

                        <div className="p-0">
                            <DataTable 
                                data={tenants}
                                columns={[
                                    {
                                        key: "name",
                                        label: "Tenant",
                                        render: (_: any, t: TenantOverview) => <span className="font-semibold text-white">{t.name}</span>
                                    },
                                    {
                                        key: "domain",
                                        label: "Domain",
                                        render: (_: any, t: TenantOverview) => <span className="text-txt-muted font-mono text-[11px]">{t.domain}</span>
                                    },
                                    {
                                        key: "tier",
                                        label: "Tier",
                                        render: (_: any, t: TenantOverview) => (
                                            <span className={`text-[10px] font-bold px-2 py-1 rounded ${TIER_BADGE[t.featureTier] ?? "text-txt-muted bg-white/5"}`}>
                                                {t.featureTier}
                                            </span>
                                        )
                                    },
                                    {
                                        key: "createdAt",
                                        label: "Provisioned",
                                        render: (_: any, t: TenantOverview) => (
                                            <span className="text-txt-muted text-[11px]">
                                                {new Date(t.createdAt).toLocaleDateString()}
                                            </span>
                                        )
                                    },
                                    {
                                        key: "status",
                                        label: "Status",
                                        render: (_: any, t: TenantOverview) => (
                                            <span className={`text-[10px] font-bold px-2 py-1 rounded ${
                                                t.status === "ACTIVE"
                                                    ? "text-success-base bg-success-base/10"
                                                    : t.status === "SUSPENDED"
                                                    ? "text-error-base bg-error-base/10"
                                                    : "text-txt-muted bg-white/5"
                                            }`}>
                                                {t.status}
                                            </span>
                                        )
                                    }
                                ]}
                                isLoading={loading}
                            />
                        </div>
                    </div>
                </div>
            </DashboardLayout>
        </RouteGuard>
    );
}
