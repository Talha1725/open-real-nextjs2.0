"use client";

import { Card } from "@/components/ui/card";
import type { ReactElement } from "react";

const DUMMY_DISTRIBUTION = [
    { label: "USDT", value: 55.8, color: "#34d399" },
    { label: "USDC", value: 21.9, color: "#60a5fa" },
    { label: "USDe", value: 3.2, color: "#f59e0b" },
    { label: "USDS", value: 2.1, color: "#a78bfa" },
    { label: "FDUSD", value: 1.2, color: "#fbbf24" },
    { label: "Others", value: 15.8, color: "#9ca3af" },
];

export function MarketShareDonut() {
    const totalValue = DUMMY_DISTRIBUTION.reduce(
        (acc, curr) => acc + curr.value,
        0
    );

    return (
        <Card className="border-border-subtle rounded-[16px] flex flex-col h-full overflow-hidden ">
            {/* Header */}
            <div className="p-5 pb-4 border-b border-white/5">
                <h3 className="text-[17px] font-bold text-white">
                    Issuer Market Share
                </h3>
                <p className="text-[13px] text-white/50">
                    Issuer concentration as % of total stablecoin supply
                </p>
            </div>

            <div className="p-6 flex flex-col lg:flex-row  gap-x-10">
                {/* Donut */}
                <div className="flex justify-center items-center py-2 mb-6 w-full">
                    <svg viewBox="0 0 100 100" className="w-[200px] h-[200px] drop-shadow-xl">
                        {DUMMY_DISTRIBUTION.reduce<{ nodes: ReactElement[]; angle: number }>(
                            (acc, item) => {
                                const angle = (item.value / totalValue) * 360;
                                const startAngle = acc.angle;
                                const endAngle = acc.angle + angle;

                                const getP = (a: number, r: number) => {
                                    const rad = ((a - 90) * Math.PI) / 180;
                                    return {
                                        x: 50 + r * Math.cos(rad),
                                        y: 50 + r * Math.sin(rad),
                                    };
                                };

                                const outerR = 48;
                                const innerR = 30;

                                const p1 = getP(startAngle, outerR);
                                const p2 = getP(endAngle, outerR);
                                const p3 = getP(endAngle, innerR);
                                const p4 = getP(startAngle, innerR);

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
                                        strokeWidth="0.6"
                                        className="hover:opacity-90 transition-opacity cursor-pointer"
                                    />
                                );

                                acc.angle = endAngle;
                                return acc;
                            },
                            { nodes: [], angle: 0 }
                        ).nodes}
                    </svg>
                </div>

                {/* Legend */}
                <div className="flex flex-col gap-4 mt-auto lg:mt-0 w-full">
                    {DUMMY_DISTRIBUTION.map((item) => (
                        <div
                            key={item.label}
                            className="flex items-center justify-between"
                        >
                            <div className="flex items-center gap-3">
                                <div
                                    className="w-3 h-3 rounded-full"
                                    style={{ backgroundColor: item.color }}
                                />
                                <span className="text-[13px] text-white/90">
                                    {item.label}
                                </span>
                            </div>

                            <span className="text-[13px] font-medium text-white/95">
                                {item.value}%
                            </span>
                        </div>
                    ))}
                </div>

                
            </div>
        </Card>
    );
}