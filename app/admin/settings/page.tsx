"use client";

import { useEffect, useMemo, useState } from "react";
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { RouteGuard } from "@/components/auth/route-guard";
import { PageHeader } from "@/components/dashboard/page-header";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { fetchAdminSettings } from "@/lib/api/admin";
import type { TenantConfig } from "@/types/admin";
import { BrandingForm } from "@/components/admin/settings/branding-form";
import { LegalForm } from "@/components/admin/settings/legal-form";
import { SupportForm } from "@/components/admin/settings/support-form";
import { IntegrationsForm } from "@/components/admin/settings/integrations-form";
import { WorkflowsForm } from "@/components/admin/settings/workflows-form";
import { AdminNewsForm } from "../../../components/admin/content/admin-news-form";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Loader2, Newspaper, Palette, Scale, Share2, Shield, Settings2 } from "lucide-react";

export default function AdminSettingsPage() {
    const [config, setConfig] = useState<TenantConfig | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const searchParams = useSearchParams();
    const router = useRouter();
    const pathname = usePathname();

    const activeTab = useMemo(() => {
        const tab = searchParams.get("tab");
        if (!tab) return "branding";
        const allowed = new Set(["branding", "legal", "support", "integrations", "workflows", "news"]);
        return allowed.has(tab) ? tab : "branding";
    }, [searchParams]);

    const loadSettings = async () => {
        setLoading(true);
        setError(null);
        try {
            const data = await fetchAdminSettings();
            setConfig(data);
        } catch (err) {
            setError("Unable to load tenant settings. Please try again later.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        void loadSettings();
    }, []);

    return (
        <RouteGuard requiredRole="ADMIN">
            <DashboardLayout>
                <div className="px-4 md:px-8 pt-4 md:pt-12 w-full flex flex-col h-full pb-12">
                    <div className="flex flex-col gap-6 md:gap-8 max-w-6xl">
                        <PageHeader 
                            title="Tenant Settings" 
                            description="Configure branding, legal content, integrations, and operational workflows."
                        />

                        {loading ? (
                            <div className="flex items-center justify-center min-h-[400px]">
                                <Loader2 className="w-8 h-8 animate-spin text-accent-base" />
                            </div>
                        ) : error || !config ? (
                            <div className="p-8">
                                <div className="rounded-xl border border-error-base/30 bg-error-base/10 p-6 text-center">
                                    <p className="text-error-base">{error || "Failed to load configuration."}</p>
                                    <button 
                                        onClick={() => void loadSettings()}
                                        className="mt-4 text-sm font-medium text-white underline hover:no-underline"
                                    >
                                        Retry
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <Tabs
                                value={activeTab}
                                onValueChange={(next) => {
                                    const params = new URLSearchParams(searchParams.toString());
                                    params.set("tab", next);
                                    router.replace(`${pathname}?${params.toString()}`);
                                }}
                                className="w-full"
                            >
                                <TabsList className="bg-surface/50 border border-border-subtle p-1 rounded-xl mb-8 flex-wrap h-auto">
                                    <TabsTrigger value="branding" className="gap-2 px-4 py-2">
                                        <Palette className="w-4 h-4" />
                                        Branding
                                    </TabsTrigger>
                                    <TabsTrigger value="legal" className="gap-2 px-4 py-2">
                                        <Scale className="w-4 h-4" />
                                        Legal
                                    </TabsTrigger>
                                    <TabsTrigger value="support" className="gap-2 px-4 py-2">
                                        <Share2 className="w-4 h-4" />
                                        Support
                                    </TabsTrigger>
                                    <TabsTrigger value="integrations" className="gap-2 px-4 py-2">
                                        <Shield className="w-4 h-4" />
                                        Integrations
                                    </TabsTrigger>
                                    <TabsTrigger value="workflows" className="gap-2 px-4 py-2">
                                        <Settings2 className="w-4 h-4" />
                                        Workflows
                                    </TabsTrigger>
                                    <TabsTrigger value="news" className="gap-2 px-4 py-2">
                                        <Newspaper className="w-4 h-4" />
                                        News
                                    </TabsTrigger>
                                </TabsList>

                                <div className="rounded-2xl border border-border-subtle bg-card p-6 md:p-8">
                                    <TabsContent value="branding" className="mt-0 outline-none">
                                        <BrandingForm initialData={config.branding} />
                                    </TabsContent>
                                    <TabsContent value="legal" className="mt-0 outline-none">
                                        <LegalForm initialData={config.legal} />
                                    </TabsContent>
                                    <TabsContent value="support" className="mt-0 outline-none">
                                        <SupportForm initialData={config.support} />
                                    </TabsContent>
                                    <TabsContent value="integrations" className="mt-0 outline-none">
                                        <IntegrationsForm initialData={config.integrations} />
                                    </TabsContent>
                                    <TabsContent value="workflows" className="mt-0 outline-none">
                                        <WorkflowsForm initialData={config.workflows} />
                                    </TabsContent>
                                    <TabsContent value="news" className="mt-0 outline-none">
                                        <AdminNewsForm />
                                    </TabsContent>
                                </div>
                            </Tabs>
                        )}
                    </div>
                </div>
            </DashboardLayout>
        </RouteGuard>
    );
}
