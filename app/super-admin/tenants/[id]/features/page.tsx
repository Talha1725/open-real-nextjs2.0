"use client";

import { useEffect, useState, use } from "react";
import { useRouter } from "next/navigation";
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { RouteGuard } from "@/components/auth/route-guard";
import { PageHeader } from "@/components/dashboard/page-header";
import { BackLinkButton } from "@/components/dashboard/back-link-button";
import { Button } from "@/components/ui/button";
import { Swith } from "@/components/ui/swith";
import { fetchTenantDetail, updateTenantFeatures } from "@/lib/api/super-admin";
import type { TenantDetail } from "@/types/super-admin";
import type { FeatureFlags } from "@/types/tenant";
import { Save } from "lucide-react";
import Link from "next/link";
import { formatEnumLabel } from "@/lib/utils/format";

const ALL_FEATURES = [
    { key: "market_overview", description: "Public aggregated market dashboard." },
    { key: "education_hub", description: "Educational content section." },
    { key: "issuer_portal", description: "Issuer onboarding and opportunity builder." },
    { key: "portfolio_distributions", description: "Distribution tracking in portfolio." },
    { key: "portfolio_statements", description: "Statement generation and download." },
    { key: "mfa_support", description: "Multi-factor authentication." },
    { key: "custom_domain", description: "Custom domain mapping (premium)." },
    { key: "api_access", description: "External API access for integrations (premium)." },
    { key: "advanced_analytics", description: "Enhanced admin analytics (premium)." },
    { key: "audit_export", description: "Audit log CSV/PDF export." },
    { key: "custom_email_templates", description: "Tenant-managed email templates (premium)." },
    { key: "multi_currency", description: "Multiple currencies per opportunity." },
    { key: "advanced_filters", description: "Full filter set on Listings." },
];

export default function TenantFeaturesPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = use(params);
    const router = useRouter();

    const [tenant, setTenant] = useState<TenantDetail | null>(null);
    const [features, setFeatures] = useState<FeatureFlags>({});
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);

    useEffect(() => {
        const loadDetail = async () => {
            setLoading(true);
            setError(null);
            try {
                const response = await fetchTenantDetail(id);
                setTenant(response);
                // Ensure all defined features have at least a boolean value
                const defaults: FeatureFlags = {};
                ALL_FEATURES.forEach(f => {
                    defaults[f.key] = !!response.features?.[f.key];
                });
                setFeatures(defaults);
            } catch (err) {
                setError("Unable to load tenant feature flags.");
            } finally {
                setLoading(false);
            }
        };

        if (id) {
            void loadDetail();
        }
    }, [id]);

    const handleSave = async () => {
        setSaving(true);
        setError(null);
        setSuccessMessage(null);
        try {
            await updateTenantFeatures(id, features);
            setSuccessMessage("Feature flags successfully updated.");
            setTimeout(() => setSuccessMessage(null), 3000);
        } catch (err) {
            setError("Failed to update features. Please try again.");
        } finally {
            setSaving(false);
        }
    };

    const toggleFeature = (key: string, checked: boolean) => {
        setFeatures((prev) => ({ ...prev, [key]: checked }));
    };

    return (
        <RouteGuard requiredRole="SUPER_ADMIN">
            <DashboardLayout>
                <div className="px-4 md:px-8 pt-6 md:pt-10 w-full flex flex-col h-full pb-12 md:pb-20">
                    <div className="flex flex-col gap-10 w-full">
                        <div className="flex flex-col gap-10">
                            <BackLinkButton
                                href={`/super-admin/tenants/${id}/settings`}
                                label="Back to Tenant Settings"
                            />

                            <PageHeader
                                title={tenant ? `${tenant.name} Features` : "Tenant Features"}
                                description="Enable or disable modules and licensing capabilities for this tenant."
                            />
                        </div>

                        {error ? (
                            <div className="rounded-xl border border-error-base/30 bg-error-base/10 p-4">
                                <p className="text-sm text-error-base">{error}</p>
                            </div>
                        ) : null}

                        {successMessage ? (
                            <div className="rounded-xl border border-success-base/30 bg-success-base/10 p-4">
                                <p className="text-sm text-success-base">{successMessage}</p>
                            </div>
                        ) : null}

                        {loading ? (
                            <div className="text-sm text-txt-muted">Loading features...</div>
                        ) : tenant ? (
                            <div className="rounded-2xl border border-border-subtle bg-card p-5 md:p-6 flex flex-col gap-6">
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-12 gap-y-8">
                                    {ALL_FEATURES.map((feature) => (
                                        <div key={feature.key} className="flex items-start justify-between gap-4 py-2 border-b border-border-subtle/30 pb-4">
                                            <div className="flex flex-col gap-1">
                                                <div className="text-sm font-medium text-white">
                                                    {formatEnumLabel(feature.key)}
                                                </div>
                                                <div className="text-[11px] leading-relaxed text-txt-muted">
                                                    {feature.description}
                                                </div>
                                            </div>
                                            <Swith
                                                checked={features[feature.key]}
                                                onCheckedChange={(c) => toggleFeature(feature.key, c)}
                                            />
                                        </div>
                                    ))}
                                </div>

                                <div className="mt-8 pt-6 border-t border-border-subtle flex justify-end">
                                    <Button onClick={() => void handleSave()} disabled={saving} className="px-10 rounded-[10px]">
                                        <Save className="w-4 h-4 mr-2" />
                                        {saving ? "Saving..." : "Save Changes"}
                                    </Button>
                                </div>
                            </div>
                        ) : null}
                    </div>
                </div>
            </DashboardLayout>
        </RouteGuard>
    );
}
