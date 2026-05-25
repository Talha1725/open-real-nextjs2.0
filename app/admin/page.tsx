"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { RouteGuard } from "@/components/auth/route-guard";
import { AccessDeniedState } from "@/components/dashboard/access-denied-state";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatCard } from "@/components/dashboard/stat-card";
import { Button } from "@/components/ui/button";
import { fetchAdminDashboard } from "@/lib/api/admin";
import { ApiRequestError } from "@/lib/api/auth-get";
import type { AdminDashboardData } from "@/types/admin";
import { useAuth } from "@/components/auth/auth-provider";
import { pendingKyc, pendingKyb, awaitingReview, activeRequests } from "@/public/assets/admin-portal/stats-icons";
import { formatRelativeTime } from "@/lib/utils/format";
const adminStatsIcons = {
    pendingKyc: pendingKyc,
    pendingKyb: pendingKyb,
    awaitingReview: awaitingReview,
    activeRequests: activeRequests,
} as const;

export default function AdminDashboardPage() {
    const router = useRouter();
    const { user } = useAuth();
    const [data, setData] = useState<AdminDashboardData | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [permissionDenied, setPermissionDenied] = useState(false);
    const latestRequestId = useRef(0);

    const loadDashboard = async () => {
        const requestId = latestRequestId.current + 1;
        latestRequestId.current = requestId;
        setLoading(true);
        setError(null);
        setPermissionDenied(false);
        try {
            const response = await fetchAdminDashboard();
            if (requestId !== latestRequestId.current) return;
            setData(response);
        } catch (err) {
            if (requestId !== latestRequestId.current) return;
            if (err instanceof ApiRequestError && err.status === 403) {
                setPermissionDenied(true);
                return;
            }
            setError("Unable to load admin dashboard right now.");
        } finally {
            if (requestId !== latestRequestId.current) return;
            setLoading(false);
        }
    };

    useEffect(() => {
        if (user?.role === "SUPER_ADMIN") {
            router.replace("/super-admin");
            return;
        }
        if (user?.role === "ADMIN") {
            void loadDashboard();
        }
    }, [router, user?.role]);

    const statCards = useMemo(
        () => [
            {
                title: "Pending KYC",
                value: String(data?.kpis.pendingKyc ?? 0),
                icon: adminStatsIcons.pendingKyc,
            },
            {
                title: "Pending KYB",
                value: String(data?.kpis.pendingKyb ?? 0),
                icon: adminStatsIcons.pendingKyb,
            },
            {
                title: "Awaiting Review",
                value: String(data?.kpis.awaitingReview ?? 0),
                icon: adminStatsIcons.awaitingReview,
            },
            {
                title: "Active Requests",
                value: String(data?.kpis.activeRequests ?? 0),
                icon: adminStatsIcons.activeRequests,
            },
        ],
        [data?.kpis],
    );

    return (
        <RouteGuard requiredRole="ADMIN">
            <DashboardLayout>
                <div className="px-4 md:px-8 pt-4 md:pt-12 w-full flex flex-col h-full">
                    <div className="flex flex-col gap-6 md:gap-8">
                        <PageHeader title="Dashboard" description="Operational overview" />

                        {permissionDenied ? (
                            <AccessDeniedState
                                message="You do not have permission to access the admin dashboard."
                                ctaLabel="Go to Home"
                                ctaHref="/home"
                            />
                        ) : null}

                        {error && !loading ? (
                            <div className="rounded-xl border border-error-base/30 bg-error-base/10 p-4 flex items-center justify-between gap-3">
                                <p className="text-sm text-error-base">{error}</p>
                                <Button variant="outline" size="sm" onClick={() => void loadDashboard()}>
                                    Retry
                                </Button>
                            </div>
                        ) : null}

                        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
                            {statCards.map((card) => (
                                <StatCard
                                    key={card.title}
                                    title={card.title}
                                    value={loading ? "..." : data ? card.value : "--"}
                                    icon={card.icon}
                                    showInfoIcon
                                    cardClassName="rounded-xl py-2"
                                    contentClassName="px-2 md:px-5 py-0 my-0 gap-2"
                                    valueClassName="text-3xl"
                                />
                            ))}
                        </div>

                        <div className="rounded-2xl border border-border-subtle bg-card p-5 md:p-6">
                            <h2 className="text-lg font-semibold text-white mb-4">Recent Activity</h2>
                            {loading ? (
                                <div className="text-sm text-txt-muted">Loading activity...</div>
                            ) : !data || data.recentActivity.length === 0 ? (
                                <div className="text-sm text-txt-muted">No recent activity available.</div>
                            ) : (
                                <div className="divide-y divide-border-subtle">
                                    {data.recentActivity.slice(0, 8).map((item) => (
                                        <div key={item.id} className="py-3 flex items-center justify-between gap-3">
                                            <p className="text-sm text-white">{item.title}</p>
                                            <span className="text-xs text-txt-muted whitespace-nowrap">
                                                {formatRelativeTime(item.createdAt)}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </DashboardLayout>
        </RouteGuard>
    );
}
