"use client";

import { useEffect, useState, useMemo } from "react";
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { PageHeader } from "@/components/dashboard/page-header";
import { Loader2, Clock } from "lucide-react";
import { fetchPublicAssetScreener } from "@/lib/api/market";
import { mapMarketNewsItems, mapDistributionData, mapRankingsData, mapMarketStats, mapTreasuryLeagueData, mapTreasuryDonutData } from "@/lib/transformers/market";
import { NewsFeed } from "@/components/public/news-feed";
import { useTenantConfig } from "@/lib/hooks/use-tenant-config";
import { useLiveMarketContext } from "@/lib/hooks/use-live-market-context";
import type { PublicMarketNewsFeedItem, PublicAssetScreenerItem } from "@/types/market";

const US_TREASURY_SECTION = "us-treasuries";

export default function NewsPage() {
    const tenant = useTenantConfig();
    const accentColor = tenant.colors.primary ?? tenant.accentColor ?? "#5490D8";
    const textPrimary = tenant.text.primary ?? "rgba(255,255,255,0.95)";
    const textSecondary = tenant.text.secondary ?? "rgba(255,255,255,0.80)";
    const textMuted = tenant.text.muted ?? "rgba(255,255,255,0.50)";
    const bgPrimary = tenant.backgrounds.primary ?? "";
    const bgSecondary = tenant.backgrounds.secondary ?? "";
    const bgTertiary = tenant.backgrounds.tertiary ?? "";

    const [treasuryScreenerData, setTreasuryScreenerData] = useState<PublicAssetScreenerItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const {
        payload: newsPayload,
        loading: marketContextLoading,
    } = useLiveMarketContext({
        path: "/public/market/news",
        query: { limit: 20 },
    });

    useEffect(() => {
        let isMounted = true;
        setLoading(true);
        setError(null);

        const loadData = async () => {
            try {
                const screener = await fetchPublicAssetScreener({ page: 1, limit: 100 }).catch(() => ({
                        data: [] as PublicAssetScreenerItem[],
                        meta: { page: 1, limit: 0, total: 0, totalPages: 0 },
                        filters: { assetClasses: [], regions: [] },
                    }));
                if (isMounted) {
                    // Filter for treasury-section instruments — same logic as /us-treasuries
                    const taggedRows = screener.data.filter(
                        (item) => item.publicMarketSection === US_TREASURY_SECTION,
                    );
                    setTreasuryScreenerData(taggedRows.length > 0 ? taggedRows : screener.data);
                }
            } catch (err) {
                console.error("Failed to load news or market data:", err);
                if (isMounted) {
                    setError("Failed to load page data. Please try again later.");
                }
            } finally {
                if (isMounted) setLoading(false);
            }
        };
        loadData();

        return () => { isMounted = false; };
    }, []);

    const newsResponse = useMemo(() => {
        if (Array.isArray(newsPayload)) {
            return { data: newsPayload, metadata: undefined };
        }

        if (!newsPayload || typeof newsPayload !== "object") {
            return { data: [] as PublicMarketNewsFeedItem[], metadata: undefined };
        }

        const payload = newsPayload as {
            data?: PublicMarketNewsFeedItem[];
            metadata?: { lastUpdated?: string };
        };

        return {
            data: payload.data ?? [],
            metadata: payload.metadata,
        };
    }, [newsPayload]);

    const newsItems = useMemo(() => mapMarketNewsItems(newsResponse.data), [newsResponse.data]);
    
    const distribution = useMemo(() => mapDistributionData(newsPayload), [newsPayload]);
    const rankings = useMemo(() => mapRankingsData(newsPayload), [newsPayload]);
    const stats = useMemo(() => mapMarketStats(newsPayload), [newsPayload]);

    // Real data from screener — same source as /us-treasuries dashboard
    const treasuryLeagueData = useMemo(() => mapTreasuryLeagueData(treasuryScreenerData), [treasuryScreenerData]);
    const treasuryDonutData = useMemo(() => mapTreasuryDonutData(treasuryScreenerData), [treasuryScreenerData]);

    const updatedLabel = useMemo(() => {
        const latest = newsResponse.metadata?.lastUpdated ?? newsItems[0]?.timestamp;
        const parsed = latest ? new Date(latest) : new Date();
        const date = Number.isNaN(parsed.getTime()) ? new Date() : parsed;

        return new Intl.DateTimeFormat("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
            hour: "numeric",
            minute: "2-digit",
            timeZone: "UTC",
            timeZoneName: "short",
        }).format(date);
    }, [newsItems, newsResponse.metadata?.lastUpdated]);

    const pageStyle = useMemo(
        () => ({
            fontFamily: tenant.typography.fontFamily,
            "--tenant-accent": accentColor,
            "--tenant-text-primary": textPrimary,
            "--tenant-text-secondary": textSecondary,
            "--tenant-text-muted": textMuted,
            ...(bgPrimary ? { "--tenant-bg-primary": bgPrimary } : {}),
            ...(bgSecondary ? { "--tenant-bg-secondary": bgSecondary } : {}),
            ...(bgTertiary ? { "--tenant-bg-tertiary": bgTertiary } : {}),
        }) as React.CSSProperties & Record<string, string>,
        [accentColor, bgPrimary, bgSecondary, bgTertiary, tenant.typography.fontFamily, textMuted, textPrimary, textSecondary]
    );

    return (
        <DashboardLayout>
            <div 
                className="px-4 md:px-8 pt-4 md:pt-12 w-full flex flex-col min-h-[calc(100vh-64px)]"
                style={pageStyle}
            >
                <div className="flex-1 flex flex-col gap-6 md:gap-10 pb-12 md:pb-20">
                    <div className="flex flex-col gap-1.5">
                        <PageHeader
                            title="News"
                            description="Stay updated with tokenized asset markets, platform developments, and regulatory insights."
                        />
                        <div className="flex items-center gap-2 text-white/40 text-[11px] font-medium pl-0.5">
                            <Clock size={12} />
                            <span>Updated: {updatedLabel}</span>
                        </div>
                    </div>

                    {loading || marketContextLoading ? (
                        <div className="py-20 flex flex-col items-center justify-center gap-4 text-txt-muted">
                            <Loader2 size={32} className="animate-spin opacity-50" />
                            <span>Loading news...</span>
                        </div>
                    ) : error ? (
                        <div className="py-20 flex flex-col items-center justify-center text-center text-txt-muted gap-4">
                            <p>{error}</p>
                        </div>
                    ) : (
                        <NewsFeed 
                            items={newsItems} 
                            distributionData={distribution}
                            rankingsData={rankings}
                            totalMarketValue={stats[0]?.value}
                            treasuryLeagueData={treasuryLeagueData}
                            treasuryDonutData={treasuryDonutData}
                        />
                    )}
                </div>
            </div>
        </DashboardLayout>
    );
}
