"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { RouteGuard } from "@/components/auth/route-guard";
import { AccessDeniedState } from "@/components/dashboard/access-denied-state";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatCard } from "@/components/dashboard/stat-card";
import { Button } from "@/components/ui/button";
import { fetchSuperAdminDashboard } from "@/lib/api/super-admin";
import { ApiRequestError } from "@/lib/api/auth-get";
import type { SuperAdminDashboardData } from "@/types/super-admin";
import { useAuth } from "@/components/auth/auth-provider";
import { formatRelativeTime } from "@/lib/utils/format";
import { Building, Users, FileText, Activity, AlertTriangle, Info, BellOff } from "lucide-react";

export default function SuperAdminDashboardPage() {
    const router = useRouter();
    const { user } = useAuth();
    const [data, setData] = useState<SuperAdminDashboardData | null>(null);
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
            const response = await fetchSuperAdminDashboard();
            if (requestId !== latestRequestId.current) return;
            setData(response);
        } catch (err) {
            if (requestId !== latestRequestId.current) return;
            if (err instanceof ApiRequestError && err.status === 403) {
                setPermissionDenied(true);
                return;
            }
            setError("Unable to load platform dashboard right now.");
        } finally {
            if (requestId !== latestRequestId.current) return;
            setLoading(false);
        }
    };

    useEffect(() => {
        if (user?.role === "SUPER_ADMIN") {
            void loadDashboard();
        } else if (user) {
            // Non super-admins shouldn't be here at all but RouteGuard will handle the block overlay.
            // We can also redirect them early:
            router.replace("/home");
        }
    }, [router, user]);

    const statCards = useMemo(
        () => [
            {
                title: "Total Tenants",
                value: String(data?.tenants?.total ?? 0),
                icon: Building,
                subtitle: data ? `${data.tenants.active} Active / ${data.tenants.suspended} Suspended` : undefined,
            },
            {
                title: "Total Users",
                value: String(data?.users?.total ?? 0),
                icon: Users,
            },
            {
                title: "Total Opportunities",
                value: String(data?.opportunities?.total ?? 0),
                icon: FileText,
            },
            {
                title: "Total Requests",
                value: String(data?.investmentRequests?.total ?? 0),
                icon: Activity,
            },
        ],
        [data],
    );

    return (
        <RouteGuard requiredRole="SUPER_ADMIN">
            <DashboardLayout>
                <div className="px-4 md:px-8 pt-4 md:pt-12 pb-12 md:pb-20 w-full flex flex-col h-full">
                    <div className="flex flex-col gap-6 md:gap-8">
                        <PageHeader title="Platform Dashboard" description="Global platform operations and metrics" />

                        {permissionDenied ? (
                            <AccessDeniedState
                                message="You do not have permission to access the super admin controls."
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
                                    subtitle={card.subtitle}
                                    showInfoIcon
                                    cardClassName="rounded-xl py-2"
                                    contentClassName="px-2 md:px-5 py-0 my-0 gap-2"
                                    valueClassName="text-3xl"
                                />
                            ))}
                        </div>

                        <div className="rounded-2xl border border-border-subtle bg-card p-5 md:p-6 mb-5">
                            <h2 className="text-lg font-semibold text-white mb-4">Recent Alerts</h2>
                            {loading ? (
                                <div className="text-sm text-txt-muted">Loading alerts...</div>
                            ) : !data || !data.recentAlerts || data.recentAlerts.length === 0 ? (
                                <div
                                    className="flex flex-col items-center justify-center rounded-xl border border-dashed border-white/10 bg-white/[0.02] px-6 py-12 text-center"
                                    role="status"
                                    aria-label="No platform alerts"
                                >
                                    <div
                                        className="mb-4 flex h-14 w-14 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-txt-muted"
                                        aria-hidden
                                    >
                                        <BellOff className="h-7 w-7" strokeWidth={1.5} />
                                    </div>
                                    <p className="text-sm font-semibold text-white">No active platform alerts</p>
                                    <p className="mt-2 max-w-md text-xs leading-relaxed text-txt-muted">
                                        Critical and warning events from the platform will show up here so you can
                                        respond quickly. There is nothing to review right now.
                                    </p>
                                </div>
                            ) : (
                                <div className="divide-y divide-border-subtle">
                                    {data.recentAlerts.map((item) => (
                                        <div key={item.id} className="py-3 flex items-center justify-between gap-3">
                                            <div className="flex items-center gap-3">
                                                {item.severity === "CRITICAL" ? (
                                                    <AlertTriangle className="w-4 h-4 text-error-base" />
                                                ) : item.severity === "WARNING" ? (
                                                    <AlertTriangle className="w-4 h-4 text-warning-base" />
                                                ) : (
                                                    <Info className="w-4 h-4 text-info-base" />
                                                )}
                                                <p className="text-sm text-white">{item.title}</p>
                                            </div>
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
