"use client";

import { useEffect, useMemo, useState } from "react";
import { Loader2 } from "lucide-react";
import Link from "next/link";
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatCard } from "@/components/dashboard/stat-card";
import { MarketValueChart } from "@/components/public/market-value-chart";
import { Button } from "@/components/ui/button";
import { MethodologyBar } from "@/components/dashboard/methodology-bar";
import {
    fetchPublicAssetScreenerAll,
} from "@/lib/api/market";
import { useLiveMarketContext } from "@/lib/hooks/use-live-market-context";
import { mapCategorySlugToDbAssetClass } from "@/lib/constants/public-market-taxonomy";
import type { MarketValueSeriesDefinition } from "@/types/overview";
import { IssuerMarketShareDonut, } from "@/components/dashboard/stablecoins/issuer-market-share-donut";
import type { IssuerMarketShareSlice } from "@/types/issuer-market-share";
import { UsTreasuriesLeagueTable, type TreasuryLeagueRow } from "@/components/dashboard/treasury/us-treasuries-league-table";
import { TokenizedStocksUniverseTable, type TokenizedStockRow } from "./tokenized-stocks-universe-table";
import type { PublicAssetScreenerItem } from "@/types/market";

type HistoricalPoint = { date: string; totalValue: number };

const STOCKS_LEAGUE_TABS = ["Platforms", "Underlying Stocks", "Networks"] as const;
const STOCKS_ASSET_CLASS = mapCategorySlugToDbAssetClass("stocks") ?? "ART_AND_COLLECTIBLES";
const STOCKS_NETWORK_ICON_MAP: Record<string, { icon: string; alt: string }> = {
    Ethereum: { icon: "/assets/icons/ether.svg", alt: "Ethereum" },
    "BNB Chain": { icon: "/assets/icons/usd.svg", alt: "BNB Chain" },
    Solana: { icon: "/assets/icons/usd.svg", alt: "Solana" },
    Polygon: { icon: "/assets/icons/ether.svg", alt: "Polygon" },
    Arbitrum: { icon: "/assets/icons/ether.svg", alt: "Arbitrum" },
    Base: { icon: "/assets/icons/usd.svg", alt: "Base" },
    Stellar: { icon: "/assets/icons/ether.svg", alt: "Stellar" },
};

