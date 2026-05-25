"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { RouteGuard } from "@/components/auth/route-guard";
import { PageHeader } from "@/components/dashboard/page-header";
import { BackLinkButton } from "@/components/dashboard/back-link-button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { fetchTenantDetail } from "@/lib/api/super-admin";
import type { TenantDetail } from "@/types/super-admin";
import { Settings, Shield, LayoutGrid, Activity } from "lucide-react";

import { TenantConfigForm } from "@/components/super-admin/tenant-config-form";
import { TenantFeaturesForm } from "@/components/super-admin/tenant-features-form";
import { TenantAdminsTable } from "@/components/super-admin/tenant-admins-table";
import { TenantAnalyticsView } from "@/components/super-admin/tenant-analytics-view";

export default function TenantDetailPage() {
    const { id } = useParams() as { id: string };
    const [tenant, setTenant] = useState<TenantDetail | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const loadTenant = async () => {
        setLoading(true);
        setError(null);
        try {
            const data = await fetchTenantDetail(id);
            setTenant(data);
        } catch {
            setError("Failed to load workspace details.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (id) {
            void loadTenant();
        }
    }, [id]);

    if (loading) {
        return (
            <RouteGuard requiredRole="SUPER_ADMIN">
                <DashboardLayout>
                    <div className="flex h-full items-center justify-center">
                        <div className="w-8 h-8 rounded-full border-2 border-primary-base border-t-transparent animate-spin" />
                    </div>
                </DashboardLayout>
            </RouteGuard>
        );
    }

    if (error || !tenant) {
        return (
            <RouteGuard requiredRole="SUPER_ADMIN">
                <DashboardLayout>
                    <div className="px-8 pt-10 text-error-base">{error || "Workspace not found."}</div>
                </DashboardLayout>
            </RouteGuard>
        );
    }

    return (
        <RouteGuard requiredRole="SUPER_ADMIN">
            <DashboardLayout>
                <div className="px-4 md:px-8 pt-6 md:pt-10 w-full flex flex-col h-full pb-12 md:pb-20">
                    <div className="w-full flex flex-col gap-8 flex-1">
                        <div className="flex flex-col gap-8">
                            <BackLinkButton
                                href="/super-admin/tenants"
                                label="Back to Workspaces"
                            />

                            <PageHeader
                                title={tenant.name}
                                description={`Manage configuration, feature flags, and access controls for ${tenant.domain}.`}
                            />
                        </div>

                        <div className="flex-1 rounded-2xl border border-border-subtle bg-card mb-5 p-4 md:p-6">
                            <Tabs defaultValue="overview" className="w-full">
                                <TabsList variant="line" className="w-full justify-start border-b border-border-subtle overflow-x-auto">
                                    <TabsTrigger value="overview" className="gap-2">
                                        <Settings size={14} />
                                        <span>Configuration</span>
                                    </TabsTrigger>
                                    <TabsTrigger value="features" className="gap-2">
                                        <LayoutGrid size={14} />
                                        <span>Feature Flags</span>
                                    </TabsTrigger>
                                    <TabsTrigger value="access" className="gap-2">
                                        <Shield size={14} />
                                        <span>Access Control</span>
                                    </TabsTrigger>
                                    <TabsTrigger value="analytics" className="gap-2">
                                        <Activity size={14} />
                                        <span>Workspace Analytics</span>
                                    </TabsTrigger>
                                </TabsList>

                                <div className="mt-8">
                                    <TabsContent value="overview">
                                        <TenantConfigForm tenant={tenant} onUpdate={loadTenant} />
                                    </TabsContent>

                                    <TabsContent value="features">
                                        <TenantFeaturesForm tenant={tenant} onUpdate={loadTenant} />
                                    </TabsContent>

                                    <TabsContent value="access">
                                        <TenantAdminsTable tenantId={tenant.id} />
                                    </TabsContent>

                                    <TabsContent value="analytics">
                                        <TenantAnalyticsView tenantId={tenant.id} />
                                    </TabsContent>
                                </div>
                            </Tabs>
                        </div>
                    </div>
                </div>
            </DashboardLayout>
        </RouteGuard>
    );
}
