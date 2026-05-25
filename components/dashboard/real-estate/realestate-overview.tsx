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
import { RealEstateCountryGraph } from "./realestate-country-graph";
import { buildRealEstateMapMarkers } from "./real-estate-map-markers";
import { RealEstateValues, type IssuerMarketShareSlice } from "./realestate-values";
import { TokenRealEstateTable, type TokenRealEstateRow } from "./token-realestate-table";
import { FundLeagueTable, type TreasuryLeagueRow } from "./fundleague-table";
import type { PublicAssetScreenerItem } from "@/types/market";

const REAL_ESTATE_SECTION = "real-estate";
const REAL_ESTATE_LEAGUE_TABS = ["Platforms", "Network", "Countries"] as const;

const REAL_ESTATE_LEAGUE_DATA: Record<(typeof REAL_ESTATE_LEAGUE_TABS)[number], TreasuryLeagueRow[]> = {
    Platforms: [],
    Network: [],
    Countries: [],
};

const REAL_ESTATE_NETWORK_ICON_MAP: Record<string, { icon: string; alt: string }> = {
    Ethereum: { icon: "/assets/icons/ether.svg", alt: "Ethereum" },
    "BNB Chain": { icon: "/assets/icons/usd.svg", alt: "BNB Chain" },
    Solana: { icon: "/assets/icons/usd.svg", alt: "Solana" },
    Stellar: { icon: "/assets/icons/ether.svg", alt: "Stellar" },
    "Liquid Network": { icon: "/assets/icons/ether.svg", alt: "Liquid Network" },
    Arbitrum: { icon: "/assets/icons/ether.svg", alt: "Arbitrum" },
    Base: { icon: "/assets/icons/usd.svg", alt: "Base" },
};

type HistoricalPoint = { date: string; totalValue: number };

