"use client";

import { useEffect, useState, use } from "react";
import { useRouter } from "next/navigation";
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { RouteGuard } from "@/components/auth/route-guard";
import { PageHeader } from "@/components/dashboard/page-header";
import { BackLinkButton } from "@/components/dashboard/back-link-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { 
    fetchTenantDetail, 
    updateTenant, 
    suspendTenant, 
    reactivateTenant 
} from "@/lib/api/super-admin";
import type { TenantDetail } from "@/types/super-admin";
import { Save, ShieldAlert, CheckCircle, AlertTriangle } from "lucide-react";
import Link from "next/link";

const TIER_OPTIONS = [
    { label: "Starter", value: "STARTER" },
    { label: "Professional", value: "PROFESSIONAL" },
    { label: "Enterprise", value: "ENTERPRISE" },
];

export default function TenantSettingsPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = use(params);
    const router = useRouter();
    
    const [tenant, setTenant] = useState<TenantDetail | null>(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [actionLoading, setActionLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState<string | null>(null);

    const [form, setForm] = useState({
        name: "",
        domain: "",
        featureTier: "" as any,
    });

    const loadTenant = async () => {
        setLoading(true);
        setError(null);
        try {
            const data = await fetchTenantDetail(id);
            setTenant(data);
            setForm({
                name: data.name,
                domain: data.domain,
                featureTier: data.featureTier,
            });
        } catch (err) {
            setError("Failed to load tenant details.");
        } finally {
            setLoading(true);
            setTimeout(() => setLoading(false), 500);
        }
    };

    useEffect(() => {
        if (id) void loadTenant();
    }, [id]);

    const handleUpdate = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        setError(null);
        setSuccess(null);
        try {
            await updateTenant(id, form);
            setSuccess("Tenant settings updated successfully.");
            void loadTenant();
        } catch (err: any) {
            setError(err.message || "Failed to update tenant.");
        } finally {
            setSaving(false);
        }
    };

    const handleSuspend = async () => {
        if (!confirm("Are you sure you want to SUSPEND this tenant? All users will be locked out immediately.")) return;
        setActionLoading(true);
        setError(null);
        try {
            await suspendTenant(id);
            setSuccess("Tenant has been suspended.");
            void loadTenant();
        } catch (err: any) {
            setError(err.message || "Failed to suspend tenant.");
        } finally {
            setActionLoading(false);
        }
    };

    const handleReactivate = async () => {
        setActionLoading(true);
        setError(null);
        try {
            await reactivateTenant(id);
            setSuccess("Tenant has been reactivated.");
            void loadTenant();
        } catch (err: any) {
            setError(err.message || "Failed to reactivate tenant.");
        } finally {
            setActionLoading(false);
        }
    };

    return (
        <RouteGuard requiredRole="SUPER_ADMIN">
            <DashboardLayout>
                <div className="px-4 md:px-8 pt-6 md:pt-10 w-full flex flex-col h-full pb-12 md:pb-20">
                    <div className="w-full flex flex-col gap-10">
                        <div className="flex flex-col gap-10">
                            <BackLinkButton
                                href="/super-admin/tenants"
                                label="Back to Tenants"
                            />

                            <PageHeader
                                title={tenant ? `${tenant.name} Settings` : "Tenant Settings"}
                                description="Modify tenant profile, branding overrides, and lifecycle status."
                            />
                        </div>

                        {error && (
                            <div className="rounded-xl border border-error-base/30 bg-error-base/10 p-4 text-sm text-error-base">
                                {error}
                            </div>
                        )}

                        {success && (
                            <div className="rounded-xl border border-success-base/30 bg-success-base/10 p-4 text-sm text-success-base">
                                {success}
                            </div>
                        )}

                        {loading ? (
                            <div className="text-txt-muted animate-pulse">Loading settings...</div>
                        ) : (
                            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                                <div className="lg:col-span-2 flex flex-col gap-8">
                                    <form onSubmit={handleUpdate} className="flex flex-col gap-6 rounded-2xl border border-border-subtle bg-card p-6 md:p-8">
                                        <h2 className="text-lg font-semibold text-white">General Information</h2>
                                        
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                            <div className="flex flex-col gap-2">
                                                <label className="text-sm font-medium text-white/70">Display Name</label>
                                                <Input
                                                    value={form.name}
                                                    onChange={(e) => setForm(f => ({ ...f, name: e.target.value }))}
                                                    required
                                                />
                                            </div>
                                            <div className="flex flex-col gap-2">
                                                <label className="text-sm font-medium text-white/70">Platform Domain</label>
                                                <Input
                                                    value={form.domain}
                                                    onChange={(e) => setForm(f => ({ ...f, domain: e.target.value }))}
                                                    required
                                                />
                                            </div>
                                            <div className="flex flex-col gap-2 md:col-span-2">
                                                <Select
                                                    label="Feature Tier"
                                                    options={TIER_OPTIONS}
                                                    value={form.featureTier}
                                                    onChange={(val) => setForm(f => ({ ...f, featureTier: val }))}
                                                />
                                                <p className="text-[11px] text-txt-muted">Tiers control which modules are available for the tenant to enable.</p>
                                            </div>
                                        </div>

                                        <div className="flex justify-end mt-4">
                                            <Button type="submit" disabled={saving} className="px-8 flex items-center gap-2">
                                                <Save className="w-4 h-4" />
                                                {saving ? "Saving..." : "Update Settings"}
                                            </Button>
                                        </div>
                                    </form>

                                    <div className="rounded-2xl border border-border-subtle bg-card p-6 md:p-8 flex flex-col gap-6">
                                        <h2 className="text-lg font-semibold text-white">Advanced Overrides</h2>
                                        <p className="text-sm text-txt-muted">Access rebranding and legal text overrides (Coming soon in Phase 3.5).</p>
                                        <div className="flex items-center gap-2 text-txt-muted italic text-xs">
                                            <AlertTriangle className="w-3 h-3" />
                                            Manual configuration of CSS variables and custom legal slugs.
                                        </div>
                                    </div>
                                </div>

                                <div className="flex flex-col gap-8">
                                    <div className="rounded-2xl border border-border-subtle bg-card p-6 md:p-8 flex flex-col gap-6">
                                        <h2 className="text-lg font-semibold text-white">Status & Health</h2>
                                        
                                        <div className="flex flex-col gap-4">
                                            <div className="flex items-center justify-between">
                                                <span className="text-sm text-txt-muted">Current Status</span>
                                                <span className={`text-xs font-bold px-2 py-1 rounded bg-white/5 ${
                                                    tenant?.status === "ACTIVE" ? "text-success-base" : "text-error-base"
                                                }`}>
                                                    {tenant?.status}
                                                </span>
                                            </div>
                                            <div className="flex items-center justify-between">
                                                <span className="text-sm text-txt-muted">Active Users</span>
                                                <span className="text-sm font-medium text-white">{tenant?.userCount}</span>
                                            </div>
                                            <div className="flex items-center justify-between">
                                                <span className="text-sm text-txt-muted">Provisioned</span>
                                                <span className="text-sm font-medium text-white">{tenant && new Date(tenant.createdAt).toLocaleDateString()}</span>
                                            </div>
                                        </div>

                                        <div className="pt-4 border-t border-border-subtle flex flex-col gap-3">
                                            {tenant?.status === "ACTIVE" ? (
                                                <Button 
                                                    variant="ghost" 
                                                    className="w-full text-error-base hover:bg-error-base/10 hover:text-error-base border border-error-base/20"
                                                    onClick={handleSuspend}
                                                    disabled={actionLoading}
                                                >
                                                    <ShieldAlert className="w-4 h-4 mr-2" />
                                                    Suspend Tenant
                                                </Button>
                                            ) : (
                                                <Button 
                                                    variant="ghost" 
                                                    className="w-full text-success-base hover:bg-success-base/10 hover:text-success-base border border-success-base/20"
                                                    onClick={handleReactivate}
                                                    disabled={actionLoading}
                                                >
                                                    <CheckCircle className="w-4 h-4 mr-2" />
                                                    Reactivate Tenant
                                                </Button>
                                            )}
                                        </div>
                                    </div>

                                    <div className="rounded-2xl border border-border-subtle bg-card p-6 md:p-8 flex flex-col gap-6">
                                        <h2 className="text-lg font-semibold text-white">Quick Links</h2>
                                        <div className="flex flex-col gap-2">
                                            <Button variant="ghost" size="sm" className="justify-start px-0 text-primary-base hover:bg-transparent hover:underline" asChild>
                                                <Link href={`/super-admin/tenants/${id}/features`}>Manage Feature Flags</Link>
                                            </Button>
                                            <Button variant="ghost" size="sm" className="justify-start px-0 text-primary-base hover:bg-transparent hover:underline" asChild>
                                                <Link href={`/super-admin/tenants/${id}/admins`}>Manage Administrators</Link>
                                            </Button>
                                            <Button variant="ghost" size="sm" className="justify-start px-0 text-primary-base hover:bg-transparent hover:underline" asChild>
                                                <Link href={`/super-admin/tenants/${id}/analytics`}>View Analytics</Link>
                                            </Button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </DashboardLayout>
        </RouteGuard>
    );
}
