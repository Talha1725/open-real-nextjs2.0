"use client";

import { useState } from "react";
import Image from "next/image";
import { Clock, ExternalLink } from "lucide-react";
import { NewsItem } from "@/types/public";
import { NewsArticleModal } from "./NewsArticleModal";
import { StatusPill } from "@/components/common/status-pill";
import { TabNav } from "@/components/dashboard/tab-nav";
import { Pagination } from "@/components/dashboard/pagination";
import { newsImages, forwardIcon } from "@/public/assets/public-portal/news";
import { AssetDistributionChart } from "./asset-distribution-chart";
import { RankingsTable } from "./rankings-table";
import { UsTreasuriesLeagueTable, type TreasuryLeagueRow } from "@/components/dashboard/treasury/us-treasuries-league-table";
import { IssuerMarketShareDonut } from "@/components/dashboard/stablecoins/issuer-market-share-donut";
import type { IssuerMarketShareSlice } from "@/types/issuer-market-share";
import { DistributionItem, RankingItem } from "@/types/overview";
import { formatRelativeTime } from "@/lib/utils/format";

const TREASURY_DONUT_GROUP_OPTIONS = [
    { value: "instrument", label: "Instrument" },
    { value: "issuer", label: "Issuer" },
    { value: "currency", label: "Currency" },
] as const;

function TreasuriesTabView({
    leagueData,
    donutData,
}: {
    leagueData?: Record<string, TreasuryLeagueRow[]>;
    donutData?: Record<string, IssuerMarketShareSlice[]>;
}) {
    const [donutGroup, setDonutGroup] = useState("instrument");

    return (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-in fade-in duration-500">
            <UsTreasuriesLeagueTable
                tabs={["Networks", "Managers", "Platforms", "Asset Classes"]}
                tabData={leagueData}
            />
            <IssuerMarketShareDonut
                rows={false}
                legendSwatch="square"
                title="Value Distribution by Instrument"
                subtitle="Share of category value by grouping"
                groupByLabel="Group By:"
                groupByOptions={[...TREASURY_DONUT_GROUP_OPTIONS]}
                groupBy={donutGroup}
                onGroupByChange={setDonutGroup}
                dataByGroup={donutData}
                tooltipContent={
                    <div className="max-w-[220px] rounded-lg border border-border-subtle bg-card-tertiary px-2 py-2 text-sm leading-5 text-white">
                        Aggregated from available screener records.
                    </div>
                }
            />
        </div>
    );
}

