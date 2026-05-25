"use client";

import { useEffect, useState, use } from "react";
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { RouteGuard } from "@/components/auth/route-guard";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatCard } from "@/components/dashboard/stat-card";
import { fetchTenantAnalytics } from "@/lib/api/super-admin";
import type { TenantAnalytics } from "@/types/super-admin";
import { Users, FileText, Activity, Layers, Loader2 } from "lucide-react";

interface TenantAnalyticsPageProps {
    params: Promise<{ id: string }>;
}

export default function TenantAnalyticsPage({ params }: TenantAnalyticsPageProps) {
    const { id } = use(params);
    const [data, setData] = useState<TenantAnalytics | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const loadAnalytics = async () => {
        setLoading(true);
        setError(null);
        try {
            const analytics = await fetchTenantAnalytics(id);
            setData(analytics);
        } catch (err) {
            setError("Unable to load tenant analytics.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        void loadAnalytics();
    }, [id]);

    if (loading) {
        return (
            <RouteGuard requiredRole="SUPER_ADMIN">
                <DashboardLayout>
                    <div className="flex items-center justify-center min-h-[400px]">
                        <Loader2 className="w-8 h-8 animate-spin text-accent-base" />
                    </div>
                </DashboardLayout>
            </RouteGuard>
        );
    }

    return (
        <RouteGuard requiredRole="SUPER_ADMIN">
            <DashboardLayout>
                <div className="px-4 md:px-8 pt-4 md:pt-12 pb-12 md:pb-20 w-full flex flex-col h-full gap-8">
                    <PageHeader 
                        title={`${data?.tenantName || "Tenant"} Analytics`} 
                        description="Deep dive into tenant-level operational metrics and participation."
                    />

                    {error ? (
                        <div className="p-8 text-center border border-error-base/30 rounded-xl bg-error-base/10 text-error-base">
                            {error}
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                            <StatCard 
                                title="Total Users" 
                                value={String(Object.values(data?.users || {}).reduce((a, b) => a + b, 0))}
                                icon={Users}
                                subtitle="Across all roles"
                            />
                            <StatCard 
                                title="Opportunities" 
                                value={String(Object.values(data?.opportunities || {}).reduce((a, b) => a + b, 0))}
                                icon={FileText}
                                subtitle="Active and historic"
                            />
                            <StatCard 
                                title="Inv. Requests" 
                                value={String(Object.values(data?.investmentRequests || {}).reduce((a, b) => a + b, 0))}
                                icon={Activity}
                                subtitle="Total submissions"
                            />
                            <StatCard 
                                title="Holdings" 
                                value={String(data?.holdings || 0)}
                                icon={Layers}
                                subtitle="Confirmed positions"
                            />
                        </div>
                    )}
                </div>
            </DashboardLayout>
        </RouteGuard>
    );
}
