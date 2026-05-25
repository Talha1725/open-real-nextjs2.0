"use client";

import { useEffect, useMemo, useState } from "react";
import { MethodologyBar } from "@/components/dashboard/methodology-bar";
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatCard } from "@/components/dashboard/stat-card";
import { MarketValueChart } from "@/components/public/market-value-chart";
import { Button } from "@/components/ui/button";
import { fetchPublicAssetScreener } from "@/lib/api/market";
import { useLiveMarketContext } from "@/lib/hooks/use-live-market-context";
import { formatDate } from "@/lib/utils/format";
import { TopStablecoinsByValue } from "./top-stablecoins-by-value";
import { IssuerMarketShareDonut } from "./issuer-market-share-donut";
import { NetworkDistributionBars } from "./network-distribution-bars";
import { YieldRatesByNetwork } from "./yield-rates-by-network";
import { StablecoinUniverseTable } from "./stablecoin-universe-table";
import type { IssuerMarketShareSlice } from "@/types/issuer-market-share";
import type { UniverseRow } from "@/types/stablecoin-universe";
import type { PublicAssetScreenerItem } from "@/types/market";

type HistoricalPoint = { date: string; totalValue: number };

const STABLECOIN_MARKET_SECTION = "stablecoins";

const NETWORK_ICON_MAP: Record<string, { icon: string; alt: string }> = {
    eth: { icon: "/assets/icons/ether.svg", alt: "Ethereum" },
    tron: { icon: "/assets/icons/usd.svg", alt: "Tron" },
    bnb: { icon: "/assets/icons/bnb.svg", alt: "BNB Chain" },
    sol: { icon: "/assets/icons/polygon.svg", alt: "Solana" },
    base: { icon: "/assets/icons/usd.svg", alt: "Base" },
    avax: { icon: "/assets/icons/avalan.svg", alt: "Avalanche" },
    polygon: { icon: "/assets/icons/polygon.svg", alt: "Polygon" },
    arb: { icon: "/assets/icons/ether.svg", alt: "Arbitrum" },
    celo: { icon: "/assets/icons/usd.svg", alt: "Celo" },
};

function buildStablecoinNetworks(networkIds: string[] | undefined, fallback: string) {
    const ids = (networkIds && networkIds.length > 0 ? networkIds : [fallback]).slice(0, 5);
    return ids.map((id) => {
        const entry = NETWORK_ICON_MAP[id] ?? NETWORK_ICON_MAP.eth;
        return { id, icon: entry.icon, alt: entry.alt };
    });
}