export function NewsFeed({
    items,
    distributionData,
    rankingsData,
    totalMarketValue,
    treasuryLeagueData,
    treasuryDonutData,
}: {
    items: Partial<NewsItem>[],
    distributionData?: DistributionItem[],
    rankingsData?: RankingItem[] | Record<string, RankingItem[]>,
    totalMarketValue?: string,
    treasuryLeagueData?: Record<string, TreasuryLeagueRow[]>,
    treasuryDonutData?: Record<string, IssuerMarketShareSlice[]>,
}) {
    const [activeCategory, setActiveCategory] = useState("All News");
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState(10);
    const [selectedNews, setSelectedNews] = useState<NewsItem | null>(null);
    const NEWS_CATEGORIES = [
        "All News",
        "Platform Updates",
        "Regulatory",
        "Stablecoins",
        "Credit",
        "Stocks",
        "Asset Value Distribution",
        "Treasuries"
    ];

    const normalizeCategory = (cat?: string) => {
        if (!cat) return "";
        return cat.trim().toUpperCase().replace(/\s+/g, "_");
    };

    const CATEGORY_KEYWORDS: Record<string, string[]> = {
        "Platform Updates": ["platform", "infrastructure", "upgrade", "settlement", "audit", "platform developments", "onboarding"],
        "Regulatory": ["regulatory", "regulation", "legal", "sec", "compliance", "framework", "policy", "insights"],
        "Stablecoins": ["stablecoin", "usdc", "usdt", "peg", "fiat", "liquidity"],
        "Credit": ["credit", "loan", "lending", "debt", "private credit", "cash management"],
        "Stocks": ["stock", "equity", "equities", "shares", "tokenized shares"],
        "Asset Value Distribution": ["distribution", "allocation", "portfolio", "breakdown", "asset value"],
        "Treasuries": ["treasury", "treasuries", "bond", "govt", "short-term", "short-duration"]
    };

    const displayItems: NewsItem[] = items.map((item, idx) => ({
        id: item.id || `news-${idx}`,
        title: item.title || "Untitled News",
        description: item.description || "No description available.",
        category: (item.category || "General").trim(),
        time: item.time || (item.timestamp ? formatRelativeTime(item.timestamp) : "1d ago"),
        readTime: item.readTime || "2 min read",
        source: item.source || "OpenReal Market Portal",
        path: item.path,
    }));

    const activeCategoryValue = NEWS_CATEGORIES.includes(activeCategory) ? activeCategory : "All News";

    const filteredItems = (() => {
        if (activeCategoryValue === "All News") return displayItems;

        const normalizedActive = normalizeCategory(activeCategoryValue);
        const keywords = CATEGORY_KEYWORDS[activeCategoryValue] || [];

        return displayItems.filter((item) => {
            const normalizedItem = normalizeCategory(item.category);

            // 1. Direct Category Match (Priority)
            const isCategoryMatch = normalizedItem === normalizedActive ||
                normalizedItem.includes(normalizedActive) ||
                normalizedActive.includes(normalizedItem);

            if (isCategoryMatch) return true;

            // 2. Keyword Match (Fallback for generic CATEGORY: "NEWS")
            const textToSearch = `${item.title} ${item.description}`.toLowerCase();
            return keywords.some((keyword) => textToSearch.includes(keyword.toLowerCase()));
        });
    })();

    const featuredItem = filteredItems[0];
    const paginatedUpdates = filteredItems.slice(1);
    const startIdx = Math.max(0, (currentPage - 1) * itemsPerPage);
    const latestUpdates = paginatedUpdates.slice(startIdx, startIdx + itemsPerPage);
    const totalLatestItems = Math.max(0, filteredItems.length - 1);

    const noResults = filteredItems.length === 0;

    return (
        <div className="flex flex-col gap-6 md:gap-8">
            {/* Featured Article - Always at the top if results exist */}
            {!noResults && featuredItem && (
                <div className="bg-card border rounded-[20px] overflow-visible group transition-all relative" style={{ borderColor: "var(--color-border-subtle)" }}>
                    <div className="absolute -top-[14px] left-6 z-20">
                        <StatusPill label="Featured Analysis" tone="warning" variant="solid" />
                    </div>

                    <div className="flex flex-col md:flex-row min-h-[300px]">
                        <div className="flex-1 p-6 md:p-10 flex flex-col justify-start gap-4">
                            <div className="h-2" />

                            <div className="flex items-center gap-3 text-[11px]" style={{ color: "var(--color-text-muted)" }}>
                                <span
                                    className="px-2 py-0.5 rounded-md border font-medium whitespace-nowrap"
                                    style={{
                                        background: "color-mix(in srgb, var(--color-primary), transparent 95%)",
                                        borderColor: "color-mix(in srgb, var(--color-primary), transparent 85%)",
                                        color: "var(--color-primary)"
                                    }}
                                >
                                    #{featuredItem.category}
                                </span>
                                <div className="flex items-center gap-1">
                                    <Clock size={12} />
                                    <span>{featuredItem.time}</span>
                                </div>
                                <div className="w-1 h-1 rounded-full bg-current opacity-20" />
                                <span>{featuredItem.readTime}</span>
                            </div>

                            <h2 className="text-xl md:text-[22px] font-bold leading-tight" style={{ color: "var(--color-text-primary)" }}>
                                {featuredItem.title}
                            </h2>

                            <p className="text-sm leading-relaxed font-normal line-clamp-3" style={{ color: "var(--color-text-muted)" }}>
                                {featuredItem.description}
                            </p>

                            <button
                                onClick={() => setSelectedNews(featuredItem)}
                                className="flex items-center gap-2 text-sm font-medium mt-auto group/btn transition-colors"
                                style={{ color: "var(--color-text-primary)" }}
                            >
                                Read more <ExternalLink size={14} className="opacity-40 group-hover/btn:opacity-100 transition-colors" style={{ color: "var(--color-primary)" }} />
                            </button>
                        </div>
                        <div
                            onClick={() => setSelectedNews(featuredItem)}
                            className="md:w-[50%] relative overflow-hidden min-h-[240px] md:min-h-0 cursor-pointer flex items-center justify-end p-6 pr-10"
                        >
                            <div className="relative w-full h-[85%]">
                                <Image
                                    src={newsImages}
                                    alt={featuredItem.title}
                                    fill
                                    priority
                                    className="object-contain object-right transition-transform duration-500 group-hover:scale-[1.02]"
                                />
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Tab Navigation - Now below the featured item */}
            <TabNav
                items={NEWS_CATEGORIES.map((cat) => ({ key: cat, label: cat }))}
                activeKey={activeCategoryValue}
                onChange={(key) => {
                    setActiveCategory(key);
                    setCurrentPage(1);
                }}
                className="justify-start"
                style={{ borderColor: "var(--color-border-subtle)" }}
            />

            {activeCategoryValue === "Asset Value Distribution" ? (
                <div className="flex flex-col gap-6 md:gap-8 animate-in fade-in duration-500">
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                        <div className="lg:col-span-2">
                            <RankingsTable data={rankingsData} />
                        </div>
                        <div className="lg:col-span-1">
                            <AssetDistributionChart
                                data={distributionData}
                                totalValue={totalMarketValue}
                            />
                        </div>
                    </div>
                </div>
            ) : activeCategoryValue === "Treasuries" ? (
                <TreasuriesTabView
                    leagueData={treasuryLeagueData}
                    donutData={treasuryDonutData}
                />
            ) : noResults ? (
                <div className="rounded-[20px] border p-12 text-center transition-all bg-card" style={{ borderColor: "var(--color-border-subtle)" }}>
                    <div className="flex flex-col items-center gap-4 opacity-40">
                        <div className="w-12 h-12 rounded-full border-2 border-dashed flex items-center justify-center" style={{ borderColor: "var(--color-primary)" }}>
                            <span className="text-xl font-bold" style={{ color: "var(--color-primary)" }}>!</span>
                        </div>
                        <div className="flex flex-col gap-1">
                            <p className="text-base font-semibold" style={{ color: "var(--color-text-primary)" }}>
                                No articles found
                            </p>
                            <p className="text-sm" style={{ color: "var(--color-text-muted)" }}>
                                There are currently no updates in the &quot;{activeCategoryValue}&quot; category.
                            </p>
                        </div>
                    </div>
                </div>
            ) : (
                <div className="flex flex-col gap-6 md:gap-8">
                    <div className="flex flex-col gap-6">
                        <h3 className="text-xl font-bold" style={{ color: "var(--color-text-primary)" }}>Latest Updates</h3>
                        <div className="flex flex-col gap-4">
                            {latestUpdates.map((item) => (
                                <div
                                    key={item.id}
                                    onClick={() => setSelectedNews(item)}
                                    className="bg-card rounded-[16px] p-6 transition-all group flex items-start gap-4 cursor-pointer border"
                                    style={{ borderColor: "var(--color-border-subtle)" }}
                                >
                                    <div className="flex flex-col gap-3 flex-1">
                                        <div className="flex items-center gap-3 text-[11px]" style={{ color: "var(--color-text-muted)" }}>
                                            <span
                                                className="px-2 py-0.5 rounded-md border font-medium"
                                                style={{
                                                    background: "color-mix(in srgb, var(--color-primary), transparent 95%)",
                                                    borderColor: "color-mix(in srgb, var(--color-primary), transparent 85%)",
                                                    color: "var(--color-primary)"
                                                }}
                                            >
                                                #{item.category}
                                            </span>
                                            <div className="flex items-center gap-1">
                                                <Clock size={12} />
                                                <span>{item.time}</span>
                                            </div>
                                            <div className="w-1 h-1 rounded-full bg-current opacity-20" />
                                            <span>{item.readTime}</span>
                                        </div>
                                        <h4 className="text-base font-bold leading-snug transition-colors group-hover:text-[var(--color-primary)]" style={{ color: "var(--color-text-primary)" }}>
                                            {item.title}
                                        </h4>
                                        <p className="text-sm leading-relaxed max-w-[90%] line-clamp-2" style={{ color: "var(--color-text-muted)" }}>
                                            {item.description}
                                        </p>
                                    </div>
                                    <div className="rounded-lg bg-white/5 border flex items-center justify-center transition-all shrink-0 p-1 group-hover:bg-opacity-10" style={{ borderColor: "var(--color-border-subtle)" }}>
                                        <Image src={forwardIcon} alt="Forward" width={15} height={15} className="opacity-40 group-hover:opacity-100 transition-opacity" />
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    <Pagination
                        totalItems={totalLatestItems}
                        itemsPerPage={itemsPerPage}
                        currentPage={currentPage}
                        onPageChange={setCurrentPage}
                        onItemsPerPageChange={(count) => {
                            setItemsPerPage(count);
                            setCurrentPage(1);
                        }}
                        itemsLabel="articles"
                        className="mt-4 !pt-0 !border-t-0"
                    />
                </div>
            )}

            <NewsArticleModal
                item={selectedNews}
                isOpen={!!selectedNews}
                onClose={() => setSelectedNews(null)}
            />
        </div>
    );
}
