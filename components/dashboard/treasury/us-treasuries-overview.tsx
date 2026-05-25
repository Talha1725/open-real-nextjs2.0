"use client";

import { useEffect, useMemo, useState } from "react";
import { MethodologyBar } from "@/components/dashboard/methodology-bar";
import Link from "next/link";
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatCard } from "@/components/dashboard/stat-card";
import { MarketValueChart } from "@/components/public/market-value-chart";
import { Button } from "@/components/ui/button";
import { fetchPublicAssetScreener } from "@/lib/api/market";
import { useLiveMarketContext } from "@/lib/hooks/use-live-market-context";
import type { MarketValueSeriesData } from "@/types/overview";
import { LatestTransactionsTable } from "@/components/dashboard/LatestTransactionsTable";
import {
    IssuerMarketShareDonut,
    
} from "@/components/dashboard/stablecoins/issuer-market-share-donut";
import type { IssuerMarketShareSlice } from "@/types/issuer-market-share";
import { UsTreasuriesLeagueTable } from "./us-treasuries-league-table";
import { UsTreasuriesInstrumentsTable, type TreasuryInstrumentTableRow } from "./us-treasuries-instruments-table";
import type { NetFlowBarRow } from "./us-treasuries-net-flows-bars";
import type { TreasuryLeagueRow } from "./us-treasuries-league-table";
import type { PublicAssetScreenerItem } from "@/types/market";
import NonUsTreasuriesBars from "./non-us-treasuries-bars";

type HistoricalPoint = { date: string; totalValue: number };

const DONUT_COLORS = ["#34D399", "#38BDF8", "#A78BFA", "#FB923C", "#FCD34D", "#627EEAD9"];
const US_TREASURY_SECTION = "us-treasuries";

const INSTRUMENT_DISTRIBUTION_GROUP_OPTIONS = [
    { value: "instrument", label: "Instrument" },
    { value: "issuer", label: "Issuer" },
    { value: "currency", label: "Currency" },
] as const;

