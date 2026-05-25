"use client";

import { useEffect, useMemo, useState } from "react";
import { Loader2 } from "lucide-react";
import { MethodologyBar } from "@/components/dashboard/methodology-bar";
import Link from "next/link";
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatCard } from "@/components/dashboard/stat-card";
import { MarketValueChart } from "@/components/public/market-value-chart";
import { Button } from "@/components/ui/button";
import { Select as UiSelect } from "@/components/ui/select";
import { SearchInput } from "@/components/dashboard/search-input";
import { fetchPublicAssetScreener } from "@/lib/api/market";
import { useLiveMarketContext } from "@/lib/hooks/use-live-market-context";
import type { MarketValueSeriesDefinition } from "@/types/overview";
import { IssuerMarketShareDonut } from "@/components/dashboard/stablecoins/issuer-market-share-donut";
import type { IssuerMarketShareSlice } from "@/types/issuer-market-share";
import { UsTreasuriesLeagueTable, type TreasuryLeagueRow } from "@/components/dashboard/treasury/us-treasuries-league-table";
import { TokenizedCommoditiesUniverseTable } from "./tokenized-commodities-universe-table";
import type { TokenizedCommodityRow } from "./tokenized-commodities-universe-table";
import type { PublicAssetScreenerItem } from "@/types/market";

type HistoricalPoint = { date: string; totalValue: number };

const COMMODITY_LEAGUE_TABS = ["Platforms", "Underlying Stocks", "Networks"] as const;
const COMMODITIES_SECTION = "commodities";

const ALL_OPTION = [{ value: "all", label: "All" }];
const COMMODITIES_NETWORK_ICON_MAP: Record<string, { icon: string; alt: string }> = {
    Ethereum: { icon: "/assets/icons/ether.svg", alt: "Ethereum" },
    Polygon: { icon: "/assets/icons/ether.svg", alt: "Polygon" },
    Solana: { icon: "/assets/icons/usd.svg", alt: "Solana" },
    BNB: { icon: "/assets/icons/usd.svg", alt: "BNB Chain" },
    Arbitrum: { icon: "/assets/icons/ether.svg", alt: "Arbitrum" },
    Base: { icon: "/assets/icons/usd.svg", alt: "Base" },
    "BNB Chain": { icon: "/assets/icons/usd.svg", alt: "BNB Chain" },
    "XRP Ledger": { icon: "/assets/icons/usd.svg", alt: "XRP Ledger" },
};

