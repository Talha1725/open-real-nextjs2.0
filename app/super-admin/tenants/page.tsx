"use client";

import { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { RouteGuard } from "@/components/auth/route-guard";
import { PageHeader } from "@/components/dashboard/page-header";
import { Button } from "@/components/ui/button";
import { fetchTenants } from "@/lib/api/super-admin";
import type { TenantOverview } from "@/types/super-admin";
import { DataTable, type Column } from "@/components/issuer/data-table";
import { StatusPill } from "@/components/common/status-pill";
import { formatDate } from "@/lib/utils/format";
import { Settings, Shield, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { TenantActionsDropdown } from "@/components/super-admin/tenant-actions-dropdown";
import { useToast } from "@/components/ui/toast";
import { suspendTenant, reactivateTenant } from "@/lib/api/super-admin";

export default function TenantManagementPage() {
    const router = useRouter();
    const { toast } = useToast();
    const [tenants, setTenants] = useState<TenantOverview[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [processingId, setProcessingId] = useState<string | null>(null);

    const loadTenants = async () => {
        setLoading(true);
        setError(null);
        try {
            const response = await fetchTenants();
            const mappedTenants = (response || []).map((t: any) => ({
                ...t,
                userCount: t._count?.users ?? 0,
            }));
            setTenants(mappedTenants);
        } catch (err) {
            setError("Unable to load tenants list.");
        } finally {
            setLoading(false);
        }
    };

    const handleSuspend = async (id: string) => {
        setProcessingId(id);
        try {
            await suspendTenant(id);
            toast({ title: "Workspace Suspended", description: "Tenant access has been restricted.", variant: "success" });
            void loadTenants();
        } catch (err: any) {
            toast({ title: "Action Failed", description: err.message || "Failed to suspend workspace.", variant: "error" });
        } finally {
            setProcessingId(null);
        }
    };

    const handleReactivate = async (id: string) => {
        setProcessingId(id);
        try {
            await reactivateTenant(id);
            toast({ title: "Workspace Reactivated", description: "Tenant access has been restored.", variant: "success" });
            void loadTenants();
        } catch (err: any) {
            toast({ title: "Action Failed", description: err.message || "Failed to reactivate workspace.", variant: "error" });
        } finally {
            setProcessingId(null);
        }
    };

    useEffect(() => {
        void loadTenants();
    }, []);

    const columns: Column<TenantOverview>[] = [
        {
            key: "name",
            label: "Tenant Name",
            width: "250px",
            render: (_: any, item: TenantOverview) => (
                <div className="flex flex-col min-w-0 max-w-[220px] sm:max-w-none">
                    <div className="font-medium text-white truncate" title={item.name}>
                        {item.name}
                    </div>
                    <div className="text-xs text-txt-muted truncate" title={item.domain}>
                        {item.domain}
                    </div>
                </div>
            ),
        },
        {
            key: "featureTier",
            label: "Tier",
            width: 160,
            className: "overflow-hidden",
            render: (value: string) => (
                <span className="inline-flex max-w-full text-sm px-2 py-1 rounded bg-surface/50 border border-border-subtle whitespace-nowrap">
                    {value}
                </span>
            ),
        },
        {
            key: "status",
            label: "Status",
            width: 150,
            className: "overflow-hidden",
            render: (value: string) => {
                const tone = value === "ACTIVE" ? "success" : value === "SUSPENDED" ? "error" : "neutral";
                return <StatusPill label={value} tone={tone} />;
            },
        },
        {
            key: "userCount",
            label: "Users",
            render: (value: number) => <span className="text-sm">{value}</span>,
        },
        {
            key: "createdAt",
            label: "Provisioned",
            render: (value: string) => (
                <span className="text-sm text-txt-muted whitespace-nowrap">
                    {formatDate(value)}
                </span>
            ),
        },
    ];

    return (
        <RouteGuard requiredRole="SUPER_ADMIN">
            <DashboardLayout>
                <div className="px-4 md:px-8 pt-4 md:pt-12 pb-12 md:pb-20 w-full flex flex-col h-full">
                    <div className="flex flex-col gap-6 md:gap-8 flex-1">
                        <PageHeader
                            title="Tenant Management"
                            description="View and manage all white-label instances on the platform."
                            action={
                                <Button asChild className="rounded-[10px]">
                                    <Link href="/super-admin/tenants/new" className="flex items-center gap-2">
                                        <Plus size={18} />
                                        Provision Tenant
                                    </Link>
                                </Button>
                            }
                        />

                        {error && !loading ? (
                            <div className="rounded-xl border border-error-base/30 bg-error-base/10 p-4 flex items-center justify-between gap-3">
                                <p className="text-sm text-error-base">{error}</p>
                                <Button variant="outline" size="sm" onClick={() => void loadTenants()}>
                                    Retry
                                </Button>
                            </div>
                        ) : null}

                        <div className="rounded-2xl border border-border-subtle bg-card flex-1 flex flex-col p-4 md:p-6 min-h-[400px]">
                                <DataTable
                                    data={tenants}
                                    columns={[
                                        ...columns,
                                        {
                                            key: "actions",
                                            label: "ACTIONS",
                                            className: "text-right",
                                            render: (_, item) => (
                                                <TenantActionsDropdown 
                                                    tenant={item}
                                                    onSuspend={handleSuspend}
                                                    onReactivate={handleReactivate}
                                                    isProcessing={processingId === item.id}
                                                />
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