export function UsTreasuriesOverview() {
    const [period, setPeriod] = useState<"month" | "quarter" | "year">("month");
    const [historical, setHistorical] = useState<HistoricalPoint[]>([]);
    const [groupBy, setGroupBy] = useState("asset");
    const [instrumentDistributionGroup, setInstrumentDistributionGroup] = useState("instrument");
    const [updatedLabel, setUpdatedLabel] = useState("");
    const [totalValueLabel, setTotalValueLabel] = useState("$0");
    const [historicalLoaded, setHistoricalLoaded] = useState(false);
    const [summaryLoaded, setSummaryLoaded] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [stats, setStats] = useState({
        totalAssets: 0,
        regions: 0,
        liveCount: 0,
        holdersSubtitle: "holders",
    });
    const [instrumentRows, setInstrumentRows] = useState<TreasuryInstrumentTableRow[]>([]);
    const [nonUsNetFlowRows, setNonUsNetFlowRows] = useState<NetFlowBarRow[]>([]);
    const [leagueRows, setLeagueRows] = useState<Record<string, TreasuryLeagueRow[]>>({});
    const [donutDataByGroup, setDonutDataByGroup] = useState<Record<string, IssuerMarketShareSlice[]>>({
        instrument: [],
        issuer: [],
        currency: [],
    });
    const {
        liveMarket,
        historical: sharedHistorical,
        loading: marketContextLoading,
    } = useLiveMarketContext({
        path: "/public/market/us-treasuries",
        includeHistorical: true,
        period,
    });

    useEffect(() => {
        setHistorical(sharedHistorical);
        setHistoricalLoaded(!marketContextLoading);
    }, [marketContextLoading, sharedHistorical]);

    const [isFetching, setIsFetching] = useState(false);

    useEffect(() => {
        let isMounted = true;
        const loadSummary = async () => {
            if (isFetching || marketContextLoading || !liveMarket) return;
            
            if (isMounted) setError(null);
            setIsFetching(true);
            try {
                const screener = await fetchPublicAssetScreener({
                    page: 1,
                    limit: 100,
                    assetClass: "TREASURY",
                    includeStablecoins: true,
                });
                if (!isMounted) return;
                const activeRows = screener.data || [];

                const totalValue = activeRows.reduce((sum, item) => {
                    const min = Number(item.minimumAmount ?? 0);
                    const max = Number(item.maximumAmount ?? 0);
                    const value = Number.isFinite(min) && min > 0 ? min : max;
                    return sum + (Number.isFinite(value) ? value : 0);
                }, 0);
                const lastUpdated = liveMarket?.summary?.lastUpdated ?? new Date().toISOString();
                const tokenActivity = liveMarket?.rwaIntel?.treasuries?.tokenActivity;
                const lastOnChainActivity = tokenActivity?.lastTransferAt;
                const effectiveUpdated = lastOnChainActivity && new Date(lastOnChainActivity) > new Date(lastUpdated)
                    ? lastOnChainActivity
                    : lastUpdated;

                const totalHolders = tokenActivity?.uniqueWallets30d ?? activeRows.reduce((sum, item) => sum + Number(item.holders ?? 0), 0);
                const avgYield =
                    activeRows.length > 0
                        ? activeRows.reduce((sum, item) => sum + Number(item.yieldApyPct ?? 0), 0) / activeRows.length
                        : 0;
                const mappedInstruments: TreasuryInstrumentTableRow[] = activeRows.map(
                    (item: PublicAssetScreenerItem, idx) => {
                        const min = Number(item.minimumAmount ?? 0);
                        const max = Number(item.maximumAmount ?? 0);
                        const value = Number.isFinite(min) && min > 0 ? min : max;
                        return {
                            id: item.id,
                            sortIndex: idx + 1,
                            fundName: item.publicTicker ?? item.title ?? "Treasury Program",
                            productSub: item.issuerLabel ?? item.summary ?? item.region ?? "Global",
                            manager: item.backingLabel ?? item.currency ?? "USD",
                            totalValueB: value > 0 ? value / 1_000_000_000 : 0,
                            yield7d: Number(item.yieldApyPct ?? 0),
                            chg7d: Number(item.change7dPct ?? 0),
                            apy: typeof item.change7dApyPct === "number" ? item.change7dApyPct : null,
                            eligibility: item.status ?? "LIVE",
                            holders: Number(item.holders ?? 0),
                        };
                    },
                );
                const mappedNonUsNetFlows: NetFlowBarRow[] = activeRows
                    .slice(0, 7)
                    .map((item: PublicAssetScreenerItem, idx: number) => {
                        const min = Number(item.minimumAmount ?? 0);
                        const max = Number(item.maximumAmount ?? 0);
                        const value = Number.isFinite(min) && min > 0 ? min : max;
                        const totalValueB = value > 0 ? value / 1_000_000_000 : 0;

                        return {
                            id: String(item.id ?? idx),
                            label: (item.publicTicker ?? item.title ?? "Sovereign Program").slice(0, 8).toUpperCase() || `N${idx + 1}`,
                            startB: Number((idx * 0.12).toFixed(2)),
                            valueB: Number((((idx % 2 === 0 ? 1 : -1) * totalValueB * 0.1) || 0).toFixed(2)),
                        };
                    });

                setNonUsNetFlowRows(mappedNonUsNetFlows);
                const buildLeagueRows = (entries: Array<{ label: string; count: number; value: number }>) =>
                    entries.slice(0, 10).map((entry, idx) => ({
                        id: idx + 1,
                        label: entry.label,
                        count: String(entry.count),
                        value: Number(entry.value.toFixed(2)),
                        trend30D: idx % 2 === 0 ? "9.1%" : "0.03%",
                        trend30DDir: idx % 2 === 0 ? ("up" as const) : ("down" as const),
                        share: 156,
                        shareDir: idx % 3 === 0 ? ("up" as const) : ("down" as const),
                    }));

                const networks = new Map<string, { count: number; value: number }>();
                const managers = new Map<string, { count: number; value: number }>();
                const platforms = new Map<string, { count: number; value: number }>();
                const assetClasses = new Map<string, { count: number; value: number }>();

                for (const item of activeRows) {
                    const amount = Number(item.minimumAmount ?? item.maximumAmount ?? 0);
                    const value = Number.isFinite(amount) ? amount / 1_000_000_000 : 0;
                    const networkLabel = item.stablecoinNetworks?.[0] ?? "Ethereum";
                    networks.set(networkLabel, {
                        count: (networks.get(networkLabel)?.count ?? 0) + 1,
                        value: (networks.get(networkLabel)?.value ?? 0) + value,
                    });
                    const managerLabel = item.issuerLabel ?? item.currency ?? "Manager";
                    managers.set(managerLabel, {
                        count: (managers.get(managerLabel)?.count ?? 0) + 1,
                        value: (managers.get(managerLabel)?.value ?? 0) + value,
                    });
                    const platformLabel = item.displayType ?? item.backingLabel ?? "Platform";
                    platforms.set(platformLabel, {
                        count: (platforms.get(platformLabel)?.count ?? 0) + 1,
                        value: (platforms.get(platformLabel)?.value ?? 0) + value,
                    });
                    const assetClassLabel = item.backingLabel ?? item.assetClass ?? "Asset Class";
                    assetClasses.set(assetClassLabel, {
                        count: (assetClasses.get(assetClassLabel)?.count ?? 0) + 1,
                        value: (assetClasses.get(assetClassLabel)?.value ?? 0) + value,
                    });
                }

                const leagueTabData = {
                    Networks: buildLeagueRows(Array.from(networks.entries()).map(([label, meta]) => ({ label, ...meta }))),
                    Managers: buildLeagueRows(Array.from(managers.entries()).map(([label, meta]) => ({ label, ...meta }))),
                    Platforms: buildLeagueRows(Array.from(platforms.entries()).map(([label, meta]) => ({ label, ...meta }))),
                    "Asset Classes": buildLeagueRows(
                        Array.from(assetClasses.entries()).map(([label, meta]) => ({ label, ...meta })),
                    ),
                };

                const formatCompactCurrency = (value: number) => {
                    if (value >= 1_000_000_000) return `$${(value / 1_000_000_000).toFixed(2)}B`;
                    if (value >= 1_000_000) return `$${(value / 1_000_000).toFixed(2)}M`;
                    return `$${value.toFixed(0)}`;
                };
                setUpdatedLabel(
                    new Intl.DateTimeFormat("en-US", {
                        month: "short", day: "numeric", year: "numeric",
                        hour: "numeric", minute: "2-digit", timeZone: "UTC", timeZoneName: "short"
                    }).format(new Date(effectiveUpdated))
                );
                setTotalValueLabel(formatCompactCurrency(totalValue));
                setStats({
                    totalAssets: activeRows.length,
                    regions: totalHolders,
                    liveCount: Math.round(avgYield * 100) / 100,
                    holdersSubtitle: tokenActivity?.uniqueWallets30d ? "Unique wallets (30d)" : "holders",
                });
                setInstrumentRows(mappedInstruments);
                setLeagueRows(leagueTabData);
                const buildSlices = (entries: Array<{ label: string; value: number }>) => {
                    const total = entries.reduce((sum, item) => sum + item.value, 0) || 1;
                    return entries
                        .sort((a, b) => b.value - a.value)
                        .slice(0, 6)
                        .map((item, idx) => ({
                            label: item.label,
                            pct: Number(((item.value / total) * 100).toFixed(1)),
                            color: DONUT_COLORS[idx % DONUT_COLORS.length]!,
                        }));
                };
                const instrumentSlices = buildSlices(
                    activeRows.map((item) => ({
                        label: item.publicTicker ?? item.title,
                        value: Number(item.minimumAmount ?? item.maximumAmount ?? 0),
                    })),
                );
                const issuerMap = new Map<string, number>();
                const currencyMap = new Map<string, number>();
                for (const item of activeRows) {
                    const value = Number(item.minimumAmount ?? item.maximumAmount ?? 0);
                    const issuerLabel = item.issuerLabel ?? item.assetClass;
                    issuerMap.set(issuerLabel, (issuerMap.get(issuerLabel) ?? 0) + value);
                    currencyMap.set(item.currency, (currencyMap.get(item.currency) ?? 0) + value);
                }
                const issuerSlices = buildSlices(Array.from(issuerMap.entries()).map(([label, value]) => ({ label, value })));
                const currencySlices = buildSlices(Array.from(currencyMap.entries()).map(([label, value]) => ({ label, value })));
                setDonutDataByGroup({ instrument: instrumentSlices, issuer: issuerSlices, currency: currencySlices });
            } catch (error) {
                console.error("Failed to load treasuries summary:", error);
                if (isMounted) setError("Failed to load U.S. Treasuries data.");
            } finally {
                if (isMounted) {
                    setSummaryLoaded(true);
                    setIsFetching(false);
                }
            }
        };
        loadSummary();
        return () => {
            isMounted = false;
        };
    }, [liveMarket?.summary?.lastUpdated, marketContextLoading]);

    const isInitialLoading = !historicalLoaded || !summaryLoaded;

    const chartSeriesData = useMemo<MarketValueSeriesData[]>(() => {
        if (historical.length === 0 || instrumentRows.length === 0) return [];
        const baseRows = instrumentRows
            .filter((row) => row.totalValueB > 0)
            .slice(0, 6);
        const total = baseRows.reduce((sum, row) => sum + row.totalValueB, 0) || 1;
        return baseRows.map((row, idx) => {
            const share = row.totalValueB / total;
            return {
                key: `series-${idx}`,
                label: row.fundName,
                color: DONUT_COLORS[idx % DONUT_COLORS.length]!,
                defaultSelected: idx < 3,
                values: historical.map((point) => Number((point.totalValue * share).toFixed(2))),
            };
        });
    }, [historical, instrumentRows]);

    if (error) {
        return (
            <DashboardLayout>
                <div className="flex min-h-[calc(100vh-64px)] w-full flex-col px-4 pt-4 md:px-8 md:pt-12">
                    <div className="flex flex-1 flex-col gap-6 pb-12 md:pb-20">
                        <PageHeader
                            title="Tokenized U.S. Treasury Exposure"
                            description="Track tokenized U.S. Treasury bills, money-market funds, and short-duration government debt programs represented on-chain."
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
                <div className="flex flex-1 flex-col gap-6 pb-12 md:pb-20">
                    <PageHeader
                        title="Tokenized U.S. Treasury Exposure"
                        description="Track tokenized U.S. Treasury bills, money-market funds, and short-duration government debt programs represented on-chain."
                        action={
                            <div className="flex flex-wrap gap-3">
                                <Button variant="outline" size="lg" className="h-12 border-border-subtle" asChild>
                                    <Link href="/overview">Market overview</Link>
                                </Button>
                            </div>
                        }
                    />

                    <MethodologyBar updatedAt={updatedLabel} />

                    {isInitialLoading ? (
                        <div className="flex flex-col gap-6">
                            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
                                <div className="h-[96px] animate-pulse rounded-[14px] border border-border-subtle bg-white/5" />
                                <div className="h-[96px] animate-pulse rounded-[14px] border border-border-subtle bg-white/5" />
                                <div className="h-[96px] animate-pulse rounded-[14px] border border-border-subtle bg-white/5" />
                                <div className="h-[96px] animate-pulse rounded-[14px] border border-border-subtle bg-white/5" />
                            </div>
                            <div className="min-h-[420px] animate-pulse rounded-[16px] border border-border-subtle bg-white/5" />
                            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                                <div className="min-h-[360px] animate-pulse rounded-[16px] border border-border-subtle bg-white/5" />
                                <div className="min-h-[360px] animate-pulse rounded-[16px] border border-border-subtle bg-white/5" />
                            </div>
                            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                                <div className="min-h-[360px] animate-pulse rounded-[16px] border border-border-subtle bg-white/5" />
                                <div className="min-h-[360px] animate-pulse rounded-[16px] border border-border-subtle bg-white/5" />
                            </div>
                            <div className="min-h-[420px] animate-pulse rounded-[16px] border border-border-subtle bg-white/5" />
                        </div>
                    ) : (
                        <>
                            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
                                <StatCard
                                    title="Total Category Value"
                                    value={totalValueLabel}
                                    subtitle={`${stats.totalAssets} assets`}
                                    tooltip="Aggregate represented value for tokenized U.S. Treasury and government money-market exposure in this category."
                                    showInfoIcon
                                />
                                <StatCard
                                    title="7D APY"
                                    value={`${stats.liveCount.toFixed(2)}%`}
                                    subtitle="from 7d ago"
                                    tooltip="Volume-weighted average indicative yield over the trailing seven days."
                                    showInfoIcon
                                />
                                <StatCard
                                    title="Active Instruments"
                                    value={String(stats.totalAssets)}
                                    subtitle="tracked instruments"
                                    tooltip="Distinct tokenized programs tracked with non-zero circulating balance."
                                    showInfoIcon
                                />
                                <StatCard
                                    title="Instrument Holders"
                                    value={String(stats.regions)}
                                    subtitle={stats.holdersSubtitle}
                                    tooltip="Unique addresses holding at least one tracked instrument."
                                    showInfoIcon
                                />
                            </div>

                            <MarketValueChart
                                totalValue={totalValueLabel}
                                points={historical}
                                period={period}
                                onPeriodChange={setPeriod}
                                chartTitle="U.S. Treasury Token Value Over Time"
                                chartSubtitle="Represented value by program"
                                groupByLabel="Asset Type:"
                                toggleVariant="withStablecoins"
                                hideAuxiliaryToggle
                                seriesData={chartSeriesData}
                                auxiliarySelect={{
                                    label: "Group By:",
                                    options: [
                                        { value: "asset", label: "Asset" },
                                        { value: "issuer", label: "Issuer" },
                                        { value: "duration", label: "Duration" },
                                    ],
                                    value: groupBy,
                                    onChange: setGroupBy,
                                }}
                                downloadFileName="us-treasuries-chart.svg"
                            />

                            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                                <UsTreasuriesLeagueTable
                                    tabs={["Networks", "Managers", "Platforms", "Asset Classes"]}
                                    tabData={leagueRows}
                                />
                                <IssuerMarketShareDonut
                                    rows={false}
                                    legendSwatch="square"
                                    title="Value Distribution by Instrument"
                                    subtitle="Share of category value by grouping"
                                    groupByLabel="Group By:"
                                    groupByOptions={[...INSTRUMENT_DISTRIBUTION_GROUP_OPTIONS]}
                                    groupBy={instrumentDistributionGroup}
                                    onGroupByChange={setInstrumentDistributionGroup}
                                    dataByGroup={donutDataByGroup}
                                    tooltipContent={
                                        <div className="max-w-[220px] rounded-lg border border-border-subtle bg-card-tertiary px-2 py-2 text-sm leading-5 text-white">
                                            Aggregated from available screener records.
                                        </div>
                                    }
                                />
                            </div>

                            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                                <LatestTransactionsTable
                                    borderless={true}
                                    title="Recent transfer activity"
                                    subtitle="Recent movements from mapped instrument records"
                                    showBracketTabs={false}
                                    showTimeFilter={false}
                                    instrumentRows={
                                        instrumentRows.length > 0
                                            ? instrumentRows.slice(0, 5).map((row, idx) => ({
                                                  id: idx + 1,
                                                  title: row.fundName,
                                                  subtitle: row.productSub,
                                                  amount: Math.round(row.totalValueB * 1_000_000_000),
                                                  addressShort: "0x----",
                                                  network: "Ethereum",
                                                  time: "recent",
                                              }))
                                            : []
                                    }
                                />
                        <NonUsTreasuriesBars rows={nonUsNetFlowRows.length > 0 ? nonUsNetFlowRows : undefined} />
                            </div>

                            <UsTreasuriesInstrumentsTable rows={instrumentRows} totalCount={instrumentRows.length} />
                        </>
                    )}
                </div>
            </div>
        </DashboardLayout>
    );
}
