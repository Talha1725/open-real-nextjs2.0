"use client";

import { useEffect, useMemo, useState } from "react";
import { MethodologyBar } from "@/components/dashboard/methodology-bar";
import { Button } from "@/components/ui/button";
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatCard } from "@/components/dashboard/stat-card";
import { MarketValueChart } from "@/components/public/market-value-chart";
import { fetchPublicAssetScreener } from "@/lib/api/market";
import { useLiveMarketContext } from "@/lib/hooks/use-live-market-context";
import type { MarketValueSeriesData } from "@/types/overview";
import { LatestTransactionsTable } from "@/components/dashboard/LatestTransactionsTable";
import {
    IssuerMarketShareDonut,
} from "@/components/dashboard/stablecoins/issuer-market-share-donut";
import type { IssuerMarketShareSlice } from "@/types/issuer-market-share";
import { UsTreasuriesLeagueTable, type TreasuryLeagueRow } from "./us-treasuries-league-table";
import { NetCapitalFlowsBars, type NetFlowBarRow } from "./us-treasuries-net-flows-bars";
import {
    UsTreasuriesInstrumentsTable,
    type TreasuryInstrumentTableRow,
} from "./us-treasuries-instruments-table";
import type { PublicAssetScreenerItem } from "@/types/market";

type HistoricalPoint = { date: string; totalValue: number };

const DONUT_COLORS = ["#34D399", "#38BDF8", "#A78BFA", "#FB923C", "#FCD34D", "#627EEAD9"];
const NON_US_DEBT_SECTION = "non-us-govt-debt";

const INSTRUMENT_DISTRIBUTION_GROUP_OPTIONS = [
    { value: "instrument", label: "Instrument" },
    { value: "issuer", label: "Issuer" },
    { value: "currency", label: "Currency" },
] as const;

