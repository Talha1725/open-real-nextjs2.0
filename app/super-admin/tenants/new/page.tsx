"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { RouteGuard } from "@/components/auth/route-guard";
import { PageHeader } from "@/components/dashboard/page-header";
import { BackLinkButton } from "@/components/dashboard/back-link-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createTenant } from "@/lib/api/super-admin";
import { Save, Building, User, Mail } from "lucide-react";
import Link from "next/link";
import { Select } from "@/components/ui/select";

export default function CreateTenantPage() {
    const router = useRouter();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const [form, setForm] = useState({
        name: "",
        slug: "",
        domain: "",
        adminEmail: "",
        adminName: "",
        adminPassword: "",
        featureTier: "PROFESSIONAL",
    });

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);

        try {
            await createTenant(form as any);
            router.push("/super-admin/tenants");
        } catch (err: any) {
            setError(err.message || "Failed to create tenant. Please check slug/domain uniqueness.");
        } finally {
            setLoading(false);
        }
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setForm((prev) => ({ ...prev, [name]: value }));

        // Auto-generate slug from name if empty
        if (name === "name" && !form.slug) {
            setForm(prev => ({
                ...prev,
                slug: value.toLowerCase().replace(/[^a-z0-9]/g, "-").replace(/-+/g, "-").substring(0, 50)
            }));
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
                                title="Provision New Tenant"
                                description="Launch a new white-label instance with an initial administrator account."
                            />
                        </div>

                        {error && (
                            <div className="rounded-xl border border-error-base/30 bg-error-base/10 p-4 text-sm text-error-base">
                                {error}
                            </div>
                        )}

                        <form onSubmit={handleSubmit} className="flex flex-col gap-8">
                            <div className="rounded-2xl border border-border-subtle bg-card p-6 md:p-8 flex flex-col gap-6">
                                <div className="flex items-center gap-2 text-white font-semibold mb-2">
                                    <Building className="w-5 h-5 text-primary-base" />
                                    <h2>Organization Details</h2>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="flex flex-col gap-2">
                                        <label className="text-sm font-medium text-white/70">Tenant Name</label>
                                        <Input
                                            name="name"
                                            placeholder="e.g. Acme Capital"
                                            value={form.name}
                                            onChange={handleChange}
                                            required
                                        />
                                    </div>
                                    <div className="flex flex-col gap-2">
                                        <label className="text-sm font-medium text-white/70">Subscription Tier</label>
                                        <Select
                                            value={form.featureTier}
                                            onChange={(val) => setForm(prev => ({ ...prev, featureTier: val }))}
                                            options={[
                                                { label: "Starter", value: "STARTER" },
                                                { label: "Professional", value: "PROFESSIONAL" },
                                                { label: "Enterprise", value: "ENTERPRISE" }
                                            ]}
                                            required
                                        />
                                    </div>
                                    <div className="flex flex-col gap-2">
                                        <label className="text-sm font-medium text-white/70">Unique Slug</label>
                                        <Input
                                            name="slug"
                                            placeholder="acme-capital"
                                            value={form.slug}
                                            onChange={handleChange}
                                            required
                                        />
                                    </div>
                                    <div className="flex flex-col gap-2">
                                        <label className="text-sm font-medium text-white/70">Custom Domain</label>
                                        <Input
                                            name="domain"
                                            placeholder="portal.acmecapital.com"
                                            value={form.domain}
                                            onChange={handleChange}
                                            required
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="rounded-2xl border border-border-subtle bg-card p-6 md:p-8 flex flex-col gap-6">
                                <div className="flex items-center gap-2 text-white font-semibold mb-2">
                                    <User className="w-5 h-5 text-primary-base" />
                                    <h2>Initial Administrator</h2>
                                </div>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="flex flex-col gap-2 md:col-span-2">
                                        <label className="text-sm font-medium text-white/70">Full Name</label>
                                        <Input
                                            name="adminName"
                                            placeholder="John Doe"
                                            value={form.adminName}
                                            onChange={handleChange}
                                            required
                                        />
                                    </div>
                                    <div className="flex flex-col gap-2">
                                        <label className="text-sm font-medium text-white/70">Email Address</label>
                                        <div className="relative">
                                            <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
                                            <Input
                                                name="adminEmail"
                                                type="email"
                                                placeholder="admin@acmecapital.com"
                                                className="pl-10"
                                                value={form.adminEmail}
                                                onChange={handleChange}
                                                required
                                            />
                                        </div>
                                    </div>
                                    <div className="flex flex-col gap-2">
                                        <label className="text-sm font-medium text-white/70">Initial Password</label>
                                        <Input
                                            name="adminPassword"
                                            type="password"
                                            placeholder="••••••••"
                                            value={form.adminPassword}
                                            onChange={handleChange}
                                            required
                                            minLength={8}
                                        />
                                    </div>
                                </div>
                                <p className="text-[11px] text-txt-muted bg-surface/50 p-3 rounded-lg border border-border-subtle/50">
                                    <strong>Note:</strong> The administrator will be required to change this password upon their first successful login.
                                </p>
                            </div>

                            <div className="flex justify-end pt-4">
                                <Button type="submit" disabled={loading} className="px-8 mb-5 flex items-center gap-2 rounded-[10px]">
                                    <Save className="w-4 h-4" />
                                    {loading ? "Provisioning..." : "Launch Tenant"}
                                </Button>
                            </div>
                        </form>
                    </div>
                </div>
            </DashboardLayout>
        </RouteGuard>
    );
}
