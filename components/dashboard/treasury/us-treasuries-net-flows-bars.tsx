"use client";

import { Info } from "lucide-react";
import { Tooltip } from "@heroui/react";
import type { ReactNode } from "react";
import { Card } from "@/components/ui/card";

export type NetFlowBarRow = {
    /** Stable key for list rendering; labels may collide after truncation or duplicate tickers. */
    id?: string;
    label: string;
    startB?: number;
    valueB: number;
};

export type NetCapitalFlowsBarsProps = {
    title?: string;
    subtitle?: string;
    rows?: NetFlowBarRow[];
    /** Maximum positive axis extent in billions. */
    axisMaxAbsB?: number;
    /** Positive tick values; 0 is rendered automatically at the left edge. */
    axisTicks?: readonly number[];
    tooltipContent?: ReactNode;
};

const DEFAULT_ROWS: NetFlowBarRow[] = [
    { label: "BUIDL", startB: 0.32, valueB: 2.4 },
    { label: "JOTF", startB: 0.55, valueB: 1.84 },
    { label: "USYC", startB: 0.84, valueB: 1.24 },
    { label: "BENJI", startB: 1.08, valueB: 0.84 },
    { label: "USTB", startB: 1.18, valueB: -0.24 },
    { label: "USDY", startB: 1.34, valueB: -0.12 },
    { label: "TBT", startB: 1.46, valueB: -0.08 },
];

const DEFAULT_TICKS = [0, 0.85, 1.7, 2.55] as const;

