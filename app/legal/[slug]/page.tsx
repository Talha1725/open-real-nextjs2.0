"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Loader2, ArrowLeft } from "lucide-react";
import DOMPurify from "dompurify";
import Link from "next/link";
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { PageHeader } from "@/components/dashboard/page-header";
import { InfoBanner } from "@/components/dashboard/info-banner";
import { LegalInfoCard } from "@/components/dashboard/legal-info-card";
import { Button } from "@/components/ui/button";
import { fetchLegalPage } from "@/lib/api/legal";
import type { LegalPageContent } from "@/types/legal";

const SLUG_DISPLAY_MAP: Record<string, { title: string; subtitle: string }> = {
    terms: {
        title: "Platform Service Statement",
        subtitle: "Understanding OpenReal's role",
    },
    privacy: {
        title: "Privacy Policy",
        subtitle: "Our data protection practices",
    },
    notices: {
        title: "Regulatory Information",
        subtitle: "Compliance and regulatory status",
    },
};

export default function IndividualLegalPage() {
    const params = useParams();
    const slug = params?.slug as string;

    const [content, setContent] = useState<LegalPageContent | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!slug) return;

        const loadContent = async () => {
            setLoading(true);
            setError(null);
            try {
                const data = await fetchLegalPage(slug);
                setContent(data);
            } catch (err) {
                console.error(`Error fetching legal content for ${slug}:`, err);
                setError("The requested legal document is currently unavailable.");
            } finally {
                setLoading(false);
            }
        };

        loadContent();
    }, [slug]);

    const displayInfo = SLUG_DISPLAY_MAP[slug] || {
        title: "Legal Document",
        subtitle: "Platform policies and notices",
    };

    const sanitize = (html: string) => DOMPurify.sanitize(html);

    return (
        <DashboardLayout>
            <div className="px-4 md:px-8 pt-8 md:pt-12 w-full flex flex-col min-h-[calc(100vh-64px)]">
                <div className="flex-1 flex flex-col gap-6 md:gap-8 pb-12 md:pb-20">
                    <div className="flex flex-col gap-4">
                        <Button
                            asChild
                            variant="ghost"
                            size="sm"
                            className="w-fit h-auto p-0 text-txt-muted hover:text-white hover:bg-transparent -ml-1 gap-2"
                        >
                            <a href="/legal">
                                <ArrowLeft size={16} />
                                Back to Legal Center
                            </a>
                        </Button>
                        
                        <PageHeader
                            title={displayInfo.title}
                            description={displayInfo.subtitle}
                        />
                    </div>

                    <InfoBanner
                        className="mb-2"
                        title="Informational only"
                        message="Not an offer. Terms available only after verification."
                    />

                    {loading ? (
                        <div className="py-20 flex flex-col items-center justify-center gap-4 text-txt-muted">
                            <Loader2 size={32} className="animate-spin opacity-50" />
                            <span>Loading document...</span>
                        </div>
                    ) : error ? (
                        <div className="py-20 text-center text-txt-muted">
                            <p className="mb-4">{error}</p>
                            <Button asChild variant="outline">
                                <Link href="/legal">Return to Legal Center</Link>
                            </Button>
                        </div>
                    ) : (
                        <LegalInfoCard
                            title={displayInfo.title}
                            className="rounded-[12px] bg-card/20 p-4 md:p-6"
                        >
                            {content?.content ? (
                                <div
                                    className="prose prose-invert prose-sm max-w-none"
                                    dangerouslySetInnerHTML={{ __html: sanitize(content.content) }}
                                />
                            ) : (
                                <div className="py-8 text-center text-txt-muted text-[13px] italic">
                                    Content is currently unavailable.
                                </div>
                            )}
                        </LegalInfoCard>
                    )}
                </div>
            </div>
        </DashboardLayout>
    );
}
