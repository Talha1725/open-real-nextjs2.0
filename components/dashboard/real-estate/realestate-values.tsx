"use client";

import { useState } from "react";
import { Info } from "lucide-react";
import { Tooltip } from "@heroui/react";
import { Card } from "@/components/ui/card";
import { Select as UiSelect } from "@/components/ui/select";
import type { ReactElement, ReactNode } from "react";
import { cn } from "@/lib/utils";

export type IssuerMarketShareSlice = {
    label: string;
    pct: number;
    color: string;
    /** When set, shown in the legend instead of the default percentage (e.g. "$43.8B"). */
    legendSuffix?: string;
};

const DEFAULT_SLICES: IssuerMarketShareSlice[] = [];

export type IssuerMarketShareDonutProps = {
    rows?: boolean;
    title?: string;
    subtitle?: string;
    /** Overrides default stablecoin slices when no group-by is configured */
    slices?: IssuerMarketShareSlice[];
    groupByLabel?: string;
    groupByOptions?: { value: string; label: string }[];
    groupBy?: string;
    onGroupByChange?: (value: string) => void;
    dataByGroup?: Record<string, IssuerMarketShareSlice[]>;
    showInfoTooltip?: boolean;
    tooltipContent?: ReactNode;
    /** Legend key shape */
    legendSwatch?: "circle" | "square";
};

const DEFAULT_GROUP_BY_OPTIONS: { value: string; label: string }[] = [];

const DEFAULT_DATA_BY_GROUP: Record<string, IssuerMarketShareSlice[]> = {};

export function RealEstateValues({
    rows = false,
    title = "Tokenized Real Estate Value",
    subtitle = "",
    slices,
    groupByLabel = "Group By:",
    groupByOptions = [...DEFAULT_GROUP_BY_OPTIONS],
    groupBy,
    onGroupByChange,
    dataByGroup = DEFAULT_DATA_BY_GROUP,
    showInfoTooltip = false,
    tooltipContent = <></>,

    legendSwatch = "square",
}: IssuerMarketShareDonutProps) {
    const [internalGroupBy, setInternalGroupBy] = useState(groupBy ?? groupByOptions[0]?.value ?? "network");

    const resolvedGroupBy = groupBy ?? internalGroupBy;
    const handleGroupByChange = (value: string) => {
        setInternalGroupBy(value);
        onGroupByChange?.(value);
    };

    const hasGroupBy =
        Boolean(groupByOptions?.length) &&
        typeof resolvedGroupBy === "string" &&
        dataByGroup &&
        Object.keys(dataByGroup).length > 0;

    const activeSlices: IssuerMarketShareSlice[] = hasGroupBy
        ? (dataByGroup[resolvedGroupBy] ?? [])
        : (slices ?? DEFAULT_SLICES);

    const total = activeSlices.reduce((a, s) => a + s.pct, 0) || 1;

    return (
        <Card className="flex h-full flex-col overflow-hidden rounded-[16px] border-border-subtle py-0 shadow-lg">
            <div className="flex flex-col gap-3 border-b border-white/5 px-5 py-4 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
                <div className="min-w-0 flex-1">
                    <h3 className="text-[17px] font-bold text-white">{title}</h3>
                    {subtitle ? <p className="mt-1 text-[13px] text-white/50">{subtitle}</p> : null}
                </div>
                <div className="flex shrink-0 items-center justify-end gap-2 sm:gap-3">
                    {hasGroupBy ? (
                        <>
                            <span className="whitespace-nowrap text-xs text-white/60">{groupByLabel}</span>
                            <UiSelect
                                options={groupByOptions}
                                value={resolvedGroupBy}
                                onChange={handleGroupByChange}
                                containerClassName="w-[min(100%,148px)]"
                                className="h-[34px] rounded-lg border-white/10 bg-white/[0.03] px-3 text-xs text-white/90"
                            />
                        </>
                    ) : null}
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

            <div className={cn("flex flex-1 gap-6", rows ? "flex-col px-5 py-6 sm:px-6 lg:flex-row lg:items-center lg:justify-between" : "flex-col p-6")}>
                <div className="flex justify-center lg:justify-start">
                    <svg viewBox="0 0 100 100" className="h-[205px] w-[205px]">
                        {activeSlices.length === 0 ? (
                            <text x={50} y={50} textAnchor="middle" fill="rgba(255,255,255,0.35)" fontSize="8">
                                No data
                            </text>
                        ) : (
                            activeSlices.reduce<{ nodes: ReactElement[]; angle: number }>(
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

                                    const outerR = 47;
                                    const innerR = 33;

                                    const p1 = getP(startAngle, outerR);
                                    const p2 = getP(endAngle, outerR);
                                    const p3 = getP(endAngle, innerR);
                                    const p4 = getP(startAngle, innerR);

                                    const largeArc = angle > 180 ? 1 : 0;

                                    const d = isNearlyFull
                                        ? [
                                              // Outer full circle (two 180° arcs)
                                              `M ${50 + outerR} 50`,
                                              `A ${outerR} ${outerR} 0 1 1 ${50 - outerR} 50`,
                                              `A ${outerR} ${outerR} 0 1 1 ${50 + outerR} 50`,
                                              "Z",
                                              // Inner full circle (hole)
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

                                    const sliceKey = hasGroupBy ? `${resolvedGroupBy}-${item.label}` : item.label;

                                    acc.nodes.push(
                                        <path
                                            key={sliceKey}
                                            d={d}
                                            fill={item.color}
                                            stroke="rgba(255,255,255,0.92)"
                                            strokeWidth="0.9"
                                            fillRule={isNearlyFull ? "evenodd" : undefined}
                                            className="transition-opacity"
                                        />,
                                    );

                                    acc.angle = endAngle;
                                    return acc;
                                },
                                { nodes: [], angle: 0 },
                            ).nodes
                        )}
                        <circle cx="50" cy="50" r="32" fill="transparent" stroke="rgba(255,255,255,0.18)" strokeWidth="0.7" />
                    </svg>
                </div>

                <div className="flex min-w-0 flex-1 flex-col justify-center gap-3 lg:max-w-[236px]">
                    {activeSlices.map((item) => (
                        <div key={hasGroupBy ? `${resolvedGroupBy}-${item.label}` : item.label} className="flex items-center justify-between gap-5">
                            <div className="flex min-w-0 items-center gap-2.5">
                                <div
                                    className={cn(
                                        "h-2.5 w-2.5 shrink-0",
                                        legendSwatch === "square" ? "rounded-sm" : "rounded-full",
                                    )}
                                    style={{ backgroundColor: item.color }}
                                />
                                <span className="truncate text-[12px] text-white/80">{item.label}</span>
                            </div>
                            <span className="shrink-0 text-[12px] font-semibold text-white tabular-nums">
                                {item.legendSuffix ?? `${item.pct.toFixed(1)}%`}
                            </span>
                        </div>
                    ))}
                </div>
            </div>
        </Card>
    );
}
