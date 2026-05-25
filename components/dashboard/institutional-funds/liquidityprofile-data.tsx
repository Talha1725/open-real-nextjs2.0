"use client";

import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export type LiquidityProfileSummaryStat = {
    value: string;
    label: string;
    accentClassName?: string;
};

export type LiquidityProfileRow = {
    id: string;
    label: string;
    barWidthPct: number;
    barColor: string;
    amountDisplay: string;
    percentDisplay: string;
    fundsDisplay: string;
};

export type LiquidityProfileDistributionProps = {
    title?: string;
    subtitle?: string;
    summaryStats: LiquidityProfileSummaryStat[];
    rows: LiquidityProfileRow[];
};

export function LiquidityProfileDistribution({
    title = "Liquidity Profile Distribution",
    subtitle = "Fund universe breakdown by redemption frequency and access terms",
    summaryStats,
    rows,
}: LiquidityProfileDistributionProps) {
    return (
        <Card className="flex h-full flex-col overflow-hidden rounded-[16px] border-border-subtle py-0">
            <div className="border-b border-white/5 px-5 py-4">
                <h3 className="text-[17px] font-semibold text-white">{title}</h3>
                <p className="mt-1 text-[13px] text-white/50">{subtitle}</p>
            </div>

            <div className="border-b border-white/5 px-4 py-4">
                <div className="grid grid-cols-3 overflow-hidden rounded-2xl border border-white/5 bg-white/[0.02]">
                    {summaryStats.map((stat, index) => (
                        <div
                            key={`${stat.label}-${index}`}
                            className={cn(
                                "flex min-h-[56px] flex-col items-center justify-center gap-0.5 px-3 py-2 text-center",
                                index !== summaryStats.length - 1 && "border-r border-white/5",
                            )}
                        >
                            <span className={cn("text-[15px] font-semibold tabular-nums text-white", stat.accentClassName)}>
                                {stat.value}
                            </span>
                            <span className="text-[12px] text-white/55">{stat.label}</span>
                        </div>
                    ))}
                </div>
            </div>

            <div className="flex flex-1 flex-col px-4 pb-4">
                <div className="flex flex-col gap-8 pt-2">
                    {rows.map((row) => (
                        <div
                            key={row.id}
                            className="grid grid-cols-[74px_minmax(0,1fr)_72px_56px_78px] items-center gap-3"
                        >
                            <span className="inline-flex h-8 items-center justify-center rounded-lg border border-white/6 bg-card-tertiary px-3 text-[13px] font-medium text-white/85 shadow-[inset_0_1px_10px_rgba(255,255,255,0.08),0_1px_2px_rgba(0,0,0,0.45)]!">
                                {row.label}
                            </span>

                            <div className="flex h-3 items-center">
                                <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-white/6">
                                    <span
                                        className="absolute left-0 top-0 h-full rounded-full"
                                        style={{
                                            width: `${Math.max(4, Math.min(100, row.barWidthPct))}%`,
                                            backgroundColor: row.barColor,
                                            boxShadow: "0 0 0 1px rgba(255,255,255,0.03) inset",
                                        }}
                                    />
                                </div>
                            </div>

                            <span className="text-right text-[13px] font-semibold tabular-nums text-white">
                                {row.amountDisplay}
                            </span>

                            <span className="text-right text-[13px] font-semibold tabular-nums text-[#3B82F6]">
                                {row.percentDisplay}
                            </span>

                            <span className="text-right text-[12px] leading-tight text-white/55">
                                {row.fundsDisplay}
                            </span>
                        </div>
                    ))}
                </div>
            </div>
        </Card>
    );
}
