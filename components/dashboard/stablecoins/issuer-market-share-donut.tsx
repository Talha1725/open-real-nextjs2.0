"use client";

import { Info } from "lucide-react";
import { AlertCircle } from "lucide-react";
import { Tooltip } from "@heroui/react";
import { Card } from "@/components/ui/card";
import { Select as UiSelect } from "@/components/ui/select";
import type { ReactElement } from "react";
import { cn } from "@/lib/utils";
import type { IssuerMarketShareDonutProps, IssuerMarketShareSlice } from "@/types/issuer-market-share";

const DEFAULT_SLICES: IssuerMarketShareSlice[] = [
    { label: "USDT", pct: 55.8, color: "#34D399" },
    { label: "USDC", pct: 21.9, color: "#38BDF8" },
    { label: "USDe", pct: 3.2, color: "#F59E0B" },
    { label: "USDS", pct: 2.1, color: "#A78BFA" },
    { label: "FDUSD", pct: 1.2, color: "#F59E0B" },
    { label: "Others", pct: 15.8, color: "#222222" },
];

export function IssuerMarketShareDonut({
    rows = false,
    title = "Issuer Market Share",
    subtitle = "Issuer concentration as % of total stablecoin supply",
    slices,
    groupByLabel = "Group By:",
    groupByOptions,
    groupBy,
    onGroupByChange,
    dataByGroup,
    showInfoTooltip = true,
    tooltipContent = (
        <div className="max-w-[220px] rounded-lg border border-border-subtle bg-card-tertiary px-2 py-2 text-sm leading-5 text-white">
            Aggregated issuer labels may combine multiple on-chain assets under one brand.
        </div>
    ),

    legendSwatch = "square",
}: IssuerMarketShareDonutProps) {
    const hasGroupBy =
        Boolean(groupByOptions?.length) &&
        typeof groupBy === "string" &&
        typeof onGroupByChange === "function" &&
        dataByGroup &&
        Object.keys(dataByGroup).length > 0;

    const activeSlices: IssuerMarketShareSlice[] = hasGroupBy
        ? (dataByGroup![groupBy!] ?? [])
        : (slices ?? DEFAULT_SLICES);

    const total = activeSlices.reduce((a, s) => a + s.pct, 0) || 1;
    const hasNoData = activeSlices.length === 0;

    return (
        <Card className="flex h-full flex-col overflow-hidden rounded-[16px] border-border-subtle">
            <div
                className={cn(
                    "flex flex-col border-b border-white/5  ",
                    hasGroupBy ? "gap-3 pt-5" : "gap-1.5",
                )}
            >
                <div className="flex items-start justify-between gap-3 px-5 py-4">
                    <div>
                        <h3 className="text-[17px] font-bold text-white">{title}</h3>
                        {subtitle ? <p className="text-[13px] text-white/50">{subtitle}</p> : null}
                    </div>
                    {showInfoTooltip ? (
                        <Tooltip content={tooltipContent}>
                            <button
                                type="button"
                                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-txt-light-grey transition-colors hover:text-white"
                                aria-label="More about this chart"
                            >
                                <Info size={16} />
                            </button>
                        </Tooltip>
                    ) : null}
                </div>
                
            </div>

            {hasGroupBy ? (
                    <div className="flex items-center gap-2 text-xs text-white/60 py-4 px-6">
                        <span className="whitespace-nowrap">{groupByLabel}</span>
                        <UiSelect
                            options={groupByOptions!}
                            value={groupBy}
                            onChange={onGroupByChange}
                            containerClassName="w-full"
                            className="h-[34px] w-full rounded-lg border-white/10 bg-transparent px-3 text-xs text-white/80"
                        />
                    </div>
                ) : null}

            <div
                className={cn(
                    "flex flex-1 gap-6",
                    rows
                        ? "flex-col px-4 py-5 sm:px-6 md:flex-row md:items-center md:justify-between"
                        : "flex-col p-6",
                )}
            >
                {hasNoData ? (
                    <div className="flex min-h-[280px] w-full flex-col items-center justify-center rounded-[16px] border border-white/5 bg-card/40 px-6 text-center text-white/55">
                        <AlertCircle className="mb-3 h-8 w-8 text-white/30" />
                        <p className="text-sm font-medium text-white/80">No data available for this period</p>
                        <p className="mt-1 text-xs text-white/45">Try a different time range or grouping option.</p>
                    </div>
                ) : (
                    <>
                        <div className="flex w-full justify-center py-2 md:w-auto md:flex-none">
                            <svg viewBox="0 0 100 100" className="h-[168px] w-[168px] drop-shadow-xl sm:h-[184px] sm:w-[184px] md:h-[200px] md:w-[200px]">
                                {activeSlices.reduce<{ nodes: ReactElement[]; angle: number }>(
                                (acc, item) => {
                                    const angle = (item.pct / total) * 360;
                                    const startAngle = acc.angle;
                                    const endAngle = acc.angle + angle;
                                    // SVG arcs can fail to render when start and end coincide (e.g. exactly 360°).
                                    // When we have a full ring slice (100%), draw the donut as two circles instead.
                                    const isNearlyFull = angle >= 359.999;

                                    const getP = (a: number, r: number) => {
                                        const rad = ((a - 90) * Math.PI) / 180.0;
                                        return { x: 50 + r * Math.cos(rad), y: 50 + r * Math.sin(rad) };
                                    };

                                    const outerR = 48;
                                    const innerR = 30;

                                    const p1 = getP(startAngle, outerR);
                                    const p2 = getP(endAngle, outerR);
                                    const p3 = getP(endAngle, innerR);
                                    const p4 = getP(startAngle, innerR);

                                    const largeArc = angle > 180 ? 1 : 0;

                                    const d = isNearlyFull
                                        ? // Full donut ring (outer circle then inner circle).
                                          // Use evenodd fill rule so inner circle becomes a hole.
                                          [
                                              // Outer circle (cx+r, cy) -> (cx-r, cy) -> (cx+r, cy)
                                              `M ${50 + outerR} 50`,
                                              `A ${outerR} ${outerR} 0 1 1 ${50 - outerR} 50`,
                                              `A ${outerR} ${outerR} 0 1 1 ${50 + outerR} 50`,
                                          "Z",
                                              // Inner circle (reverse direction so the hole is well-formed with evenodd)
                                              `M ${50 + innerR} 50`,
                                              `A ${innerR} ${innerR} 0 1 0 ${50 - innerR} 50`,
                                              `A ${innerR} ${innerR} 0 1 0 ${50 + innerR} 50`,
                                          "Z",
                                          ].join(" ")
                                        : [
                                              `M ${p1.x} ${p1.y}`,
                                              `A ${outerR} ${outerR} 0 ${largeArc} 1 ${p2.x} ${p2.y}`,
                                              `L ${p3.x} ${p3.y}`,
                                              `A ${innerR} ${innerR} 0 ${largeArc} 0 ${p4.x} ${p4.y}`,
                                              "Z",
                                          ].join(" ");

                                    const sliceKey = hasGroupBy ? `${groupBy}-${item.label}` : item.label;

                                    acc.nodes.push(
                                        <path
                                            key={sliceKey}
                                            d={d}
                                            fill={item.color}
                                            fillRule={isNearlyFull ? "evenodd" : undefined}
                                            stroke="rgba(255,255,255,0.12)"
                                            strokeWidth="0.6"
                                            className="cursor-pointer transition-opacity hover:opacity-90"
                                        />,
                                    );

                                    acc.angle = endAngle;
                                    return acc;
                                },
                                { nodes: [], angle: 0 },
                                ).nodes}
                            </svg>
                        </div>

                        <div className="flex w-full min-w-0 flex-col gap-3 md:max-w-[260px]">
                            {activeSlices.map((item) => (
                                <div
                                    key={hasGroupBy ? `${groupBy}-${item.label}` : item.label}
                                    className="flex items-start justify-between gap-3"
                                >
                                    <div className="flex min-w-0 items-center gap-3">
                                        <div
                                            className={cn(
                                                "h-3 w-3 shrink-0",
                                                legendSwatch === "square" ? "rounded-sm" : "rounded-full",
                                            )}
                                            style={{ backgroundColor: item.color }}
                                        />
                                        <span className="min-w-0 break-words text-[13px] leading-5 text-white/90">{item.label}</span>
                                    </div>
                                    <span className="shrink-0 text-[13px] font-medium text-white/95 tabular-nums">
                                        {item.legendSuffix ?? `${item.pct.toFixed(1)}%`}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </>
                )}
            </div>
        </Card>
    );
}
