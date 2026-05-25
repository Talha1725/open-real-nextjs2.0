"use client";

import type { ReactElement } from "react";
import { Card } from "@/components/ui/card";
import type { AssetDistributionChartProps } from "@/types/overview";

const DEFAULT_DISTRIBUTION = [
    { label: "Money Market", value: 16.2, color: "#8b5cf6", valueDisplay: "16.2%" },
    { label: "Private Credit", value: 1.3, color: "#10b981", valueDisplay: "1.3%" },
    { label: "Gov. Securities", value: 22.8, color: "#f59e0b", valueDisplay: "22.8%" },
    { label: "Real Estate", value: 18.1, color: "#3b82f6", valueDisplay: "18.1%" },
    { label: "Diversified Income", value: 2.1, color: "#ec4899", valueDisplay: "2.1%" },
    { label: "Structured Products", value: 14.5, color: "#8b5cf6", valueDisplay: "14.5%" },
];

function formatLegendValue(value: number): string {
    return Number.isInteger(value) ? `${value}%` : `${value.toFixed(1).replace(/\.0$/, "")}%`;
}

function formatFooterValue(total: number): string {
    if (total <= 100) return `${total.toFixed(1)}%`;
    return `$${(total / 1000).toFixed(1)}B`;
}

export function AssetDistributionChart({
    title = "Fund Value by Strategy",
    subtitle = "Distribution of $18.4B across fund categories",
    data = DEFAULT_DISTRIBUTION,
    totalValue = "$14.0B",
}: AssetDistributionChartProps) {
    const chartData = data.length ? data : DEFAULT_DISTRIBUTION;
    const total = chartData.reduce((acc, curr) => acc + curr.value, 0);
    const footerValue = totalValue ?? formatFooterValue(total);

    return (
        <Card className="flex h-full flex-col overflow-hidden rounded-[16px] border-border-subtle">
            <div className="border-b border-white/5 p-5 pb-4">
                <div className="flex flex-col gap-1.5">
                    <h3 className="text-[17px] font-bold text-white">{title}</h3>
                    <p className="text-[13px] text-white/50">{subtitle}</p>
                </div>
            </div>

            <div className="flex flex-1 flex-col p-6">
                <div className="mb-6 flex items-center justify-center py-2">
                    <svg viewBox="0 0 100 100" className="h-[200px] w-[200px] drop-shadow-xl">
                        {chartData.reduce<{ nodes: ReactElement[]; angle: number }>(
                            (acc, item) => {
                                const angle = (item.value / total) * 360;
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
                        ).nodes}
                    </svg>
                </div>

                <div className="mt-auto flex flex-col gap-4">
                    {chartData.map((item) => (
                        <div key={item.label} className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                                <div className="h-3 w-3 rounded-full" style={{ backgroundColor: item.color }} />
                                <span className="text-[13px] text-white/90">{item.label}</span>
                            </div>
                            <span className="text-[13px] font-medium text-white/95">
                                {item.valueDisplay ?? formatLegendValue(item.value)}
                            </span>
                        </div>
                    ))}
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-5">
                    <span className="text-[13px] text-white/60">Total Value Locked</span>
                    <span className="text-[14px] font-bold tracking-wide text-white">{footerValue}</span>
                </div>
            </div>
        </Card>
    );
}