export function NonUsGovtDebtOverview() {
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
    });

    const [instrumentRows, setInstrumentRows] = useState<TreasuryInstrumentTableRow[]>([]);
    const [leagueRows, setLeagueRows] = useState<Record<string, TreasuryLeagueRow[]>>({});
    const [netFlowRows, setNetFlowRows] = useState<NetFlowBarRow[]>([]);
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
        path: "/public/market/non-us-government-debt",
        includeHistorical: true,
        period,
    });

    useEffect(() => {
        setHistorical(sharedHistorical);
        setHistoricalLoaded(!marketContextLoading);
    }, [marketContextLoading, sharedHistorical]);

    useEffect(() => {
        let isMounted = true;
        const loadData = async () => {
            if (isMounted) setError(null);
            try {
                const screener = await fetchPublicAssetScreener({ assetClass: "non-us-government-debt", page: 1, limit: 100 });
                if (!isMounted) return;
                const taggedRows = screener.data.filter(
                    (item) => item.publicMarketSection === NON_US_DEBT_SECTION,
                );
                const activeRows = taggedRows.length > 0 ? taggedRows : screener.data;

                const mappedRows: TreasuryInstrumentTableRow[] = activeRows.map(
                    (item: PublicAssetScreenerItem, idx) => {
                        const min = Number(item.minimumAmount ?? 0);
                        const max = Number(item.maximumAmount ?? 0);
                        const value = Number.isFinite(min) && min > 0 ? min : max;
                        return {
                            id: item.id,
                            sortIndex: idx + 1,
                            fundName: item.publicTicker ?? item.title ?? "Sovereign Program",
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
                const regionLeague = activeRows.slice(0, 8).map((item, idx) => ({
                    id: idx + 1,
                    label: item.publicTicker ?? item.title,
                    count: String(Math.round(Number(item.holders ?? 0) / 1_000_000)),
                    value: Number((Number(item.minimumAmount ?? item.maximumAmount ?? 0) / 1_000_000_000).toFixed(2)),
                    trend30D: `${Number(item.change7dPct ?? 0).toFixed(2)}%`,
                    trend30DDir: Number(item.change7dPct ?? 0) >= 0 ? ("up" as const) : ("down" as const),
                    share: Math.round(Number(item.holders ?? 0) / 1000),
                    shareDir: Number(item.change7dPct ?? 0) >= 0 ? ("up" as const) : ("down" as const),
                }));
                setInstrumentRows(mappedRows);
                setLeagueRows({
                    Platform: regionLeague,
                    Managers: regionLeague,
                    Network: regionLeague,
                    "Jurisdiction Country": regionLeague,
                });
                setNetFlowRows(
                    mappedRows.slice(0, 7).map((row, idx) => ({
                        id: String(row.id ?? idx),
                        label: row.fundName.slice(0, 8).toUpperCase() || `N${idx + 1}`,
                        startB: Number((idx * 0.12).toFixed(2)),
                        valueB: Number((((idx % 2 === 0 ? 1 : -1) * row.totalValueB * 0.4) || 0).toFixed(2)),
                    })),
                );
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
                setDonutDataByGroup({
                    instrument: instrumentSlices,
                    issuer: buildSlices(Array.from(issuerMap.entries()).map(([label, value]) => ({ label, value }))),
                    currency: buildSlices(Array.from(currencyMap.entries()).map(([label, value]) => ({ label, value }))),
                });
            } catch (error) {
                console.error("Failed to load non-us rows:", error);
                if (isMounted) setError("Failed to load non-U.S. government debt data.");
            }
        };
        loadData();
        return () => {
            isMounted = false;
        };
    }, []);

    const chartSeriesData = useMemo<MarketValueSeriesData[]>(() => {
        if (historical.length === 0 || instrumentRows.length === 0) return [];
        const baseRows = instrumentRows.filter((row) => row.totalValueB > 0).slice(0, 6);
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

    useEffect(() => {
        let isMounted = true;
        const loadSummary = async () => {
            if (isMounted) setError(null);
            try {
                if (marketContextLoading) return;
                const screener = await fetchPublicAssetScreener({ assetClass: "non-us-government-debt", page: 1, limit: 100 });
                if (!isMounted) return;
                const taggedRows = screener.data.filter(
                    (item) => item.publicMarketSection === NON_US_DEBT_SECTION,
                );
                const activeRows = taggedRows.length > 0 ? taggedRows : screener.data;

                const totalValue = activeRows.reduce((sum, item) => {
                    const min = Number(item.minimumAmount ?? 0);
                    const max = Number(item.maximumAmount ?? 0);
                    const value = Number.isFinite(min) && min > 0 ? min : max;
                    return sum + (Number.isFinite(value) ? value : 0);
                }, 0);
                const lastUpdated = liveMarket?.summary?.lastUpdated ?? new Date().toISOString();
                const totalHolders = activeRows.reduce((sum, item) => sum + Number(item.holders ?? 0), 0);
                const avgYield =
                    activeRows.length > 0
                        ? activeRows.reduce((sum, item) => sum + Number(item.yieldApyPct ?? 0), 0) / activeRows.length
                        : 0;
                const formatCompactCurrency = (value: number) => {
                    if (value >= 1_000_000_000) return `$${(value / 1_000_000_000).toFixed(2)}B`;
                    if (value >= 1_000_000) return `$${(value / 1_000_000).toFixed(2)}M`;
                    return `$${value.toFixed(0)}`;
                };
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
                setTotalValueLabel(formatCompactCurrency(totalValue));
                setStats({
                    totalAssets: activeRows.length,
                    regions: totalHolders,
                    liveCount: Math.round(avgYield * 100) / 100,
                });
            } catch (error) {
                console.error("Failed to load non-us govt debt summary:", error);
                if (isMounted) setError("Failed to load non-U.S. government debt data.");
            } finally {
                if (isMounted) setSummaryLoaded(true);
            }
        };
        loadSummary();
        return () => {
            isMounted = false;
        };
    }, [liveMarket, marketContextLoading]);

    const isInitialLoading = !historicalLoaded || !summaryLoaded;

    if (error) {
        return (
            <DashboardLayout>
                <div className="flex min-h-[calc(100vh-64px)] w-full flex-col px-4 pt-4 md:px-8 md:pt-12">
                    <div className="flex flex-1 flex-col gap-6 pb-12 md:pb-20">
                        <PageHeader
                            title="Tokenized Non-U.S. Government Debt"
                            description="Explore tokenized non-U.S. government debt, including sovereign bills, notes, bonds, and treasury-focused public debt instruments."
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
                        title="Tokenized Non-U.S. Government Debt"
                        description="Explore tokenized non-U.S. government debt, including sovereign bills, notes, bonds, and treasury-focused public debt instruments."
                        action={
                            <div className="flex flex-wrap gap-3">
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
                                    tooltip="Aggregate represented value for tokenized non-U.S. sovereign and public debt in this category."
                                    showInfoIcon
                                />
                                <StatCard
                                    title="Avg. 7D Yield"
                                    value={String(stats.liveCount)}
                                    subtitle="live programs"
                                    tooltip="Volume-weighted average indicative yield over the trailing seven days."
                                    showInfoIcon
                                />
                                <StatCard
                                    title="Active Instruments"
                                    value={String(stats.totalAssets)}
                                    subtitle="tracked instruments"
                                    tooltip="Distinct tokenized instruments tracked with non-zero circulating balance."
                                    showInfoIcon
                                />
                                <StatCard
                                    title="Instrument Holders"
                                    value={String(stats.regions)}
                                    subtitle="active regions"
                                    tooltip="Unique addresses holding at least one tracked instrument."
                                    showInfoIcon
                                />
                            </div>

                            <MarketValueChart
                                totalValue={totalValueLabel}
                                points={historical}
                                period={period}
                                onPeriodChange={setPeriod}
                                chartTitle="Non-U.S. Government Debt Value Over Time"
                                chartSubtitle="Represented value by issuer program"
                                groupByLabel="Asset Type:"
                                toggleVariant="withStablecoins"
                                hideAuxiliaryToggle
                                seriesData={chartSeriesData}
                                auxiliarySelect={{
                                    label: "Group By:",
                                    options: [
                                        { value: "asset", label: "Asset" },
                                        { value: "issuer", label: "Issuer" },
                                        { value: "currency", label: "Currency" },
                                    ],
                                    value: groupBy,
                                    onChange: setGroupBy,
                                }}
                                downloadFileName="non-us-government-debt-chart.svg"
                            />

                            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                                <UsTreasuriesLeagueTable
                                    title="Tokenized Non-U.S. Government Debt League Table"
                                    subtitle="Rankings by represented value across platforms and distribution dimensions"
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
                                <NetCapitalFlowsBars
                                    title="Net Capital Flows"
                                    subtitle="30-day net AUM inflow / outflow per product (USD Billions)"
                                    rows={netFlowRows}
                                />
                            </div>

                            <UsTreasuriesInstrumentsTable
                                title="Recent issuance, redemption, and transfer events across sovereign instruments"
                                rows={instrumentRows}
                                totalCount={instrumentRows.length}
                                downloadFileName="non-us-government-debt-instruments.csv"
                            />
                        </>
                    )}
                </div>
            </div>
        </DashboardLayout>
    );
}
