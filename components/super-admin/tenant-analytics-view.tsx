"use client";

import { useEffect, useState } from "react";
import { fetchTenantAnalytics } from "@/lib/api/super-admin";
import type { TenantAnalytics } from "@/types/super-admin";
import { Users, FileText, Activity, Wallet } from "lucide-react";
import { StatCard } from "@/components/dashboard/stat-card";

export function TenantAnalyticsView({ tenantId }: { tenantId: string }) {
    const [analytics, setAnalytics] = useState<TenantAnalytics | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const load = async () => {
            if (!tenantId) return;
            setLoading(true);
            try {
                const data = await fetchTenantAnalytics(tenantId);
                setAnalytics(data);
            } catch (err) {
                setError("Unable to load analytics profile for this workspace.");
            } finally {
                setLoading(false);
            }
        };
        void load();
    }, [tenantId]);

    if (loading) {
        return (
            <div className="flex h-64 items-center justify-center border border-border-subtle rounded-xl bg-surface/30">
                <div className="w-8 h-8 rounded-full border-2 border-primary-base border-t-transparent animate-spin" />
            </div>
        );
    }

    if (error || !analytics) {
        return (
            <div className="p-6 text-error-base bg-error-base/10 border border-error-base/20 rounded-xl">
                {error}
            </div>
        );
    }

    const totalUsers = Object.values(analytics.users).reduce((a, b) => a + b, 0);
    const activeOpps = analytics.opportunities["ACTIVE"] || 0;
    const totalOpps = Object.values(analytics.opportunities).reduce((a, b) => a + b, 0);
    const totalRequests = Object.values(analytics.investmentRequests).reduce((a, b) => a + b, 0);

    const statCards = [
        {
            title: "Total Base Users",
            value: String(totalUsers),
            icon: Users,
            subtitle: "provisioned in workspace"
        },
        {
            title: "Opportunities",
            value: String(totalOpps),
            icon: FileText,
            subtitle: `${activeOpps} currently gathering funding`
        },
        {
            title: "Capital Requests",
            value: String(totalRequests),
            icon: Activity,
            subtitle: "total allocation inquiries"
        },
        {
            title: "Total Cash Holdings",
            value: new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(analytics.holdings),
            icon: Wallet,
            subtitle: "Platform managed ledger"
        }
    ];

    return (
        <div className="flex flex-col gap-8">
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 md:gap-6">
                {statCards.map((card, index) => (
                    <StatCard 
                        key={index}
                        title={card.title}
                        value={card.value}
                        icon={card.icon}
                        subtitle={card.subtitle}
                    />
                ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                 {/* Breakdown Cards */}
                 <div className="rounded-xl border border-border-subtle bg-card p-6">
                    <h3 className="text-white font-medium mb-4">User Roles Distribution</h3>
                    <div className="space-y-3">
                        {Object.entries(analytics.users).length > 0 ? Object.entries(analytics.users).map(([role, count]) => (
                            <div key={role} className="flex items-center justify-between">
                                <span className="text-sm text-txt-muted capitalize">{role.toLowerCase()}</span>
                                <span className="text-sm font-semibold text-white">{count}</span>
                            </div>
                        )) : (
                            <div className="text-sm text-txt-muted text-center py-4">No users found</div>
                        )}
                    </div>
                </div>

                <div className="rounded-xl border border-border-subtle bg-card p-6">
                    <h3 className="text-white font-medium mb-4">Opportunity Status Pipeline</h3>
                    <div className="space-y-3">
                        {Object.entries(analytics.opportunities).length > 0 ? Object.entries(analytics.opportunities).map(([status, count]) => (
                            <div key={status} className="flex items-center justify-between">
                                <span className="text-sm text-txt-muted capitalize">{status.toLowerCase()}</span>
                                <span className="text-sm font-semibold text-white">{count}</span>
                            </div>
                        )) : (
                            <div className="text-sm text-txt-muted text-center py-4">No opportunities found</div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