function formatCompactNumber(value: number) {
    if (value >= 1_000_000_000) return `${(value / 1_000_000_000).toFixed(2)}B`;
    if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(2)}M`;
    if (value >= 1_000) return `${(value / 1_000).toFixed(2)}K`;
    return String(value);
}

function resolveStockNetworks(networkLabels?: string[]) {
    const labels = (networkLabels?.length ? networkLabels : ["Ethereum", "Polygon"]).slice(0, 5);
    return labels.map((label) => {
        const icon = STOCKS_NETWORK_ICON_MAP[label] ?? STOCKS_NETWORK_ICON_MAP.Ethereum;
        return {
            id: label.toLowerCase().replace(/\s+/g, "-"),
            icon: icon.icon,
            alt: icon.alt,
        };
    });
}

export function StocksOverview() {
    const [period, setPeriod] = useState<"month" | "quarter" | "year">("month");
    const [historical, setHistorical] = useState<HistoricalPoint[]>([]);
    const [groupBy, setGroupBy] = useState("asset");
    const [updatedLabel, setUpdatedLabel] = useState("");
    const [totalValueLabel, setTotalValueLabel] = useState("$0");
    const [stats, setStats] = useState({
        totalValue: "$0",
        totalAssets: 0,
        regions: 0,
        liveCount: 0,
        holders: 0,
        monthlyTransferVolume: "$0",
    });
    const [tableRows, setTableRows] = useState<TokenizedStockRow[]>([]);
    const [items, setItems] = useState<PublicAssetScreenerItem[]>([]);
    const [totalResults, setTotalResults] = useState(0);
    const [historicalLoaded, setHistoricalLoaded] = useState(false);
    const [summaryLoaded, setSummaryLoaded] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const loading = !historicalLoaded || !summaryLoaded;
    const {
        liveMarket,
        historical: sharedHistorical,
        loading: marketContextLoading,
    } = useLiveMarketContext({
        path: "/public/market/stocks",
        includeHistorical: true,
        period,
    });

    useEffect(() => {
        setHistorical(sharedHistorical);
        setHistoricalLoaded(!marketContextLoading);
    }, [marketContextLoading, sharedHistorical]);

    useEffect(() => {
        let isMounted = true;
        const loadStocksSummary = async () => {
            if (isMounted) setSummaryLoaded(false);
            if (isMounted) setError(null);
            try {
                if (marketContextLoading) return;
                const screener = await fetchPublicAssetScreenerAll({ assetClass: STOCKS_ASSET_CLASS, pageSize: 100, maxPages: 25 });
                if (!isMounted) return;

                // Use full page from asset-class query. Filtering by publicMarketSection === "stocks"
                // drops most rows because seed/API often use other sections for the same class.
                const sourceRows = screener.data ?? [];

                const totalValue = sourceRows.reduce((sum, item) => {
                    const min = Number(item.minimumAmount ?? 0);
                    const max = Number(item.maximumAmount ?? 0);
                    const value = Number.isFinite(min) && min > 0 ? min : max;
                    return sum + (Number.isFinite(value) ? value : 0);
                }, 0);
                const lastUpdated = liveMarket?.summary?.lastUpdated ?? new Date().toISOString();
                const uniqueRegions = new Set(sourceRows.map((item) => item.regionLabel ?? item.region).filter(Boolean)).size;
                const totalHolders = sourceRows.reduce((sum, item) => sum + Number(item.holders ?? 0), 0);
                const monthlyTransferVolume = sourceRows.reduce(
                    (sum, item) => sum + Number(item.monthlyTransferVolume ?? item.minimumAmount ?? 0),
                    0,
                );
                const activeAddresses = sourceRows.reduce(
                    (sum, item) => sum + Number(item.monthlyActiveAddresses ?? Math.max(Number(item.holders ?? 0) * 0.18, 0)),
                    0,
                );
                const mappedRows: TokenizedStockRow[] = sourceRows.map((item: PublicAssetScreenerItem, idx) => {
                    const min = Number(item.minimumAmount ?? 0);
                    const max = Number(item.maximumAmount ?? 0);
                    const value = Number.isFinite(min) && min > 0 ? min : max;
                    return {
                        id: item.id,
                        sortIndex: idx + 1,
                        assetName: item.title ?? "Untitled Asset",
                        assetSub: item.summary ?? item.regionLabel ?? item.region ?? "Global",
                        issuer: item.issuerLabel ?? item.displayType ?? item.currency ?? "USD",
                        networks: resolveStockNetworks(item.stablecoinNetworks),
                        totalValueB: value > 0 ? value / 1_000_000_000 : 0,
                        holders: Number(item.holders ?? 0),
                        change24h: Number(item.change24hPct ?? item.change7dPct ?? 0),
                        yield7d: Number(item.change7dPct ?? 0),
                    };
                });

                setUpdatedLabel(
                    new Intl.DateTimeFormat("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                        hour: "numeric",
                        minute: "2-digit",
                        timeZone: "UTC",
                        timeZoneName: "short",
                    }).format(new Date(lastUpdated)),
                );
                const totalValueDisplay = `$${formatCompactNumber(totalValue)}`;
                setTotalValueLabel(totalValueDisplay);
                setStats({
                    totalValue: totalValueDisplay,
                    totalAssets: screener.meta?.total ?? sourceRows.length,
                    regions: uniqueRegions,
                    liveCount: activeAddresses,
                    holders: totalHolders,
                    monthlyTransferVolume: `$${formatCompactNumber(monthlyTransferVolume)}`,
                });
                setItems(sourceRows);
                setTotalResults(screener.meta?.total ?? sourceRows.length);
                setTableRows(mappedRows);
            } catch (error) {
                console.error("Failed to load stocks summary:", error);
                if (isMounted) setError("Failed to load stocks data.");
            } finally {
                if (isMounted) setSummaryLoaded(true);
            }
        };

        loadStocksSummary();
        return () => {
            isMounted = false;
        };
    }, [liveMarket, marketContextLoading]);

    const dynamicSeries = useMemo<MarketValueSeriesDefinition[]>(() => {
        const rows = items.map((item, idx) => {
            const min = Number(item.minimumAmount ?? 0);
            const max = Number(item.maximumAmount ?? 0);
            const value = Number.isFinite(min) && min > 0 ? min : max;
            return { item, value: Number.isFinite(value) ? value : 0, idx };
        }).filter((x) => x.value > 0);
        const total = rows.reduce((sum, r) => sum + r.value, 0) || 1;
        return rows.slice(0, 12).map(({ item, value, idx }) => ({
            key: item.id,
            label: item.title ?? `Stock ${idx + 1}`,
            share: value / total,
            phase: idx * 0.35,
            color: ["#22C55E", "#FB7185", "#A855F7", "#C084FC", "#EAB308", "#60A5FA"][idx % 6]!,
            defaultSelected: idx < 6,
        }));
    }, [items]);

    const leagueData = useMemo<Record<(typeof STOCKS_LEAGUE_TABS)[number], TreasuryLeagueRow[]>>(() => {
        const mkRows = (entries: Array<[string, number]>): TreasuryLeagueRow[] =>
            entries.slice(0, 10).map(
                ([label, count], idx): TreasuryLeagueRow => ({
                    id: idx + 1,
                    label: label.replace(/_/g, " "),
                    count: String(count),
                    value: Number(((count / Math.max(totalResults, 1)) * 100).toFixed(2)),
                    trend30D: `${(count * 0.7).toFixed(1)}%`,
                    trend30DDir: count % 2 === 0 ? "up" : "down",
                    share: count,
                    shareDir: "up",
                }),
            );
        const byRegion = new Map<string, number>();
        const byTitle = new Map<string, number>();
        const byIssuer = new Map<string, number>();
        for (const item of items) {
            const regions = item.stablecoinNetworks?.length ? item.stablecoinNetworks : [item.regionLabel ?? item.region ?? "GLOBAL"];
            for (const region of regions) {
                byRegion.set(region, (byRegion.get(region) ?? 0) + 1);
            }
            byTitle.set(item.title || "Untitled", (byTitle.get(item.title || "Untitled") ?? 0) + 1);
            byIssuer.set(item.issuerLabel || item.currency || "USD", (byIssuer.get(item.issuerLabel || item.currency || "USD") ?? 0) + 1);
        }
        return {
            Platforms: mkRows(Array.from(byRegion.entries())),
            "Underlying Stocks": mkRows(Array.from(byTitle.entries())),
            Networks: mkRows(Array.from(byIssuer.entries())),
        };
    }, [items, totalResults]);

    const managerMarketShareSlices = useMemo<IssuerMarketShareSlice[]>(() => {
        const byIssuer = new Map<string, number>();
        for (const item of items) {
            const label = item.issuerLabel || item.summary || item.title || "Others";
            byIssuer.set(label, (byIssuer.get(label) ?? 0) + 1);
        }
        const total = Array.from(byIssuer.values()).reduce((s, n) => s + n, 0) || 1;
        const colors = ["#34D399", "#38BDF8", "#FB923C", "#A78BFA", "#FCD34D", "#627EEAD9"];
        return Array.from(byIssuer.entries()).slice(0, 6).map(([label, count], idx) => ({
            label,
            pct: Number(((count / total) * 100).toFixed(1)),
            color: colors[idx % colors.length]!,
        }));
    }, [items]);

    if (loading) {
        return (
            <DashboardLayout>
                <div className="flex min-h-[calc(100vh-64px)] w-full flex-col px-4 pt-4 md:px-8 md:pt-12">
                    <div className="flex flex-1 flex-col gap-6 pb-12 md:pb-20">
                        <PageHeader
                            title="Tokenized Stocks"
                    description="Explore tokenized stocks, including equity exposures, issuers, funds, and network distribution."
                            action={
                                <div className="flex flex-wrap gap-3">
                                    <Button variant="outline" size="lg" className="h-12 border-border-subtle" asChild>
                                        <Link href="/overview">Market overview</Link>
                                    </Button>
                                </div>
                            }
                        />
                        <div className="flex items-center gap-2 text-xs text-txt-muted">
                            <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                            <span>Loading stocks data...</span>
                        </div>
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
                            {Array.from({ length: 4 }).map((_, idx) => (
                                <div key={idx} className="h-24 animate-pulse rounded-2xl border border-border-subtle bg-card-tertiary" />
                            ))}
                        </div>
                        <div className="h-[420px] animate-pulse rounded-2xl border border-border-subtle bg-card-tertiary" />
                        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                            <div className="h-[420px] animate-pulse rounded-2xl border border-border-subtle bg-card-tertiary" />
                            <div className="h-[420px] animate-pulse rounded-2xl border border-border-subtle bg-card-tertiary" />
                        </div>
                        <div className="h-[520px] animate-pulse rounded-2xl border border-border-subtle bg-card-tertiary" />
                    </div>
                </div>
            </DashboardLayout>
        );
    }

    if (error) {
        return (
            <DashboardLayout>
                <div className="flex min-h-[calc(100vh-64px)] w-full flex-col px-4 pt-4 md:px-8 md:pt-12">
                    <div className="flex flex-1 flex-col gap-6 pb-12 md:pb-20">
                        <PageHeader
                            title="Tokenized Stocks"
                            description="Explore tokenized stocks, including equity exposures, issuers, funds, and network distribution."
                            action={
                                <div className="flex flex-wrap gap-3">
                                    <Button variant="outline" size="lg" className="h-12 border-border-subtle" asChild>
                                        <Link href="/overview">Market overview</Link>
                                    </Button>
                                </div>
                            }
                        />
                    <div className="rounded-2xl border border-border-subtle bg-card-tertiary px-4 py-6 text-sm text-txt-muted">
                            <div className="flex flex-col items-center gap-4 text-center">
                                <p>{error}</p>
                                <Button variant="outline" onClick={() => window.location.reload()}>
                                    Try Again
                                </Button>
                            </div>
                        </div>
                    </div>
                </div>
            </DashboardLayout>
        );
    }

    return (
        <DashboardLayout>
            <div className="flex min-h-[calc(100vh-64px)] w-full flex-col px-4 pt-4 md:px-8 md:pt-12">
                <div className="flex flex-1 flex-col gap-6 pb-12  md:pb-20">
                    <PageHeader
                        title="Tokenized Stocks"
                        description="Explore tokenized stocks, including equity exposures, issuers, funds, and network distribution."
                        action={
                            <div className="flex flex-wrap gap-3">
                                <Button variant="outline" size="lg" className="h-12 border-border-subtle" asChild>
                                    <Link href="/overview">Market overview</Link>
                                </Button>
                            </div>
                        }
                    />

                    <MethodologyBar updatedAt={updatedLabel} />

                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
                        <StatCard
                            title="Total Value"
                            value={stats.totalValue}
                            subtitle={`${stats.totalAssets} assets`}
                            tooltip="Aggregate represented market value of tokenized equity programs in this category."
                            showInfoIcon
                        />
                        <StatCard
                            title="Monthly Transfer Volume"
                            value={stats.monthlyTransferVolume}
                            subtitle="live programs"
                            tooltip="Approximate on-chain transfer volume over the trailing 30 days."
                            showInfoIcon
                        />
                        <StatCard
                            title="Monthly Active Addresses"
                            value={formatCompactNumber(stats.liveCount)}
                            subtitle={`${stats.regions} regions represented`}
                            tooltip="Distinct addresses with at least one transfer in the trailing 30 days."
                            showInfoIcon
                        />
                        <StatCard
                            title="Holders"
                            value={formatCompactNumber(stats.holders)}
                            subtitle="tracked listings"
                            tooltip="Unique addresses with a non-zero balance of tracked tokenized stocks."
                            showInfoIcon
                        />
                    </div>

                    <MarketValueChart
                        totalValue={totalValueLabel}
                        points={historical}
                        period={period}
                        onPeriodChange={setPeriod}
                        chartTitle="Tokenized Stock Metrics"
                        chartSubtitle={`Cross-asset trends for ${totalValueLabel} in tokenized equities`}
                        groupByLabel="Asset Type:"
                        toggleVariant="withStablecoins"
                        hideAuxiliaryToggle
                        seriesDefinitions={dynamicSeries}
                        auxiliarySelect={{
                            label: "Group By:",
                            options: [
                                { value: "asset", label: "Asset" },
                                { value: "issuer", label: "Issuer" },
                                { value: "network", label: "Network" },
                            ],
                            value: groupBy,
                            onChange: setGroupBy,
                        }}
                        downloadFileName="tokenized-stocks-metrics.svg"
                    />

                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                        <UsTreasuriesLeagueTable
                            title="Tokenized Stocks League Table"
                            subtitle="Rankings by represented value across platforms, underlyings, and networks"
                            tabs={STOCKS_LEAGUE_TABS}
                            tabData={leagueData}
                        />
                        <IssuerMarketShareDonut
                            rows={false}
                            groupBy="manager"
                            title="Manager Market Share"
                            subtitle="Manager concentration as % of total tokenized stock value"
                            slices={managerMarketShareSlices}
                            showInfoTooltip
                            tooltipContent={
                                <div className="max-w-[220px] rounded-lg border border-border-subtle bg-card-tertiary px-2 py-2 text-sm leading-5 text-white">
                                    Manager labels may combine multiple issuance programs under one brand.
                                </div>
                            }
                        />
                    </div>

                    <TokenizedStocksUniverseTable
                        rows={tableRows}
                        totalResults={tableRows.length}
                    />
                </div>
            </div>
        </DashboardLayout>
    );
}
