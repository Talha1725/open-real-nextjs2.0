"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import DOMPurify from "dompurify";
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { PageHeader } from "@/components/dashboard/page-header";
import { InfoBanner } from "@/components/dashboard/info-banner";
import { Footer } from "@/components/dashboard/footer";
import { StatCard } from "@/components/dashboard/stat-card";
import Link from "next/link";
import { LegalInfoCard } from "@/components/dashboard/legal-info-card";
import { platformService, riskDisclosure, regulatoryInformation } from "@/public/assets/public-portal/legal";
import { legalEmail, supportEmail } from "@/public/assets/public-portal/contact";
import { fetchLegalPage } from "@/lib/api/legal";
import { useTenant } from "@/components/tenant/tenant-provider";
import type { LegalPageContent } from "@/types/legal";

export default function LegalPage() {
    const { config, isLoading: globalLoading } = useTenant();
    const [termsContent, setTermsContent] = useState<LegalPageContent | null>(null);
    const [noticesContent, setNoticesContent] = useState<LegalPageContent | null>(null);
    const [privacyContent, setPrivacyContent] = useState<LegalPageContent | null>(null);
    const [fetchingSlugs, setFetchingSlugs] = useState(true);

    useEffect(() => {
        const loadSlugs = async () => {
            setFetchingSlugs(true);
            try {
                const [terms, notices, privacy] = await Promise.allSettled([
                    fetchLegalPage("terms"),
                    fetchLegalPage("notices"),
                    fetchLegalPage("privacy")
                ]);

                if (terms.status === "fulfilled") setTermsContent(terms.value);
                if (notices.status === "fulfilled") setNoticesContent(notices.value);
                if (privacy.status === "fulfilled") setPrivacyContent(privacy.value);
            } catch (error) {
                console.error("Error fetching legal slugs:", error);
            } finally {
                setFetchingSlugs(false);
            }
        };

        loadSlugs();
    }, []);

    const loading = globalLoading || fetchingSlugs;

    const EmptyState = ({ message = "Content not available" }: { message?: string }) => (
        <div className="py-4 text-center text-txt-muted text-[13px] italic">
            {message}
        </div>
    );

    const sanitize = (html: string) => DOMPurify.sanitize(html);

    return (
        <DashboardLayout>
            <div className="px-4 md:px-8 pt-8 md:pt-12 w-full flex flex-col min-h-[calc(100vh-64px)]">
                <div className="flex-1 flex flex-col gap-6 md:gap-10 pb-12 md:pb-20">
                    <PageHeader
                        title="Legal Information"
                        description="Important legal notices, terms of service, and privacy information for the OpenReal platform."
                    />

                    <InfoBanner
                        className="mb-2"
                        title="Informational only"
                        message="Not an offer. Terms available only after verification."
                    />

                    {loading ? (
                        <div className="py-20 flex flex-col items-center justify-center gap-4 text-txt-muted">
                            <Loader2 size={32} className="animate-spin opacity-50" />
                            <span>Loading legal information...</span>
                        </div>
                    ) : (
                        <>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <LegalInfoCard
                                    icon={platformService}
                                    title="Platform Service Statement"
                                    subtitle="Understanding OpenReal's role"
                                >
                                    {termsContent?.content ? (
                                        <>
                                            <div
                                                className="prose prose-invert prose-sm max-w-none line-clamp-[12]"
                                                dangerouslySetInnerHTML={{ __html: sanitize(termsContent.content) }}
                                            />
                                            <a href="/legal/terms" className="text-primary-base hover:underline text-xs mt-4 inline-block font-semibold">
                                                Read Full Document →
                                            </a>
                                        </>
                                    ) : (
                                        <EmptyState message="Platform service statement is currently unavailable." />
                                    )}
                                </LegalInfoCard>

                                <LegalInfoCard
                                    icon={riskDisclosure}
                                    title="Privacy Policy"
                                    subtitle="Our data protection practices"
                                >
                                    {privacyContent?.content ? (
                                        <>
                                            <div
                                                className="prose prose-invert prose-sm max-w-none line-clamp-[12]"
                                                dangerouslySetInnerHTML={{ __html: sanitize(privacyContent.content) }}
                                            />
                                            <a href="/legal/privacy" className="text-primary-base hover:underline text-xs mt-4 inline-block font-semibold">
                                                Read Full Document →
                                            </a>
                                        </>
                                    ) : (
                                        <EmptyState message="Privacy policy information is currently unavailable." />
                                    )}
                                </LegalInfoCard>
                            </div>

                            <LegalInfoCard
                                icon={regulatoryInformation}
                                title="Regulatory Information"
                                subtitle="Compliance and regulatory status"
                            >
                                {noticesContent?.content ? (
                                    <>
                                        <div
                                            className="prose prose-invert prose-sm max-w-none line-clamp-[12]"
                                            dangerouslySetInnerHTML={{ __html: sanitize(noticesContent.content) }}
                                        />
                                        <a href="/legal/notices" className="text-primary-base hover:underline text-xs mt-4 inline-block font-semibold">
                                            Read Full Document →
                                        </a>
                                    </>
                                ) : (
                                    <EmptyState message="Regulatory information is currently unavailable." />
                                )}
                            </LegalInfoCard>

                            <div className="mt-4 rounded-[12px] border border-border-subtle bg-card/20 p-4 md:p-5">
                                <h3 className="text-[24px] font-semibold leading-tight text-white">Contact for Legal Inquiries</h3>
                                <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <StatCard
                                        title="Email"
                                        value={config?.support?.email || "Not available"}
                                        icon={legalEmail}
                                        showInfoIcon={false}
                                        cardClassName="rounded-[12px] bg-white/[0.08] border-white/0 hover:border-white/10"
                                        valueClassName="text-[24px] md:text-[31px] leading-[1.2] font-semibold tracking-normal text-white break-all"
                                    />
                                    <StatCard
                                        title="Phone"
                                        value={config?.support?.phone || "Not available"}
                                        icon={supportEmail}
                                        showInfoIcon={false}
                                        cardClassName="rounded-[12px] bg-white/[0.08] border-white/0 hover:border-white/10"
                                        valueClassName="text-[24px] md:text-[31px] leading-[1.2] font-semibold tracking-normal text-white"
                                    />
                                </div>
                            </div>
                        </>
                    )}
                </div>
                {/* <Footer /> */}
            </div>
        </DashboardLayout>
    );
}
