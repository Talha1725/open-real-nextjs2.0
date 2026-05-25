"use client";

import type { ReactNode } from "react";
import { AlertTriangle, Database, Layers3, Link2, Network, RefreshCw, TrendingUp } from "lucide-react";
import { Card } from "@/components/ui/card";
import {
    formatMarketCompactCurrency,
    formatMarketCompactNumber,
    formatMarketFreshness,
    formatMarketPercent,
    formatMarketTimestamp,
} from "@/lib/market/formatters";
import type { LiveMarket } from "@/types/market";

type HistoricalPoint = { date: string; totalValue: number };

type MarketContextPanelProps = {
    liveMarket: LiveMarket | null;
    loading?: boolean;
    error?: string | null;
    historicalPoints?: HistoricalPoint[];
    title?: string;
};

function toneForChange(value: number) {
    if (value > 0) return "text-emerald-300";
    if (value < 0) return "text-rose-300";
    return "text-white/60";
}

export function MarketSourceBadge({
    liveMarket,
    error,
}: {
    liveMarket: LiveMarket | null;
    error?: string | null;
}) {
    const sourceError = error ?? liveMarket?.source?.error ?? null;

    return (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-border-subtle bg-card px-4 py-3">
            <div className="flex items-center gap-2 text-sm font-medium text-white">
                <Database size={16} className="text-[var(--tenant-accent,#5490D8)]" />
                <span>{liveMarket?.source?.provider ?? "Market context unavailable"}</span>
            </div>
            <div className="text-xs text-white/55">
                {liveMarket?.source?.cached
                    ? formatMarketFreshness(liveMarket.source.cachedAt)
                    : `Updated ${formatMarketTimestamp(liveMarket?.summary?.lastUpdated)}`}
            </div>
            {liveMarket?.source?.url ? (
                <a
                    href={liveMarket.source.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-white/65 transition hover:text-white"
                >
                    <Link2 size={12} />
                    Source
                </a>
            ) : null}
            {sourceError ? (
                <div className="inline-flex items-center gap-2 rounded-full border border-amber-500/20 bg-amber-500/10 px-3 py-1 text-xs text-amber-200">
                    <AlertTriangle size={12} />
                    <span>{sourceError}</span>
                </div>
            ) : null}
        </div>
    );
}

export function MarketKpiStrip({ liveMarket }: { liveMarket: LiveMarket | null }) {
    const summary = liveMarket?.summary;
    const kpis = [
        {
            label: "Total Market Value",
            value: formatMarketCompactCurrency(Number(summary?.totalMarketValue ?? 0)),
            subtitle: "CoinGecko-backed market context",
        },
        {
            label: "Protocols",
            value: formatMarketCompactNumber(Number(summary?.totalProtocols ?? 0)),
            subtitle: "tracked protocols",
        },
        {
            label: "24H",
            value: formatMarketPercent(Number(summary?.change24h ?? 0)),
            subtitle: "change",
        },
        {
            label: "7D",
            value: formatMarketPercent(Number(summary?.change7d ?? 0)),
            subtitle: "change",
        },
        {
            label: "30D",
            value: formatMarketPercent(Number(summary?.change30d ?? 0)),
            subtitle: "change",
        },
        {
            label: "Last Updated",
            value: formatMarketTimestamp(summary?.lastUpdated),
            subtitle: "UTC",
        },
    ];

    return (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-6">
            {kpis.map((item) => {
                const numericValue =
                    item.label === "24H"
                        ? Number(summary?.change24h ?? 0)
                        : item.label === "7D"
                          ? Number(summary?.change7d ?? 0)
                          : item.label === "30D"
                            ? Number(summary?.change30d ?? 0)
                            : 0;

                return (
                    <Card key={item.label} className="border-border-subtle bg-card px-4 py-4">
                        <div className="space-y-1.5">
                            <div className="text-xs font-medium uppercase tracking-[0.14em] text-white/45">
                                {item.label}
                            </div>
                            <div
                                className={`text-lg font-semibold ${
                                    item.label === "24H" || item.label === "7D" || item.label === "30D"
                                        ? toneForChange(numericValue)
                                        : "text-white"
                                }`}
                            >
                                {item.value}
                            </div>
                            <div className="text-xs text-white/45">{item.subtitle}</div>
                        </div>
                    </Card>
                );
            })}
        </div>
    );
}

export function MarketTopProtocols({ liveMarket }: { liveMarket: LiveMarket | null }) {
    const items = liveMarket?.topProtocols ?? [];

    return (
        <Card className="border-border-subtle bg-card p-5">
            <div className="mb-4 flex items-center gap-2">
                <TrendingUp size={16} className="text-[var(--tenant-accent,#5490D8)]" />
                <h3 className="text-sm font-semibold text-white">Top Protocols</h3>
            </div>
            {items.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border-subtle px-4 py-8 text-sm text-white/50">
                    No top protocol data is available right now.
                </div>
            ) : (
                <div className="space-y-3">
                    {items.slice(0, 5).map((item, index) => (
                        <div
                            key={`${item.name}-${index}`}
                            className="flex items-center justify-between gap-4 rounded-xl border border-border-subtle/70 bg-white/[0.02] px-4 py-3"
                        >
                            <div className="min-w-0">
                                <div className="truncate text-sm font-medium text-white">{item.name}</div>
                                <div className="truncate text-xs text-white/45">
                                    {(item.chains ?? []).join(", ") || item.category || "Uncategorized"}
                                </div>
                            </div>
                            <div className="text-right">
                                <div className="text-sm font-semibold text-white">
                                    {formatMarketCompactCurrency(Number(item.tvl ?? 0))}
                                </div>
                                <div className={`text-xs ${toneForChange(Number(item.change24h ?? 0))}`}>
                                    {formatMarketPercent(Number(item.change24h ?? 0))} 24h
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </Card>
    );
}

export function MarketBreakdown({
    title,
    icon,
    items,
    getLabel,
}: {
    title: string;
    icon: ReactNode;
    items: Array<{
        totalValue: number;
        protocolCount: number;
        percentageOfTotal: number;
        category?: string;
        chain?: string;
    }>;
    getLabel: (item: { category?: string; chain?: string }) => string;
}) {
    return (
        <Card className="border-border-subtle bg-card p-5">
            <div className="mb-4 flex items-center gap-2">
                {icon}
                <h3 className="text-sm font-semibold text-white">{title}</h3>
            </div>
            {items.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border-subtle px-4 py-8 text-sm text-white/50">
                    No breakdown data is available right now.
                </div>
            ) : (
                <div className="space-y-3">
                    {items.slice(0, 6).map((item, index) => (
                        <div key={`${getLabel(item)}-${index}`} className="space-y-1.5">
                            <div className="flex items-center justify-between gap-3 text-sm">
                                <span className="truncate text-white/85">{getLabel(item)}</span>
                                <span className="whitespace-nowrap text-white/55">
                                    {formatMarketPercent(Number(item.percentageOfTotal ?? 0))}
                                </span>
                            </div>
                            <div className="h-2 overflow-hidden rounded-full bg-white/5">
                                <div
                                    className="h-full rounded-full bg-[var(--tenant-accent,#5490D8)]"
                                    style={{ width: `${Math.max(0, Math.min(100, Number(item.percentageOfTotal ?? 0)))}%` }}
                                />
                            </div>
                            <div className="flex items-center justify-between gap-3 text-xs text-white/45">
                                <span>{formatMarketCompactCurrency(Number(item.totalValue ?? 0))}</span>
                                <span>{formatMarketCompactNumber(Number(item.protocolCount ?? 0))} protocols</span>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </Card>
    );
}

function MarketHistoricalSummary({ points }: { points: HistoricalPoint[] }) {
    const values = points.map((point) => point.totalValue).filter((value) => Number.isFinite(value) && value > 0);
    if (values.length === 0) return null;

    const high = Math.max(...values);
    const low = Math.min(...values);
    const latest = values[values.length - 1] ?? 0;
    const max = high || 1;

    const path = points
        .map((point, index) => {
            const x = (index / Math.max(points.length - 1, 1)) * 100;
            const y = 100 - (point.totalValue / max) * 100;
            return `${index === 0 ? "M" : "L"} ${x} ${y}`;
        })
        .join(" ");

    return (
        <Card className="border-border-subtle bg-card p-5">
            <div className="mb-4 flex items-center gap-2">
                <RefreshCw size={16} className="text-[var(--tenant-accent,#5490D8)]" />
                <h3 className="text-sm font-semibold text-white">Historical Trend</h3>
            </div>
            <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
                <div className="rounded-xl border border-border-subtle/70 bg-white/[0.02] p-3">
                    <svg viewBox="0 0 100 100" className="h-28 w-full">
                        <path d={path} fill="none" stroke="var(--tenant-accent,#5490D8)" strokeWidth="2.2" />
                    </svg>
                </div>
                <div className="grid grid-cols-3 gap-3">
                    <div className="rounded-xl border border-border-subtle/70 bg-white/[0.02] px-3 py-4">
                        <div className="text-[11px] uppercase tracking-[0.14em] text-white/40">Latest</div>
                        <div className="mt-2 text-sm font-semibold text-white">{formatMarketCompactCurrency(latest)}</div>
                    </div>
                    <div className="rounded-xl border border-border-subtle/70 bg-white/[0.02] px-3 py-4">
                        <div className="text-[11px] uppercase tracking-[0.14em] text-white/40">High</div>
                        <div className="mt-2 text-sm font-semibold text-white">{formatMarketCompactCurrency(high)}</div>
                    </div>
                    <div className="rounded-xl border border-border-subtle/70 bg-white/[0.02] px-3 py-4">
                        <div className="text-[11px] uppercase tracking-[0.14em] text-white/40">Low</div>
                        <div className="mt-2 text-sm font-semibold text-white">{formatMarketCompactCurrency(low)}</div>
                    </div>
                </div>
            </div>
        </Card>
    );
}

export function MarketContextPanel({
    liveMarket,
    loading = false,
    error = null,
    historicalPoints = [],
    title = "Live Market Context",
}: MarketContextPanelProps) {
    if (!loading && !liveMarket && !error) return null;

    return (
        <section className="space-y-4">
            <div className="flex items-center gap-2">
                <Layers3 size={16} className="text-[var(--tenant-accent,#5490D8)]" />
                <h2 className="text-base font-semibold text-white">{title}</h2>
            </div>

            {loading ? (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-6">
                    {Array.from({ length: 6 }).map((_, index) => (
                        <div
                            key={index}
                            className="h-24 animate-pulse rounded-2xl border border-border-subtle bg-white/5"
                        />
                    ))}
                </div>
            ) : liveMarket ? (
                <>
                    <MarketSourceBadge liveMarket={liveMarket} error={error} />
                    <MarketKpiStrip liveMarket={liveMarket} />
                    <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                        <MarketTopProtocols liveMarket={liveMarket} />
                        <MarketBreakdown
                            title="Asset Class Breakdown"
                            icon={<Layers3 size={16} className="text-[var(--tenant-accent,#5490D8)]" />}
                            items={liveMarket.assetClassBreakdown ?? []}
                            getLabel={(item) => item.category ?? "Unknown"}
                        />
                    </div>
                    {Array.isArray(liveMarket.chainBreakdown) && liveMarket.chainBreakdown.length > 0 ? (
                        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                            <MarketBreakdown
                                title="Chain Exposure"
                                icon={<Network size={16} className="text-[var(--tenant-accent,#5490D8)]" />}
                                items={liveMarket.chainBreakdown}
                                getLabel={(item) => item.chain ?? "Unknown"}
                            />
                            <MarketHistoricalSummary points={historicalPoints} />
                        </div>
                    ) : historicalPoints.length > 0 ? (
                        <MarketHistoricalSummary points={historicalPoints} />
                    ) : null}
                </>
            ) : (
                <Card className="border-border-subtle bg-card px-4 py-6 text-sm text-white/55">
                    Market context is currently unavailable.
                </Card>
            )}
        </section>
    );
}
