"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Search, Clock, Loader2 } from "lucide-react";
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { PageHeader } from "@/components/dashboard/page-header";
import { InfoBanner } from "@/components/dashboard/info-banner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { educationTopics } from "@/lib/education-data";
import { fetchEducationArticles } from "@/lib/api/education";
import type { EducationArticleSummary } from "@/types/education";
import { formatRelativeTime } from "@/lib/utils/format";
import {
    book,
    platformService,
    realWorld,
    riskDisclosure,
    settings as settingsIcon,
} from "@/public/assets/public-portal/education";

const TOPIC_ICON_MAP: Record<string, string> = {
    Briefcase: realWorld,
    Layout: platformService,
    AlertCircle: riskDisclosure,
    Settings: settingsIcon,
    ShieldCheck: book,
};

export default function EducationPage() {
    const [listSearchQuery, setListSearchQuery] = useState("");
    const [articles, setArticles] = useState<EducationArticleSummary[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        let isMounted = true;
        fetchEducationArticles("EDUCATION")
            .then((data) => {
                if (isMounted) {
                    setArticles(data);
                    setLoading(false);
                }
            })
            .catch(() => {
                if (isMounted) {
                    setError("Failed to load featured articles.");
                    setLoading(false);
                }
            });

        return () => { isMounted = false; };
    }, []);

    const normalizedQuery = useMemo(
        () => listSearchQuery.trim().toLowerCase(),
        [listSearchQuery],
    );

    const filteredArticles = useMemo(() => {
        if (!normalizedQuery) return articles;

        return articles.filter((article) => {
            const title = article.title.toLowerCase();
            const category = (article.category ?? "").toLowerCase();
            const slug = (article.slug ?? "").toLowerCase();
            return (
                title.includes(normalizedQuery) ||
                category.includes(normalizedQuery) ||
                slug.includes(normalizedQuery)
            );
        });
    }, [normalizedQuery, articles]);

    return (
        <DashboardLayout>
            <div className="px-4 md:px-8 pt-8 md:pt-12 w-full flex flex-col min-h-[calc(100vh-64px)]">
                <div className="flex-1 flex flex-col gap-6 md:gap-10 pb-12 md:pb-20">
                    <PageHeader
                        title="Education Center"
                        description="Build your knowledge of alternative investments with our comprehensive educational resources."
                    />

                    <InfoBanner />

                    <section className="bg-card/20 border border-border-subtle rounded-[24px] p-6 md:p-8">
                        <div className="flex flex-col gap-2 mb-8">
                            <h2 className="text-xl font-bold text-white">Browse by Topic</h2>
                            <p className="text-txt-muted text-sm">Explore educational content organized by subject area.</p>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                            {educationTopics.map((topic, i: number) => {
                                const iconSrc = TOPIC_ICON_MAP[topic.icon] || book;
                                return (
                                    <div
                                        key={i}
                                        className="bg-card border border-white/5 rounded-[20px] p-6 flex flex-col gap-6 hover:bg-white/[0.05] transition-all group"
                                    >
                                        <div className="flex gap-4">
                                            <div className="w-12 h-12   flex items-center justify-center flex-shrink-0">
                                                <Image src={iconSrc} alt={topic.title} width={40} height={40} className="rounded-[10px]" />
                                            </div>
                                            <div className="flex flex-col gap-2">
                                                <h3 className="text-base font-bold text-white">{topic.title}</h3>
                                                <p className="text-white/80 text-[12px] leading-[1.6] line-clamp-3">
                                                    {topic.description}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="flex border-t border-white/5 pt-4">
                                            <Button asChild variant="ghost" className="h-auto p-0 text-white font-bold hover:bg-transparent hover:text-white hover:gap-3 transition-all flex items-center gap-2">
                                                <Link href={topic.href}>
                                                    View Articles
                                                    <Image src="/assets/auth/backToLogin.png" alt="arrow" width={16} height={16} className="rotate-180" />
                                                </Link>
                                            </Button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </section>

                    <section className="bg-card/20 border border-border-subtle rounded-[24px] p-6 md:p-8">
                        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
                            <div className="flex flex-col gap-2">
                                <h2 className="text-xl font-bold text-white">Featured Articles</h2>
                                <p className="text-txt-muted text-sm">Start with these foundational resources</p>
                            </div>

                            <div className="w-full md:w-[320px]">
                                <Input
                                    placeholder="Search"
                                    className="h-12 bg-input-bg border-white/10 rounded-xl focus:ring-primary-base"
                                    leftIcon={<Search size={18} />}
                                    value={listSearchQuery}
                                    onChange={(e) => setListSearchQuery(e.target.value)}
                                />
                            </div>
                        </div>

                        {loading ? (
                            <div className="py-20 flex flex-col items-center justify-center gap-4 text-txt-muted">
                                <Loader2 size={32} className="animate-spin opacity-50" />
                                <span>Loading articles...</span>
                            </div>
                        ) : error ? (
                            <div className="py-20 text-center text-txt-muted">
                                {error}
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                {filteredArticles.map((article, i: number) => (
                                    <div
                                        key={article.id || i}
                                        className="bg-card border border-white/5 rounded-[20px] p-6 flex flex-col gap-4 hover:bg-white/[0.05] transition-all group"
                                    >
                                        <div className="flex items-center gap-2 text-txt-muted text-[12px]">
                                            <Clock size={14} />
                                            <span>
                                                {article.publishedAt
                                                    ? formatRelativeTime(article.publishedAt)
                                                    : "Draft"}
                                            </span>
                                        </div>
                                        <div className="flex flex-col gap-2">
                                            <h3 className="text-base font-bold text-white group-hover:text-primary-base transition-colors line-clamp-2">
                                                {article.title}
                                            </h3>
                                            <p className="text-white/60 text-[11px] leading-tight uppercase tracking-wider">
                                                {article.category}
                                            </p>
                                        </div>
                                        <Button asChild variant="ghost" className="h-auto p-0 text-white font-bold hover:bg-transparent hover:text-white hover:gap-3 transition-all mt-auto flex justify-start gap-2">
                                            <Link href={`/education/article?slug=${article.slug}`}>
                                                Read
                                                <Image src="/assets/auth/backToLogin.png" alt="arrow" width={16} height={16} className="rotate-180" />
                                            </Link>
                                        </Button>
                                    </div>
                                ))}
                                {filteredArticles.length === 0 && (
                                    <div className="col-span-full py-20 text-center flex flex-col items-center gap-4">
                                        <Search size={40} className="text-txt-muted opacity-20" />
                                        <p className="text-txt-muted">
                                            {normalizedQuery
                                                ? `No articles found matching "${listSearchQuery.trim()}"`
                                                : "No featured articles available."}
                                        </p>
                                    </div>
                                )}
                            </div>
                        )}
                    </section>
                </div>
                {/* <Footer /> */}
            </div>
        </DashboardLayout>
    );
}
