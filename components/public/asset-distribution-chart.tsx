"use client";

import type { ReactElement } from "react";
import { Card } from "@/components/ui/card";
import type { AssetDistributionChartProps, DistributionItem } from "@/types/overview";

function parseTotalValueToMillions(value?: string): number {
    if (!value) return 0;
    const numeric = Number(value.replace(/[^0-9.]/g, ""));
    if (!Number.isFinite(numeric)) return 0;
    if (value.includes("T")) return numeric * 1_000_000;
    if (value.includes("B")) return numeric * 1_000;
    if (value.includes("M")) return numeric;
    return numeric / 1_000_000;
}

function formatLegendValue(value: number): string {
    return `$${value.toFixed(1)}M`;
}

function formatFooterValue(totalInMillions: number): string {
    return `$${(totalInMillions / 1000).toFixed(1)}B`;
}

export function AssetDistributionChart({
    title = "Asset Value Distribution",
    subtitle = "Current market distribution",
    data,
    totalValue,
}: AssetDistributionChartProps) {
    const chartData = data?.length
        ? data.map((item) => ({
              label: item.label,
              value: Math.max(0, Number(item.value ?? 0)),
              color: item.color,
              valueDisplay: item.valueDisplay,
          }))
        : [];

    const resolvedTotalValue = chartData.length
        ? chartData.reduce((acc, curr) => acc + curr.value, 0)
        : parseTotalValueToMillions(totalValue);

    return (
        <Card className=" border-border-subtle rounded-[16px] flex flex-col h-full overflow-hidden bg-surface">
            <div className="p-4 pb-4 border-b border-white/5">
                <div className="flex flex-col gap-1">
                    <h3 className="text-[17px] font-bold" style={{ color: "var(--tenant-text-primary, #FFFFFF)" }}>
                        {title}
                    </h3>
                    <p className="text-[13px]" style={{ color: "var(--tenant-text-muted, rgba(255,255,255,0.50))" }}>
                        {subtitle}
                    </p>
                </div>
            </div>

            <div className="flex flex-1 flex-col p-4">
                <div className="mb-4 flex items-center justify-center py-2">
                    <svg viewBox="0 0 100 100" className="h-[200px] w-[200px] drop-shadow-xl">
                        {chartData.length === 0 ? (
                            <circle
                                cx="50"
                                cy="50"
                                r="18"
                                fill="none"
                                stroke="rgba(255,255,255,0.15)"
                                strokeWidth="1.5"
                                strokeDasharray="3 3"
                            />
                        ) : (
                            chartData.reduce<{ nodes: ReactElement[]; angle: number }>(
                                (acc, item) => {
                                    const angle = resolvedTotalValue > 0 ? (item.value / resolvedTotalValue) * 360 : 0;
                                    const startAngle = acc.angle;
                                    const endAngle = acc.angle + angle;

                                    const getPoint = (a: number, r: number) => {
                                        const rad = ((a - 90) * Math.PI) / 180.0;
                                        return { x: 50 + r * Math.cos(rad), y: 50 + r * Math.sin(rad) };
                                    };

                                    const outerR = 48;
                                    const innerR = 30;
                                    const p1 = getPoint(startAngle, outerR);
                                    const p2 = getPoint(endAngle, outerR);
                                    const p3 = getPoint(endAngle, innerR);
                                    const p4 = getPoint(startAngle, innerR);
                                    const largeArc = angle > 180 ? 1 : 0;

                                    const d = [
                                        `M ${p1.x} ${p1.y}`,
                                        `A ${outerR} ${outerR} 0 ${largeArc} 1 ${p2.x} ${p2.y}`,
                                        `L ${p3.x} ${p3.y}`,
                                        `A ${innerR} ${innerR} 0 ${largeArc} 0 ${p4.x} ${p4.y}`,
                                        "Z",
                                    ].join(" ");

                                    acc.nodes.push(
                                        <path
                                            key={item.label}
                                            d={d}
                                            fill={item.color}
                                            stroke="white"
                                            strokeWidth="0.8"
                                            className="cursor-pointer transition-opacity hover:opacity-90"
                                        />,
                                    );

                                    acc.angle = endAngle;
                                    return acc;
                                },
                                { nodes: [], angle: 0 },
                            ).nodes
                        )}
                    </svg>
                </div>

                <div className="mt-auto flex flex-col gap-4">
                    {chartData.length === 0 ? (
                        <div className="py-6 text-center text-[13px] text-white/45">
                            No asset distribution data available from the public market API.
                        </div>
                    ) : (
                        chartData.map((item) => (
                            <div key={item.label} className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <div className="h-3 w-3 rounded-full" style={{ backgroundColor: item.color }} />
                                    <span className="text-[13px] text-white/90">{item.label}</span>
                                </div>
                                <span className="text-[13px] font-medium text-white/95">
                                    {item.valueDisplay ?? formatLegendValue(item.value)}
                                </span>
                            </div>
                        ))
                    )}
                </div>

                <div className="mt-5 py-5 border-t border-white/10 flex items-center justify-between">
                    <span className="text-[13px] text-white/60">Total Value Locked</span>
                    <span className="text-[14px] font-bold text-white tracking-wide">
                        {totalValue ?? formatFooterValue(resolvedTotalValue)}
                    </span>
                </div>
            </div>
        </Card>
    );
}
