"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";

import { Button } from "@/components/ui/button";
import { InfoBanner } from "@/components/dashboard/info-banner";
import { LegalInfoCard } from "@/components/dashboard/legal-info-card";
import { fetchEducationArticle } from "@/lib/api/education";
import type { EducationArticleDetail } from "@/types/education";
import { backEducation } from "@/public/assets/public-portal/education";
import { educationArticles } from "@/lib/education-data";
import { formatRelativeTime } from "@/lib/utils/format";

/**
 * Main Page Component with Suspense Boundary
 * Required for build-time safety when using useSearchParams()
 */
export default function EducationArticlePage() {
    return (
        <Suspense fallback={<ArticleLoadingState />}>
            <EducationArticleContent />
        </Suspense>
    );
}

function ArticleLoadingState() {
    return (
        <DashboardLayout>
            <div className="px-4 md:px-8 pt-8 md:pt-12 w-full flex flex-col min-h-[calc(100vh-64px)]">
                <div className="flex-1 flex flex-col gap-6 pb-12 md:pb-20">
                    <div className="py-20 flex flex-col items-center justify-center gap-4 text-txt-muted">
                        <Loader2 size={32} className="animate-spin opacity-50" />
                        <span>Loading education assets...</span>
                    </div>
                </div>

            </div>
        </DashboardLayout>
    );
}

function EducationArticleContent() {
    const searchParams = useSearchParams();

    // Slug is primary, index is fallback for legacy compatibility
    const slug = searchParams.get("slug");
    const index = searchParams.get("index");

    const [article, setArticle] = useState<EducationArticleDetail | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        let isMounted = true;
        setLoading(true);
        setError(null);

        // Fetch by slug if provided, otherwise fallback to index logic
        const targetSlug = slug || (index ? educationArticles[Number.parseInt(index, 10)]?.slug : null);

        if (!targetSlug) {
            setError("Article not found.");
            setLoading(false);
            return;
        }

        fetchEducationArticle(targetSlug)
            .then((data) => {
                if (isMounted) {
                    setArticle(data);
                    setLoading(false);
                }
            })
            .catch(() => {
                if (isMounted) {
                    setError("Article content unavailable.");
                    setLoading(false);
                }
            });

        return () => { isMounted = false; };
    }, [slug, index]);

    return (
        <DashboardLayout>
            <div className="px-4 md:px-8 pt-8 md:pt-12 w-full flex flex-col min-h-[calc(100vh-64px)]">
                <div className="flex-1 flex flex-col gap-6 pb-12 md:pb-20">
                    <Button
                        asChild
                        variant="ghost"
                        size="sm"
                        className="w-fit text-[14px] font-semibold text-txt-secondary hover:bg-transparent active:bg-transparent"
                    >
                        <Link href="/education">
                            <Image src={backEducation} alt="Back" width={48} height={48} />
                            Back to Education
                        </Link>
                    </Button>
                    <InfoBanner />

                    {loading ? (
                        <div className="py-20 flex flex-col items-center justify-center gap-4 text-txt-muted">
                            <Loader2 size={32} className="animate-spin opacity-50" />
                            <span>Fetching article content...</span>
                        </div>
                    ) : error ? (
                        <div className="py-20 text-center text-txt-muted">
                            <p className="mb-4">{error}</p>
                            <Button asChild variant="outline">
                                <Link href="/education">Return to Education Center</Link>
                            </Button>
                        </div>
                    ) : article ? (
                        <div className="flex flex-col gap-4">
                            <div className="flex flex-col gap-2">
                                <h2 className="text-[30px] md:text-[36px] leading-tight font-semibold text-white">
                                    {article.title}
                                </h2>
                                <p className="text-white/60 text-[11px] leading-tight uppercase tracking-wider">
                                    {article.category}
                                    {article.publishedAt && (
                                        <> · {formatRelativeTime(article.publishedAt)}</>
                                    )}
                                </p>
                            </div>

                            <LegalInfoCard
                                title="Education Content"
                                className="rounded-[12px] bg-card/50 p-4 md:p-5 gap-0"
                                contentClassName="mt-2 text-[12px] md:text-[13px] text-txt-secondary leading-[1.7]"
                            >
                                <div
                                    className="prose prose-invert prose-sm max-w-none"
                                    dangerouslySetInnerHTML={{ __html: article.body }}
                                />
                            </LegalInfoCard>
                        </div>
                    ) : null}
                </div>

            </div>
        </DashboardLayout>
    );
}