export function StablecoinsOverview() {
    const [period, setPeriod] = useState<"month" | "quarter" | "year">("month");
    const [historical, setHistorical] = useState<HistoricalPoint[]>([]);
    const [totalValueLabel, setTotalValueLabel] = useState("$0");
    const [updatedLabel, setUpdatedLabel] = useState(() => formatDate(new Date().toISOString()));
    const [stats, setStats] = useState({
        totalStablecoinValue: "$0",
        totalStablecoinCount: 0,
        transferVolumeLabel: "$0",
        transferVolumeSubtitle: "from backend aggregates",
        supplyGrowthLabel: "0",
        supplyGrowthSubtitle: "from backend aggregates",
        holdersLabel: "0",
        holdersSubtitle: "from backend aggregates",
    });
    const [screenerItems, setScreenerItems] = useState<PublicAssetScreenerItem[]>([]);
    const [error, setError] = useState<string | null>(null);
    const {
        liveMarket,
        historical: sharedHistorical,
        loading: marketContextLoading,
    } = useLiveMarketContext({
        path: "/public/market/stablecoins",
        includeHistorical: true,
        period,
    });

    useEffect(() => {
        setHistorical(sharedHistorical);
    }, [sharedHistorical]);

    const [isFetching, setIsFetching] = useState(false);

    useEffect(() => {
        let isMounted = true;
        const loadStablecoinSummary = async () => {
            if (isFetching || marketContextLoading || !liveMarket) return;
            
            setIsFetching(true);
            try {
                const screener = await fetchPublicAssetScreener({
                    page: 1,
                    limit: 100,
                    assetClass: "STABLECOIN",
                    includeStablecoins: true,
                });
                if (!isMounted) return;

                const totalMarketValue = Number(
                    liveMarket?.summary?.totalMarketValue ?? 0,
                );
                const lastUpdated = liveMarket?.summary?.lastUpdated ?? new Date().toISOString();
                const tokenActivity = liveMarket?.rwaIntel?.stablecoins?.tokenActivity;
                const lastOnChainActivity = tokenActivity?.lastTransferAt;
                const effectiveUpdated = lastOnChainActivity && new Date(lastOnChainActivity) > new Date(lastUpdated)
                    ? lastOnChainActivity
                    : lastUpdated;

                const activeStablecoinItems = screener.data || [];

                const stablecoinTotal = activeStablecoinItems.reduce((sum, item) => {
                    const min = Number(item.minimumAmount ?? 0);
                    const max = Number(item.maximumAmount ?? 0);
                    const value = Number.isFinite(min) && min > 0 ? min : max;
                    return sum + (Number.isFinite(value) ? value : 0);
                }, 0);

                const change24h = Number(liveMarket?.summary?.change24h ?? 0);
                const change7d = Number(liveMarket?.summary?.change7d ?? 0);
                const change30d = Number(liveMarket?.summary?.change30d ?? 0);

                const transferCount30d = tokenActivity?.transferCount30d;
                const uniqueWallets30d = tokenActivity?.uniqueWallets30d;

                const transferVolumeEstimate = Math.abs(stablecoinTotal * (change24h / 100));
                const supplyGrowthEstimate = stablecoinTotal * (change30d / 100);
                
                const holdersLabel = uniqueWallets30d 
                    ? uniqueWallets30d.toLocaleString()
                    : activeStablecoinItems.reduce((sum, item) => sum + Number(item.holders ?? 0), 0).toLocaleString();

                const formatCompactCurrency = (value: number) => {
                    if (value >= 1_000_000_000) return `$${(value / 1_000_000_000).toFixed(2)}B`;
                    if (value >= 1_000_000) return `$${(value / 1_000_000).toFixed(1)}M`;
                    return `$${value.toFixed(0)}`;
                };
                const formatDelta = (value: number, label: string) =>
                    `${value >= 0 ? "+" : ""}${value.toFixed(2)}% ${label}`;

                setUpdatedLabel(formatDate(effectiveUpdated));
                setTotalValueLabel(formatCompactCurrency(totalMarketValue));
                setStats({
                    totalStablecoinValue: formatCompactCurrency(stablecoinTotal),
                    totalStablecoinCount: screener.meta?.total ?? screener.data.length,
                    transferVolumeLabel: transferCount30d ? `${transferCount30d.toLocaleString()}` : formatCompactCurrency(transferVolumeEstimate),
                    transferVolumeSubtitle: transferCount30d ? "Transfers (30d)" : formatDelta(change24h, "vs 24h"),
                    supplyGrowthLabel: formatCompactCurrency(Math.abs(supplyGrowthEstimate)),
                    supplyGrowthSubtitle: formatDelta(change30d, "vs 30d"),
                    holdersLabel: holdersLabel,
                    holdersSubtitle: uniqueWallets30d ? "Unique wallets (30d)" : formatDelta(change7d, "vs 7d"),
                });
                setScreenerItems(activeStablecoinItems);
            } catch (err) {
                console.error("Failed to load stablecoin summary:", err);
                if (isMounted) setError("Failed to load stablecoin data.");
            } finally {
                if (isMounted) setIsFetching(false);
            }
        };

        loadStablecoinSummary();
        return () => {
            isMounted = false;
        };
    }, [liveMarket?.summary?.lastUpdated, marketContextLoading]);

    const universeRows = useMemo<UniverseRow[]>(() => {
        return screenerItems.map((item, idx) => {
            const min = Number(item.minimumAmount ?? 0);
            const max = Number(item.maximumAmount ?? 0);
            const value = Number.isFinite(min) && min > 0 ? min : max;
            const publicTicker =
                item.publicTicker ??
                item.title
                    .split(" ")
                    .map((part) => part.slice(0, 2).toUpperCase())
                    .join("")
                    .slice(0, 6);
            return {
                id: item.id,
                name: item.title ?? `Asset ${idx + 1}`,
                ticker: publicTicker || "USD",
                issuer: item.issuerLabel ?? item.currency ?? "USD",
                backing: item.backingLabel ?? "Fiat-Backed",
                peggedAsset: item.peggedAssetLabel ?? "USD",
                marketValue: value > 0 ? value / 1_000_000_000 : 0,
                change7d: Number(item.change7dPct ?? 0),
                holders: Number(item.holders ?? 0),
                apy: typeof item.yieldApyPct === "number" ? item.yieldApyPct : null,
                networks: buildStablecoinNetworks(item.stablecoinNetworks, "eth"),
            };
        });
    }, [screenerItems]);

    const topRows = useMemo(() => {
        const total = universeRows.reduce((sum, row) => sum + row.marketValue, 0);
        return [...universeRows]
            .sort((a, b) => b.marketValue - a.marketValue)
            .slice(0, 5)
            .map((row) => ({
                name: row.name,
                ticker: row.ticker,
                valueLabel: `$${row.marketValue.toFixed(2)}B`,
                sharePct: total > 0 ? Number(((row.marketValue / total) * 100).toFixed(1)) : 0,
            }));
    }, [universeRows]);

    const issuerSlices = useMemo<IssuerMarketShareSlice[]>(() => {
        const total = universeRows.reduce((sum, row) => sum + row.marketValue, 0);
        return [...universeRows]
            .sort((a, b) => b.marketValue - a.marketValue)
            .slice(0, 6)
            .map((row, i) => ({
                label: row.ticker || `S${i + 1}`,
                pct: total > 0 ? Number(((row.marketValue / total) * 100).toFixed(1)) : 0,
                color: ["#34D399", "#38BDF8", "#FB923C", "#A78BFA", "#FCD34D", "#627EEA"][i % 6]!,
            }));
    }, [universeRows]);

    const networkRows = useMemo(() => {
        return [...universeRows]
            .sort((a, b) => b.marketValue - a.marketValue)
            .slice(0, 7)
            .map((row, i) => ({
                name: row.ticker,
                valueB: Number(row.marketValue.toFixed(2)),
                color: ["#38BDF8D9", "#E84142D9", "#F3BA2FD9", "#8247E5D9", "#627EEAD9", "#FF6B6BD9", "#93C5FDD9"][i % 7]!,
            }));
    }, [universeRows]);

    const yieldRows = useMemo(() => {
        return [...universeRows]
            .sort((a, b) => b.marketValue - a.marketValue)
            .slice(0, 7)
            .map((row, i) => ({
                label: row.ticker,
                pct: Number((2 + (i + 1) * 0.8).toFixed(2)),
                color: ["#FB923C", "#34D399", "#FF6B6BD9", "#8247E5D9", "#38BDF8", "#38BDF8D9", "#FCD34DD9"][i % 7]!,
            }));
    }, [universeRows]);

    if (error) {
        return (
            <DashboardLayout>
                <div className="flex min-h-[calc(100vh-64px)] w-full flex-col px-4 pt-4 md:px-8 md:pt-12">
                    <div className="flex flex-1 flex-col gap-6 pb-12 md:pb-20">
                        <PageHeader
                            title="Stablecoins"
                            description="On-chain liquidity, issuance trends, and network-level distribution for major fiat-backed and synthetic dollar tokens."
                            action={<div />}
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

    const statGrid = (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
            <StatCard
                title="Total Stablecoin Value"
                value={stats.totalStablecoinValue}
                subtitle={`${stats.totalStablecoinCount} assets`}
                tooltip="Aggregate market cap of major fiat-pegged stablecoins."
                showInfoIcon
            />
            <StatCard
                title="30D Transfer Volume"
                value={stats.transferVolumeLabel}
                subtitle={stats.transferVolumeSubtitle}
                tooltip="Approximate on-chain transfer volume over the trailing 30 days."
                showInfoIcon
            />
            <StatCard
                title="30D Supply Growth"
                value={stats.supplyGrowthLabel}
                subtitle={stats.supplyGrowthSubtitle}
                tooltip="Net change in circulating units over the trailing 30 days."
                showInfoIcon
            />
            <StatCard
                title="Stablecoin Holders"
                value={stats.holdersLabel}
                subtitle={stats.holdersSubtitle}
                tooltip="Unique addresses with a non-zero balance across tracked networks."
                showInfoIcon
            />
        </div>
    );

    const skeletonCard = "h-[96px] rounded-[14px] border border-border-subtle bg-white/5 animate-pulse";
    const chartSkeleton = "min-h-[360px] rounded-[16px] border border-border-subtle bg-white/5 animate-pulse";

    return (
        <DashboardLayout>
            <div className="flex min-h-[calc(100vh-64px)] w-full flex-col px-4 pt-4 md:px-8 md:pt-12">
                <div className="flex flex-1 flex-col gap-6 pb-12 md:pb-20">
                    <PageHeader
                        title="Stablecoins"
                        description="On-chain liquidity, issuance trends, and network-level distribution for major fiat-backed and synthetic dollar tokens."
                        action={
                            <div className="">
                            </div>
                        }
                    />

                    <MethodologyBar updatedAt={updatedLabel} />

                    {(historical.length === 0 || screenerItems.length === 0) ? (
                        <div className="flex flex-col gap-6">
                            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
                                <div className={skeletonCard} />
                                <div className={skeletonCard} />
                                <div className={skeletonCard} />
                                <div className={skeletonCard} />
                            </div>
                            <div className={chartSkeleton} />
                            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                                <div className={chartSkeleton} />
                                <div className={chartSkeleton} />
                                <div className={chartSkeleton} />
                                <div className={chartSkeleton} />
                            </div>
                        </div>
                    ) : (
                        <>
                            {statGrid}

                            <MarketValueChart
                                totalValue={totalValueLabel}
                                points={historical}
                                period={period}
                                onPeriodChange={setPeriod}
                                chartTitle="Stablecoin Market Value Over Time"
                                chartSubtitle="Composition of represented backing and synthetic dollar exposure"
                                groupByLabel="Group By:"
                                toggleVariant="percentOfTotal"
                                downloadFileName="stablecoin-market-value.svg"
                            />

                            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                                <TopStablecoinsByValue rows={topRows} />
                                <IssuerMarketShareDonut rows={true} slices={issuerSlices} />
                                <NetworkDistributionBars rows={networkRows} />
                                <YieldRatesByNetwork rows={yieldRows} />
                            </div>

                            <StablecoinUniverseTable rows={universeRows} />
                        </>
                    )}
                </div>
            </div>
        </DashboardLayout>
    );
}