function formatCompactNumber(value: number) {
    if (value >= 1_000_000_000) return `${(value / 1_000_000_000).toFixed(2)}B`;
    if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(2)}M`;
    if (value >= 1_000) return `${(value / 1_000).toFixed(2)}K`;
    return String(value);
}

function itemRepresentativeUsd(item: PublicAssetScreenerItem): number {
    const min = Number(item.minimumAmount ?? 0);
    const max = Number(item.maximumAmount ?? 0);
    const value = Number.isFinite(min) && min > 0 ? min : max;
    return Number.isFinite(value) ? value : 0;
}

function formatLegendUsd(value: number): string {
    if (value >= 1_000_000_000) return `$${(value / 1_000_000_000).toFixed(1)}B`;
    if (value >= 1_000_000) return `$${(value / 1_000_000).toFixed(1)}M`;
    if (value >= 1_000) return `$${(value / 1_000).toFixed(1)}K`;
    return `$${Math.round(value)}`;
}

const VALUE_DONUT_COLORS = ["#34D399", "#38BDF8", "#F59E0B", "#A78BFA", "#FACC15", "#64748B"] as const;

function RealEstateLoadingState() {
    return (
        <div className="flex flex-col gap-6" aria-label="Loading tokenized real estate data" aria-busy="true">
            <div className="h-[44px] rounded-xl border border-border-subtle bg-card-tertiary/70 animate-pulse" />
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-5">
                {Array.from({ length: 5 }, (_, index) => (
                    <div key={index} className="h-[118px] rounded-2xl border border-border-subtle bg-card-tertiary/70 animate-pulse" />
                ))}
            </div>
            <div className="h-[360px] rounded-2xl border border-border-subtle bg-card-tertiary/70 animate-pulse" />
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <div className="h-[420px] rounded-2xl border border-border-subtle bg-card-tertiary/70 animate-pulse" />
                <div className="h-[420px] rounded-2xl border border-border-subtle bg-card-tertiary/70 animate-pulse" />
            </div>
            <div className="h-[360px] rounded-2xl border border-border-subtle bg-card-tertiary/70 animate-pulse" />
        </div>
    );
}

function mapToValueSlices(map: Map<string, number>): IssuerMarketShareSlice[] {
    const total = Array.from(map.values()).reduce((s, n) => s + n, 0);
    if (total <= 0) return [];
    return Array.from(map.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 6)
        .map(([label, val], idx) => ({
            label,
            pct: (val / total) * 100,
            color: VALUE_DONUT_COLORS[idx % VALUE_DONUT_COLORS.length]!,
            legendSuffix: formatLegendUsd(val),
        }));
}

function resolveRealEstateNetworks(networkLabels?: string[]) {
    const labels = (networkLabels?.length ? networkLabels : ["Ethereum", "Solana"]).slice(0, 3);
    return labels.map((label) => {
        const icon = REAL_ESTATE_NETWORK_ICON_MAP[label] ?? REAL_ESTATE_NETWORK_ICON_MAP.Ethereum;
        return {
            id: label.toLowerCase().replace(/\s+/g, "-"),
            icon: icon.icon,
            alt: icon.alt,
        };
    });
}

function buildLeagueRows(
    rows: PublicAssetScreenerItem[],
    getLabel: (item: PublicAssetScreenerItem) => string | undefined,
): TreasuryLeagueRow[] {
    const counts = new Map<string, number>();
    for (const row of rows) {
        const label = getLabel(row)?.trim();
        if (!label) continue;
        counts.set(label, (counts.get(label) ?? 0) + 1);
    }

    return Array.from(counts.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10)
        .map(([label, count], idx) => ({
            id: idx + 1,
            label,
            count: String(count),
            value: Number(((count / Math.max(1, rows.length)) * 100).toFixed(2)),
            trend30D: `${(count / Math.max(1, rows.length) * 10).toFixed(1)}%`,
            trend30DDir: "up" as const,
            share: count,
            shareDir: "up" as const,
        }));
}

function buildLeagueRowsFromLabels(labels: string[]): TreasuryLeagueRow[] {
    const counts = new Map<string, number>();
    for (const label of labels) {
        const cleaned = label.trim();
        if (!cleaned) continue;
        counts.set(cleaned, (counts.get(cleaned) ?? 0) + 1);
    }

    return Array.from(counts.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10)
        .map(([label, count], idx) => ({
            id: idx + 1,
            label,
            count: String(count),
            value: Number(((count / Math.max(1, labels.length)) * 100).toFixed(2)),
            trend30D: `${(count / Math.max(1, labels.length) * 10).toFixed(1)}%`,
            trend30DDir: "up" as const,
            share: count,
            shareDir: "up" as const,
        }));
}

export function RealEstateOverview() {
    const [period, setPeriod] = useState<"month" | "quarter" | "year">("month");
    const [historical, setHistorical] = useState<HistoricalPoint[]>([]);
    const [updatedLabel, setUpdatedLabel] = useState(formatDate(new Date().toISOString()));
    const [totalValueLabel, setTotalValueLabel] = useState("$0");
    const [stats, setStats] = useState({
        totalAssets: 0,
        countries: 0,
        holders: 0,
        avgApy: 0,
    });
    const [tableRows, setTableRows] = useState<TokenRealEstateRow[]>([]);
    const [items, setItems] = useState<PublicAssetScreenerItem[]>([]);
    const [totalResults, setTotalResults] = useState(0);
    const [error, setError] = useState<string | null>(null);
    const [summaryLoading, setSummaryLoading] = useState(true);
    const [leagueData, setLeagueData] = useState<Record<(typeof REAL_ESTATE_LEAGUE_TABS)[number], TreasuryLeagueRow[]>>(
        REAL_ESTATE_LEAGUE_DATA,
    );
    const {
        liveMarket,
        historical: sharedHistorical,
        loading: marketContextLoading,
    } = useLiveMarketContext({
        path: "/public/market/real-estate",
        includeHistorical: true,
        period,
    });

    useEffect(() => {
        setHistorical(sharedHistorical);
    }, [sharedHistorical]);

    useEffect(() => {
        let isMounted = true;
        const loadSummary = async () => {
            try {
                if (marketContextLoading) return;
                setSummaryLoading(true);
                const screener = await fetchPublicAssetScreener({ assetClass: "REAL_ESTATE", page: 1, limit: 100 });
                if (!isMounted) return;

                const activeRows = screener.data.filter((item) => item.publicMarketSection === REAL_ESTATE_SECTION);
                const sourceRows = activeRows.length ? activeRows : screener.data;

                const totalValue = sourceRows.reduce((sum, item) => {
                    const min = Number(item.minimumAmount ?? 0);
                    const max = Number(item.maximumAmount ?? 0);
                    const value = Number.isFinite(min) && min > 0 ? min : max;
                    return sum + (Number.isFinite(value) ? value : 0);
                }, 0);
                const lastUpdated = liveMarket?.summary?.lastUpdated ?? new Date().toISOString();
                const uniqueCountries = new Set(sourceRows.map((item) => item.regionLabel ?? item.region).filter(Boolean)).size;
                const totalHolders = sourceRows.reduce((sum, item) => sum + Number(item.holders ?? 0), 0);
                const avgApy = sourceRows.length
                    ? sourceRows.reduce((sum, item) => sum + Number(item.yieldApyPct ?? 0), 0) / sourceRows.length
                    : 0;
                const mappedRows: TokenRealEstateRow[] = sourceRows.map((item: PublicAssetScreenerItem, idx) => {
                    const min = Number(item.minimumAmount ?? 0);
                    const max = Number(item.maximumAmount ?? 0);
                    const value = Number.isFinite(min) && min > 0 ? min : max;
                    return {
                        id: item.id,
                        sortIndex: idx + 1,
                        name: item.publicTicker ?? item.title ?? "Untitled Asset",
                        subLabel: item.summary ?? item.region ?? "Global",
                        manager: item.issuerLabel ?? item.drawerIssuerManager ?? item.currency ?? "USD",
                        propertyType: item.displayType ?? "Real Estate",
                        assetValueB: value > 0 ? value / 1_000_000_000 : 0,
                        yield7d: Number(item.change7dPct ?? 0),
                        change7d: Number(item.change7dPct ?? 0),
                        apy: Number(item.yieldApyPct ?? 0),
                        networks: resolveRealEstateNetworks(item.stablecoinNetworks),
                    };
                });
                setUpdatedLabel(formatDate(lastUpdated));
                setTotalValueLabel(`$${formatCompactNumber(totalValue)}`);
                setStats({
                    totalAssets: sourceRows.length,
                    countries: uniqueCountries,
                    holders: totalHolders,
                    avgApy,
                });
                setTableRows(mappedRows);
                setItems(sourceRows);
                setTotalResults(sourceRows.length);
                setLeagueData({
                    Platforms: buildLeagueRows(sourceRows, (item) => item.issuerLabel ?? item.summary ?? item.title),
                    Network: buildLeagueRowsFromLabels(sourceRows.flatMap((item) => item.stablecoinNetworks ?? [])),
                    Countries: buildLeagueRows(sourceRows, (item) => item.regionLabel ?? item.region),
                });
            } catch (error) {
                console.error("Failed to load real estate summary:", error);
                if (isMounted) setError("Failed to load real estate data.");
            } finally {
                if (isMounted && !marketContextLoading) {
                    setSummaryLoading(false);
                }
            }
        };
        loadSummary();
        return () => {
            isMounted = false;
        };
    }, [liveMarket, marketContextLoading]);
    const isInitialLoading = !error && (marketContextLoading || summaryLoading) && items.length === 0;

    const mapMarkers = useMemo(() => buildRealEstateMapMarkers(items), [items]);

    const realEstateValueByGroup = useMemo(() => {
        const byNetwork = new Map<string, number>();
        const byRegion = new Map<string, number>();
        const byCountry = new Map<string, number>();

        const add = (map: Map<string, number>, key: string, amount: number) => {
            const k = key.trim().replace(/_/g, " ") || "Unknown";
            map.set(k, (map.get(k) ?? 0) + amount);
        };

        for (const item of items) {
            const v = itemRepresentativeUsd(item);
            if (v <= 0) continue;

            const nets = item.stablecoinNetworks?.filter(Boolean);
            if (nets?.length) {
                const share = v / nets.length;
                for (const n of nets) add(byNetwork, String(n), share);
            } else {
                add(byNetwork, "Ethereum", v);
            }

            const regionKey = item.region?.replace(/_/g, " ").trim() || "Global";
            add(byRegion, regionKey, v);

            const countryKey =
                item.regionLabel?.replace(/_/g, " ").trim() || regionKey;
            add(byCountry, countryKey, v);
        }

        return {
            network: mapToValueSlices(byNetwork),
            region: mapToValueSlices(byRegion),
            country: mapToValueSlices(byCountry),
        };
    }, [items]);

    const statGrid = (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-5">
            <StatCard
                title="Total Value"
                value={totalValueLabel}
                subtitle={`${stats.totalAssets} assets`}
                tooltip="Aggregate market value across the real estate showcase set."
                showInfoIcon
            />
            <StatCard
                title="Total Assets"
                value={String(stats.totalAssets)}
                subtitle="listed programs"
                tooltip="Total number of currently listed real estate programs."
                showInfoIcon
            />
            <StatCard
                title="Holders"
                value={formatCompactNumber(stats.holders)}
                subtitle="investor accounts"
                tooltip="Total holders across the real estate showcase set."
                showInfoIcon
            />
            <StatCard
                title="7D APY"
                value={`${stats.avgApy.toFixed(2)}%`}
                subtitle="average"
                tooltip="Average seven-day APY across the current real estate universe."
                showInfoIcon
            />
            <StatCard
                title="Countries"
                value={String(stats.countries)}
                subtitle="regions represented"
                tooltip="Number of distinct regions represented in the current set."
                showInfoIcon
            />
        </div>
    );

    if (error) {
        return (
            <DashboardLayout>
                <div className="flex min-h-[calc(100vh-64px)] w-full flex-col px-4 pt-4 md:px-8 md:pt-12">
                    <div className="flex flex-1 flex-col gap-6 pb-12 md:pb-20">
                        <PageHeader
                            title="Tokenized Real Estate"
                            description="Explore tokenized real estate, including direct ownership interests, funds, REITs, and real estate-backed debt."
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

    return (
        <DashboardLayout>
            <div className="flex min-h-[calc(100vh-64px)] w-full flex-col px-4 pt-4 md:px-8 md:pt-12">
                <div className="flex flex-1 flex-col gap-6 pb-12  md:pb-20">
                    <PageHeader
                        title="Tokenized Real Estate"
                        description="Explore tokenized real estate, including direct ownership interests, funds, REITs, and real estate-backed debt."
                        action={
                            <></>
                        }
                    />

                    <MethodologyBar updatedAt={updatedLabel} />

                    {isInitialLoading ? (
                        <RealEstateLoadingState />
                    ) : (
                        <>
                            {statGrid}

                            <MarketValueChart
                                totalValue={totalValueLabel}
                                points={historical}
                                period={period}
                                onPeriodChange={setPeriod}

                            />

                            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:items-stretch">
                                <RealEstateCountryGraph markers={mapMarkers} />
                                <RealEstateValues
                                    rows
                                    title="Tokenized Real Estate Value"
                                    subtitle=""
                                    groupByLabel="Group By:"
                                    groupByOptions={[
                                        { value: "network", label: "Network" },
                                        { value: "region", label: "Region" },
                                        { value: "country", label: "Countries" },
                                    ]}
                                    dataByGroup={realEstateValueByGroup}
                                    legendSwatch="square"
                                />
                            </div>
                            <FundLeagueTable title="Real Estate League Table"
                                    subtitle="Largest segments by aggregate value"
                                    tabs={REAL_ESTATE_LEAGUE_TABS}
                                    tabData={leagueData}/>

                            <TokenRealEstateTable
                                rows={tableRows}
                                totalResults={totalResults || tableRows.length}
                            />
                        </>
                    )}
                </div>
            </div>
        </DashboardLayout>
    );
}