export function NetCapitalFlowsBars({
    title = "Net Capital Flows",
    subtitle = "30-day net AUM inflow / outflow per product (USD Billions)",
    rows = DEFAULT_ROWS,
    axisMaxAbsB = 2.55,
    axisTicks = DEFAULT_TICKS,
    tooltipContent = (
        <div className="max-w-[240px] rounded-lg border border-border-subtle bg-card-tertiary px-2 py-2 text-sm leading-5 text-white">
            Net flows are illustrative and represent directional balance-sheet movement over the trailing 30 days.
        </div>
    ),
}: NetCapitalFlowsBarsProps) {
    const maxAxis = axisMaxAbsB > 0 ? axisMaxAbsB : 1;
    const positiveTicks = [...axisTicks].filter((tick) => tick >= 0).sort((a, b) => a - b);

    const allPoints = rows.flatMap((row) => {
        const start = row.valueB >= 0 ? (row.startB ?? 0) : -(row.startB ?? 0);
        const end = start + row.valueB;
        return [start, end];
    });
    const rawMinPoint = Math.min(0, ...allPoints);
    const rawMaxPoint = Math.max(maxAxis, ...allPoints);
    const rawDomain = Math.max(rawMaxPoint - rawMinPoint, 0.001);
    
    const minPoint = rawMinPoint < 0 ? rawMinPoint - (rawDomain * 0.2) : 0;
    const maxPoint = rawMaxPoint + (rawDomain * 0.15);
    const domain = Math.max(maxPoint - minPoint, 0.001);

    const clampPct = (value: number) => Math.min(100, Math.max(0, value));
    const toPct = (value: number) => ((value - minPoint) / domain) * 100;
    const zeroPct = toPct(0);
    const hasNegativeDomain = minPoint < 0;
    const negativeTicks = hasNegativeDomain
        ? positiveTicks
              .filter((tick) => tick > 0)
              .map((tick) => -tick)
              .sort((a, b) => a - b)
        : [];
    const hasPositiveDomain = maxPoint > 0;
    const formatValue = (value: number) => {
        const trimmed = Math.abs(value).toFixed(2).replace(/\.?0+$/, "");
        return `${value >= 0 ? "+" : "-"}${trimmed}B`;
    };

    return (
        <Card className="flex h-full flex-col overflow-hidden rounded-[16px] border-border-subtle">
            <div className="flex flex-col gap-1.5 border-b border-white/5  ">
                <div className="flex items-start justify-between gap-3 px-6 py-4">
                    <div>
                        <h3 className="text-[17px] font-bold text-white">{title}</h3>
                        <p className="text-[13px] text-white/50">{subtitle}</p>
                    </div>
                    <Tooltip content={tooltipContent}>
                        <button
                            type="button"
                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-txt-light-grey transition-colors hover:text-white"
                            aria-label="More about net flows"
                        >
                            <Info size={16} />
                        </button>
                    </Tooltip>
                </div>
            </div>

            <div className="flex flex-1 flex-col px-5 py-4">
                <div className="grid w-full gap-x-3 gap-y-4" style={{ gridTemplateColumns: "3.25rem minmax(0, 1fr)" }}>
                    {rows.map((row, rowIndex) => {
                        const start = row.valueB >= 0 ? (row.startB ?? 0) : -(row.startB ?? 0);
                        const end = start + row.valueB;
                        const left = Math.min(start, end);
                        const right = Math.max(start, end);
                        const leftPct = toPct(left);
                        const rightPct = toPct(right);
                        const widthPct = Math.max(0, rightPct - leftPct);
                        const isPositive = row.valueB >= 0;
                        const labelLeftPct = isPositive ? rightPct + 1.25 : leftPct - 1.25;

                        return (
                            <div key={row.id ?? `${row.label}-${rowIndex}`} className="contents">
                                <div className="flex items-start text-start justify-end pr-1  text-[13px] font-medium text-white/90">
                                    {row.label}
                                </div>
                                <div className="relative h-8 min-w-0">
                                    
                                    <div
                                        className="absolute inset-y-[3px] rounded-[8px] bg-[#34D399D9]"
                                        style={{
                                            left: `${clampPct(leftPct)}%`,
                                            width: `${clampPct(widthPct)}%`,
                                            backgroundColor: isPositive ? "#34D399D9" : "#F87171D9",
                                        }}
                                    />
                                    <div
                                        className="absolute top-[50%] z-20 -translate-y-1/2 text-[12px] font-medium tabular-nums text-white/80"
                                        style={{
                                            left: `${clampPct(labelLeftPct)}%`,
                                            transform: isPositive ? "translateY(-50%)" : "translate(-100%, -50%)",
                                        }}
                                    >
                                        {formatValue(row.valueB)}
                                    </div>
                                </div>
                            </div>
                        );
                    })}

                    <div className="contents">
                        <div aria-hidden className="h-0 overflow-hidden" />
                        <div className="relative mt-1 h-4 min-w-0 text-[10px] font-medium tabular-nums text-white/40">
                            <span className="absolute -translate-x-1/2" style={{ left: `${clampPct(zeroPct)}%` }}>
                                0B
                            </span>
                            {negativeTicks.map((tick) => {
                                const tickPct = toPct(tick);
                                // Avoid clamped overlap (e.g., when there is no negative domain).
                                if (tickPct <= 0 || tickPct >= 100) return null;
                                return (
                                    <span
                                        key={`n-${tick}`}
                                        className="absolute -translate-x-1/2"
                                        style={{ left: `${clampPct(tickPct)}%` }}
                                    >
                                        {tick}B
                                    </span>
                                );
                            })}
                            {hasPositiveDomain &&
                                positiveTicks
                                    .filter((tick) => tick > 0)
                                    .map((tick) => {
                                        const tickPct = toPct(tick);
                                        if (tickPct <= 0 || tickPct >= 100) return null;
                                        return (
                                            <span
                                                key={`p-${tick}`}
                                                className="absolute -translate-x-1/2"
                                                style={{ left: `${clampPct(tickPct)}%` }}
                                            >
                                                +{tick}B
                                            </span>
                                        );
                                })}
                        </div>
                        <div aria-hidden className="h-0" />
                    </div>
                </div>
            </div>
        </Card>
    );
}
