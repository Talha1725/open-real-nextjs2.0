"use client";

import { useEffect, useState, use } from "react";
import { useRouter } from "next/navigation";
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { RouteGuard } from "@/components/auth/route-guard";
import { PageHeader } from "@/components/dashboard/page-header";
import { BackLinkButton } from "@/components/dashboard/back-link-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DataTable, type Column } from "@/components/issuer/data-table";
import { StatusPill } from "@/components/common/status-pill";
import { FormModal } from "@/components/ui/form-modal";
import { fetchTenantAdmins, createTenantAdmin, fetchTenantDetail } from "@/lib/api/super-admin";
import type { TenantAdmin, TenantDetail } from "@/types/super-admin";
import { UserPlus, Mail, User, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { formatDate } from "@/lib/utils/format";

export default function TenantAdminsPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = use(params);
    const [tenant, setTenant] = useState<TenantDetail | null>(null);
    const [admins, setAdmins] = useState<TenantAdmin[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    
    // Modal state
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [formLoading, setFormLoading] = useState(false);
    const [formError, setFormError] = useState<string | null>(null);
    const [formData, setFormData] = useState({
        email: "",
        fullName: "",
        password: "",
    });

    const loadData = async () => {
        setLoading(true);
        setError(null);
        try {
            const [tenantData, adminsData] = await Promise.all([
                fetchTenantDetail(id),
                fetchTenantAdmins(id)
            ]);
            setTenant(tenantData);
            setAdmins(adminsData);
        } catch (err) {
            setError("Failed to load tenant administrators.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (id) void loadData();
    }, [id]);

    const handleCreateAdmin = async (e: React.FormEvent) => {
        e.preventDefault();
        setFormLoading(true);
        setFormError(null);
        try {
            await createTenantAdmin(id, formData);
            setIsModalOpen(false);
            setFormData({ email: "", fullName: "", password: "" });
            void loadData();
        } catch (err: any) {
            setFormError(err.message || "Failed to create administrator.");
        } finally {
            setFormLoading(false);
        }
    };

    const columns: Column<TenantAdmin>[] = [
        {
            key: "fullName",
            label: "Administrator",
            render: (value: string, item: TenantAdmin) => {
                const initials = value.split(" ").map(n => n[0]).join("").substring(0, 2);
                return (
                    <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-primary-base/10 flex items-center justify-center text-primary-base font-bold text-xs">
                            {initials}
                        </div>
                        <div>
                            <div className="font-medium text-white">{value}</div>
                            <div className="text-xs text-txt-muted">{item.email}</div>
                        </div>
                    </div>
                );
            },
        },
        {
            key: "status",
            label: "Status",
            render: (value: string) => (
                <StatusPill 
                    label={value} 
                    tone={value === "ACTIVE" ? "success" : value === "PENDING" ? "warning" : "neutral"} 
                />
            ),
        },
        {
            key: "createdAt",
            label: "Added On",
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
                <div className="px-4 md:px-8 pt-6 md:pt-10 w-full flex flex-col h-full pb-12 md:pb-20">
                    <div className="w-full flex flex-col gap-10">
                        <div className="flex flex-col gap-10">
                            <BackLinkButton
                                href={`/super-admin/tenants/${id}/settings`}
                                label="Back to Tenant Settings"
                            />

                            <PageHeader
                                title={tenant ? `${tenant.name} Administrators` : "Tenant Administrators"}
                                description="Manage the primary administrative users for this white-label instance."
                                action={
                                    <Button onClick={() => setIsModalOpen(true)} className="flex items-center gap-2 rounded-[10px]">
                                        <UserPlus className="w-4 h-4" />
                                        Add Admin
                                    </Button>
                                }
                            />
                        </div>

                        {error && (
                            <div className="rounded-xl border border-error-base/30 bg-error-base/10 p-4 text-sm text-error-base">
                                {error}
                            </div>
                        )}

                        <div className="rounded-2xl border border-border-subtle bg-card p-6 md:p-8 flex flex-col min-h-[400px]">
                            <DataTable
                                data={admins}
                                columns={columns}
                                isLoading={loading}
                            />
                        </div>

                        <div className="p-4 rounded-xl border border-info-base/20 bg-info-base/5 flex items-start gap-3">
                            <ShieldCheck className="w-5 h-5 text-info-base mt-0.5" />
                            <div className="flex flex-col gap-1">
                                <p className="text-sm font-semibold text-white">RBAC Governance</p>
                                <p className="text-xs text-txt-muted">
                                    Admins created here receive the <code className="text-white">ADMIN</code> role, granting them full operational control over the tenant.
                                </p>
                            </div>
                        </div>
                    </div>
                </div>

                <FormModal
                    open={isModalOpen}
                    title="Add Administrator"
                    description={`Grant administrative access for ${tenant?.name || "the tenant"}.`}
                    onClose={() => setIsModalOpen(false)}
                    footer={
                        <div className="flex gap-3">
                            <Button variant="ghost" onClick={() => setIsModalOpen(false)}>Cancel</Button>
                            <Button onClick={handleCreateAdmin} disabled={formLoading}>
                                {formLoading ? "Creating..." : "Create Account"}
                            </Button>
                        </div>
                    }
                >
                    <div className="flex flex-col gap-4 py-2">
                        {formError && (
                            <div className="p-3 rounded-lg bg-error-base/10 border border-error-base/20 text-xs text-error-base">
                                {formError}
                            </div>
                        )}
                        <div className="flex flex-col gap-1.5">
                            <label className="text-xs font-semibold text-white/70">Full Name</label>
                            <Input 
                                placeholder="Jane Smith"
                                value={formData.fullName}
                                onChange={e => setFormData(p => ({ ...p, fullName: e.target.value }))}
                                required
                            />
                        </div>
                        <div className="flex flex-col gap-1.5">
                            <label className="text-xs font-semibold text-white/70">Email Address</label>
                            <div className="relative">
                                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
                                <Input 
                                    type="email"
                                    placeholder="jane.smith@example.com"
                                    className="pl-10"
                                    value={formData.email}
                                    onChange={e => setFormData(p => ({ ...p, email: e.target.value }))}
                                    required
                                />
                            </div>
                        </div>
                        <div className="flex flex-col gap-1.5">
                            <label className="text-xs font-semibold text-white/70">Initial Password</label>
                            <Input 
                                type="password"
                                placeholder="••••••••"
                                value={formData.password}
                                onChange={e => setFormData(p => ({ ...p, password: e.target.value }))}
                                required
                                minLength={8}
                            />
                        </div>
                    </div>
                </FormModal>
            </DashboardLayout>
        </RouteGuard>
    );
}