function formatCompactNumber(value: number) {
    if (value >= 1_000_000_000) return `${(value / 1_000_000_000).toFixed(2)}B`;
    if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(2)}M`;
    if (value >= 1_000) return `${(value / 1_000).toFixed(2)}K`;
    return String(value);
}

function resolveCommodityNetworks(networkLabels?: string[]) {
    const labels = (networkLabels?.length ? networkLabels : ["Ethereum", "Polygon"]).slice(0, 5);
    return labels.map((label) => {
        const icon = COMMODITIES_NETWORK_ICON_MAP[label] ?? COMMODITIES_NETWORK_ICON_MAP.Ethereum;
        return {
            id: label.toLowerCase().replace(/\s+/g, "-"),
            icon: icon.icon,
            alt: icon.alt,
        };
    });
}

function formatLegendValue(value: number) {
    if (value >= 1_000_000_000) return `$${(value / 1_000_000_000).toFixed(1)}B`;
    if (value >= 1_000_000) return `$${(value / 1_000_000).toFixed(1)}M`;
    if (value >= 1_000) return `$${(value / 1_000).toFixed(1)}K`;
    return `$${value.toFixed(1)}`;
}

function buildGroupSlices(
    entries: Array<[string, { count: number; value: number; trend: number }]>,
    colors: string[],
) {
    const totalValue = entries.reduce((sum, [, item]) => sum + item.value, 0) || 1;

    return entries
        .sort((a, b) => b[1].value - a[1].value)
        .slice(0, 6)
        .map(([label, item], idx) => ({
            label: label.replace(/_/g, " "),
            pct: Number(((item.value / totalValue) * 100).toFixed(1)),
            color: colors[idx % colors.length]!,
            legendSuffix: formatLegendValue(item.value),
        }));
}

export function CommoditiesOverview() {
    const [period, setPeriod] = useState<"month" | "quarter" | "year">("month");
    const [historical, setHistorical] = useState<HistoricalPoint[]>([]);
    const [groupBy, setGroupBy] = useState("assets");
    const [marketGroup, setMarketGroup] = useState("network");
    const [chartSearch, setChartSearch] = useState("");
    const [sectorFilter, setSectorFilter] = useState("all");
    const [networkFilter, setNetworkFilter] = useState("all");
    const [issuerFilter, setIssuerFilter] = useState("all");
    const [chartSort, setChartSort] = useState("mkt-high");
    const [updatedLabel, setUpdatedLabel] = useState("");
    const [totalValueLabel, setTotalValueLabel] = useState("$0");
    const [stats, setStats] = useState({
        totalValue: "$0",
        totalAssets: 0,
        regions: 0,
        liveCount: 0,
        holders: 0,
        monthlyTransferVolume: "$0",
        monthlyActiveAddresses: 0,
    });
    const [tableRows, setTableRows] = useState<TokenizedCommodityRow[]>([]);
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
        path: "/public/market/commodities",
        includeHistorical: true,
        period,
    });

    const sectorOptions = useMemo(() => {
        const values = new Set<string>();
        for (const item of items) {
            const sector = item.displayType ?? item.assetClass;
            if (sector) values.add(sector);
        }
        return [...ALL_OPTION, ...Array.from(values).sort().map((value) => ({ value: value.toLowerCase(), label: value }))];
    }, [items]);

    const networkOptions = useMemo(() => {
        const values = new Set<string>();
        for (const item of items) {
            for (const network of item.stablecoinNetworks ?? []) {
                if (network) values.add(network);
            }
        }
        return [...ALL_OPTION, ...Array.from(values).sort().map((value) => ({ value: value.toLowerCase(), label: value }))];
    }, [items]);

    const issuerOptions = useMemo(() => {
        const values = new Set<string>();
        for (const item of items) {
            const issuer = item.issuerLabel ?? item.summary ?? item.title;
            if (issuer) values.add(issuer);
        }
        return [...ALL_OPTION, ...Array.from(values).sort().map((value) => ({ value: value.toLowerCase(), label: value }))];
    }, [items]);

    useEffect(() => {
        setHistorical(sharedHistorical);
        setHistoricalLoaded(!marketContextLoading);
    }, [marketContextLoading, sharedHistorical]);

    useEffect(() => {
        let isMounted = true;
        const loadCommoditySummary = async () => {
            if (isMounted) setSummaryLoaded(false);
            if (isMounted) setError(null);
            try {
                if (marketContextLoading) return;
                const screener = await fetchPublicAssetScreener({ assetClass: "COMMODITIES", page: 1, limit: 100 });
                if (!isMounted) return;

                const activeRows = screener.data.filter((item) => item.publicMarketSection === COMMODITIES_SECTION);
                const sourceRows = activeRows.length ? activeRows : screener.data;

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
                const monthlyActiveAddresses = sourceRows.reduce(
                    (sum, item) => sum + Number(item.monthlyActiveAddresses ?? 0),
                    0,
                );
                const liveCount = sourceRows.filter((item) => item.status === "LIVE").length;
                const mappedRows: TokenizedCommodityRow[] = sourceRows.map((item: PublicAssetScreenerItem, idx) => {
                    const min = Number(item.minimumAmount ?? 0);
                    const max = Number(item.maximumAmount ?? 0);
                    const value = Number.isFinite(min) && min > 0 ? min : max;
                    return {
                        id: item.id,
                        sortIndex: idx + 1,
                        assetName: item.title ?? "Commodity Program",
                        assetSub: item.summary ?? item.regionLabel ?? item.region ?? "Global",
                        issuer: item.issuerLabel ?? item.currency ?? "USD",
                        networks: resolveCommodityNetworks(item.stablecoinNetworks),
                        totalValueB: value > 0 ? value / 1_000_000_000 : 0,
                        sectors: [item.displayType ?? "Commodities"],
                        holders: Number(item.holders ?? 0),
                        change24h: Number(item.change24hPct ?? item.change7dPct ?? 0),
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
                setTotalValueLabel(`$${formatCompactNumber(totalValue)}`);
                setStats({
                    totalValue: `$${formatCompactNumber(totalValue)}`,
                    totalAssets: screener.meta?.total ?? sourceRows.length,
                    regions: uniqueRegions,
                    liveCount,
                    holders: totalHolders,
                    monthlyTransferVolume: `$${formatCompactNumber(monthlyTransferVolume)}`,
                    monthlyActiveAddresses,
                });
                setItems(sourceRows);
                setTotalResults(screener.meta?.total ?? sourceRows.length);
                setTableRows(mappedRows);
            } catch (error) {
                console.error("Failed to load commodities summary:", error);
                if (isMounted) setError("Failed to load commodities data.");
            } finally {
                if (isMounted) setSummaryLoaded(true);
            }
        };

        loadCommoditySummary();
        return () => {
            isMounted = false;
        };
    }, [liveMarket, marketContextLoading]);

    const filteredItems = useMemo(() => {
        const query = chartSearch.trim().toLowerCase();
        return items.filter((item) => {
            const haystack = [
                item.title,
                item.summary,
                item.assetClass,
                item.region,
                item.currency,
                item.status,
                item.displayType,
                item.issuerLabel,
            ]
                .filter(Boolean)
                .join(" ")
                .toLowerCase();
            const matchesSearch = !query || haystack.includes(query);
            const matchesSector =
                sectorFilter === "all" ||
                (item.displayType ?? item.assetClass ?? "").toLowerCase().includes(sectorFilter);
            const matchesNetwork =
                networkFilter === "all" ||
                (item.stablecoinNetworks ?? []).some((network) => network.toLowerCase().includes(networkFilter));
            const matchesIssuer =
                issuerFilter === "all" ||
                (item.issuerLabel ?? item.summary ?? item.title ?? "").toLowerCase().includes(issuerFilter);
            return matchesSearch && matchesSector && matchesNetwork && matchesIssuer;
        });
    }, [chartSearch, issuerFilter, items, networkFilter, sectorFilter]);

    const dynamicSeries = useMemo<MarketValueSeriesDefinition[]>(() => {
        const rows = filteredItems
            .map((item, idx) => {
                const min = Number(item.minimumAmount ?? 0);
                const max = Number(item.maximumAmount ?? 0);
                const value = Number.isFinite(min) && min > 0 ? min : max;
                return { item, value: Number.isFinite(value) ? value : 0, idx };
            })
            .filter((x) => x.value > 0);
        const total = rows.reduce((sum, row) => sum + row.value, 0) || 1;
        return rows.slice(0, 12).map(({ item, value, idx }) => ({
            key: item.id,
            label: item.title ?? `Asset ${idx + 1}`,
            share: value / total,
            phase: idx * 0.4,
            color: ["#F59E0B", "#EAB308", "#60A5FA", "#A78BFA", "#94A3B8", "#34D399"][idx % 6]!,
            defaultSelected: idx < 6,
        }));
    }, [filteredItems]);

    const sortedDynamicSeries = useMemo(() => {
        const direction = chartSort === "mkt-low" ? 1 : -1;
        return [...dynamicSeries].sort((a, b) => (a.share - b.share) * direction);
    }, [chartSort, dynamicSeries]);

    const leagueData = useMemo<Record<(typeof COMMODITY_LEAGUE_TABS)[number], TreasuryLeagueRow[]>>(() => {
        const buildRows = (entries: Array<[string, { count: number; value: number; trend: number }]>) =>
            entries
                .sort((a, b) => b[1].value - a[1].value)
                .slice(0, 10)
                .map(([label, data], idx): TreasuryLeagueRow => ({
                    id: idx + 1,
                    label: label.replace(/_/g, " "),
                    count: String(data.count),
                    value: Number(data.value.toFixed(2)),
                    trend30D: `${Math.abs(data.trend).toFixed(1)}%`,
                    trend30DDir: data.trend >= 0 ? "up" : "down",
                    share: Math.max(1, Math.round(data.value * 1.1)),
                    shareDir: data.trend >= 0 ? "up" : "down",
                }));

        const byPlatform = new Map<string, { count: number; value: number; trend: number }>();
        const byUnderlying = new Map<string, { count: number; value: number; trend: number }>();
        const byNetwork = new Map<string, { count: number; value: number; trend: number }>();

        const bump = (map: Map<string, { count: number; value: number; trend: number }>, key: string, value: number, trend: number) => {
            const next = map.get(key) ?? { count: 0, value: 0, trend: 0 };
            next.count += 1;
            next.value += value;
            next.trend += trend;
            map.set(key, next);
        };

        for (const item of filteredItems) {
            const min = Number(item.minimumAmount ?? 0);
            const max = Number(item.maximumAmount ?? 0);
            const value = Number.isFinite(min) && min > 0 ? min : max;
            const valueB = value / 1_000_000_000;
            const trend = Number(item.change7dPct ?? item.change24hPct ?? 0);
            const platform = item.issuerLabel ?? item.title ?? "Unknown";
            const underlying = item.displayType ?? item.backingLabel ?? item.assetClass ?? "Commodities";
            const networks = (item.stablecoinNetworks?.length ? item.stablecoinNetworks : ["Ethereum"]).slice(0, 5);

            bump(byPlatform, platform, valueB, trend);
            bump(byUnderlying, underlying, valueB, trend);
            const splitValue = valueB / Math.max(1, networks.length);
            for (const network of networks) {
                bump(byNetwork, network, splitValue, trend / Math.max(1, networks.length));
            }
        }

        return {
            Platforms: buildRows(Array.from(byPlatform.entries())),
            "Underlying Stocks": buildRows(Array.from(byUnderlying.entries())),
            Networks: buildRows(Array.from(byNetwork.entries())),
        };
    }, [filteredItems]);

    const marketByGroup = useMemo<Record<string, IssuerMarketShareSlice[]>>(() => {
        const colors = ["#F0B90B", "#8247E5", "#28A0F0", "#23292F", "#627EEA", "#F59E0B"];

        const build = (entries: Array<[string, { count: number; value: number; trend: number }]>) =>
            buildGroupSlices(entries, colors);

        const byNetwork = new Map<string, { count: number; value: number; trend: number }>();
        const byIssuer = new Map<string, { count: number; value: number; trend: number }>();
        const bySector = new Map<string, { count: number; value: number; trend: number }>();

        const bump = (map: Map<string, { count: number; value: number; trend: number }>, key: string, value: number, trend: number) => {
            const next = map.get(key) ?? { count: 0, value: 0, trend: 0 };
            next.count += 1;
            next.value += value;
            next.trend += trend;
            map.set(key, next);
        };

        for (const item of filteredItems) {
            const min = Number(item.minimumAmount ?? 0);
            const max = Number(item.maximumAmount ?? 0);
            const value = Number.isFinite(min) && min > 0 ? min : max;
            const valueB = value / 1_000_000_000;
            const trend = Number(item.change7dPct ?? item.change24hPct ?? 0);
            const issuer = item.issuerLabel ?? item.title ?? "Unknown";
            const sector = item.displayType ?? item.backingLabel ?? item.assetClass ?? "Commodities";
            const networks = (item.stablecoinNetworks?.length ? item.stablecoinNetworks : ["Ethereum"]).slice(0, 5);

            const splitValue = valueB / Math.max(1, networks.length);
            for (const network of networks) {
                bump(byNetwork, network, splitValue, trend / Math.max(1, networks.length));
            }
            bump(byIssuer, issuer, valueB, trend);
            bump(bySector, sector, valueB, trend);
        }

        return {
            network: build(Array.from(byNetwork.entries())),
            issuer: build(Array.from(byIssuer.entries())),
            sector: build(Array.from(bySector.entries())),
        };
    }, [filteredItems]);

    const filteredTableRows = useMemo(() => {
        if (!chartSearch.trim()) return tableRows;
        const query = chartSearch.trim().toLowerCase();
        const filtered = tableRows.filter((row) => {
            const haystack = [row.assetName, row.assetSub, row.issuer, row.sectors.join(" ")].join(" ").toLowerCase();
            return haystack.includes(query);
        });
        const direction = chartSort === "mkt-low" ? 1 : -1;
        return filtered.sort((a, b) => (a.totalValueB - b.totalValueB) * direction);
    }, [chartSearch, chartSort, tableRows]);

    if (loading) {
        return (
            <DashboardLayout>
                <div className="flex min-h-[calc(100vh-64px)] w-full flex-col px-4 pt-4 md:px-8 md:pt-12">
                    <div className="flex flex-1 flex-col gap-6 pb-12 md:pb-20">
                        <PageHeader
                            title="Tokenized Commodities"
                            description="Explore tokenized physical commodities, commodity-linked securities, and funds providing exposure to raw materials and natural resources."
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
                            <span>Loading commodities data...</span>
                        </div>
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
                            {Array.from({ length: 4 }).map((_, idx) => (
                                <div key={idx} className="h-24 animate-pulse rounded-2xl border border-border-subtle bg-card-tertiary" />
                            ))}
                        </div>
                        <div className="rounded-[16px] border border-border-subtle bg-card/40 p-4">
                            <div className="h-12 animate-pulse rounded-xl bg-card-tertiary" />
                        </div>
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
                            title="Tokenized Commodities"
                            description="Explore tokenized physical commodities, commodity-linked securities, and funds providing exposure to raw materials and natural resources."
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
                        title="Tokenized Commodities"
                        description="Explore tokenized physical commodities, commodity-linked securities, and funds providing exposure to raw materials and natural resources."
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
                            title="Market Value"
                            value={stats.totalValue}
                            subtitle={`${stats.totalAssets} assets`}
                            tooltip="Aggregate represented market value of tokenized commodity and commodity-linked programs in this category."
                            showInfoIcon
                        />
                        <StatCard
                            title="Monthly Transfer Volume"
                            value={stats.monthlyTransferVolume}
                            subtitle="30d volume"
                            tooltip="Approximate on-chain transfer volume over the trailing 30 days."
                            showInfoIcon
                        />
                        <StatCard
                            title="Monthly Active Addresses"
                            value={formatCompactNumber(stats.monthlyActiveAddresses)}
                            subtitle="active addresses"
                            tooltip="Distinct addresses with at least one transfer in the trailing 30 days."
                            showInfoIcon
                        />
                        <StatCard
                            title="Holders"
                            value={formatCompactNumber(stats.holders)}
                            subtitle="tracked listings"
                            tooltip="Unique addresses with a non-zero balance of tracked tokenized commodity tokens."
                            showInfoIcon
                        />
                    </div>

                    <div className="flex flex-col gap-3">
                        <div
                            className="flex flex-col gap-3 rounded-[16px] border border-border-subtle bg-card/40 p-4 md:flex-row md:flex-wrap md:items-end"
                            data-chart-filters={`${chartSearch}-${sectorFilter}-${networkFilter}-${issuerFilter}-${chartSort}`}
                        >
                            <SearchInput
                                className="min-w-[200px] flex-1"
                                placeholder="Search instruments, issuers, or tickers…"
                                value={chartSearch}
                                onChange={setChartSearch}
                            />
                            <UiSelect
                                options={sectorOptions}
                                value={sectorFilter}
                                onChange={setSectorFilter}
                                containerClassName="w-full min-w-[140px] md:w-[160px]"
                                className="h-10 rounded-lg border-border-subtle bg-card px-3 text-sm shadow-none"
                            />
                            <UiSelect
                                options={networkOptions}
                                value={networkFilter}
                                onChange={setNetworkFilter}
                                containerClassName="w-full min-w-[120px] md:w-[140px]"
                                className="h-10 rounded-lg border-border-subtle bg-card px-3 text-sm shadow-none"
                            />
                            <UiSelect
                                options={issuerOptions}
                                value={issuerFilter}
                                onChange={setIssuerFilter}
                                containerClassName="w-full min-w-[120px] md:w-[140px]"
                                className="h-10 rounded-lg border-border-subtle bg-card px-3 text-sm shadow-none"
                            />
                            <UiSelect
                                options={[
                                    { value: "mkt-high", label: "Mkt value high → low" },
                                    { value: "mkt-low", label: "Mkt value low → high" },
                                    { value: "holders", label: "Holders" },
                                ]}
                                value={chartSort}
                                onChange={setChartSort}
                                containerClassName="w-full min-w-[200px] md:w-[220px]"
                                className="h-10 rounded-lg border-border-subtle bg-card px-3 text-sm shadow-none"
                            />
                        </div>

                        <MarketValueChart
                            totalValue={totalValueLabel}
                            points={historical}
                            period={period}
                            onPeriodChange={setPeriod}
                            chartTitle="Tokenized Commodity Metrics"
                            chartSubtitle="Represented value by program over time"
                            groupByLabel="Period:"
                            toggleVariant="percentOfTotal"
                            seriesDefinitions={sortedDynamicSeries}
                            auxiliarySelect={{
                                label: "Group By:",
                                options: [
                                    { value: "assets", label: "Assets" },
                                    { value: "issuer", label: "Issuer" },
                                    { value: "network", label: "Network" },
                                ],
                                value: groupBy,
                                onChange: setGroupBy,
                            }}
                            downloadFileName="tokenized-commodity-metrics.svg"
                        />
                    </div>

                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                        <UsTreasuriesLeagueTable
                            title="Tokenized Commodity League Table"
                            subtitle="Rankings by represented value across platforms, underlying commodities, and networks"
                            tabs={COMMODITY_LEAGUE_TABS}
                            tabData={leagueData}
                        />
                        <IssuerMarketShareDonut
                            rows={false}
                            legendSwatch="square"
                            title="Tokenized Commodity Market Values"
                            subtitle="Share of category value by grouping"
                            groupByLabel="Group By:"
                            groupByOptions={[
                                { value: "network", label: "Network" },
                                { value: "issuer", label: "Issuer" },
                                { value: "sector", label: "Sector" },
                            ]}
                            groupBy={marketGroup}
                            onGroupByChange={setMarketGroup}
                            dataByGroup={marketByGroup}
                            tooltipContent={
                                <div className="max-w-[220px] rounded-lg border border-border-subtle bg-card-tertiary px-2 py-2 text-sm leading-5 text-white">
                                    Live breakdown grouped from backend asset screener data.
                                </div>
                            }
                        />
                    </div>

                    <TokenizedCommoditiesUniverseTable
                        rows={filteredTableRows}
                        totalResults={filteredTableRows.length || totalResults || tableRows.length}
                    />
                </div>
            </div>
        </DashboardLayout>
    );
}
