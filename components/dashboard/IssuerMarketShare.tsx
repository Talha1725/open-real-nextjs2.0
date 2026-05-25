"use client";

import React, { useMemo } from "react";
import { Card } from "@/components/ui/card";

type NetworkShare = {
    label: string;
    valueBillions: number;
    color: string;
};

const DEFAULT_DATA: NetworkShare[] = [
    { label: "Ethereum", valueBillions: 142.4, color: "#5B6EE1" },
    { label: "Tron", valueBillions: 74.2, color: "#D85A5A" },
    { label: "BNB Chain", valueBillions: 18.8, color: "#D7B12D" },
    { label: "Solana", valueBillions: 14.2, color: "#7C3AED" },
    { label: "Base", valueBillions: 8.6, color: "#3B82F6" },
    { label: "Avalanche", valueBillions: 4.8, color: "#EF4444" },
    { label: "Polygon", valueBillions: 3.2, color: "#6D28D9" },
];

function formatBillions(value: number) {
    return `$${value.toFixed(1)}B`;
}

const AXIS_TICKS = [0, 40, 80, 120, 160];

export function IssuerMarketShare({
    data = DEFAULT_DATA,
}: {
    data?: NetworkShare[];
}) {
    const maxTick = AXIS_TICKS[AXIS_TICKS.length - 1] ?? 0;
    const maxData = useMemo(() => {
        const max = data.reduce((acc, item) => Math.max(acc, item.valueBillions), 0);
        return Math.max(max, maxTick);
    }, [data, maxTick]);

    return (
        <Card className="h-full border border-border-subtle rounded-[20px] flex flex-col overflow-hidden w-full shadow-2xl">
            <div className="px-6 py-5 border-b border-white/6">
                <h3 className="text-[19px] font-semibold text-white tracking-wide">Issuer Market Share</h3>
                <p className="mt-1 text-[13.5px] text-white/50 font-medium">
                    Stablecoin supply distributed across blockchain networks (USD Billions)
                </p>
            </div>

            <div className="px-6 py-6 flex flex-col gap-4">
                {data.map((row) => {
                    const widthPct = maxData > 0 ? Math.min(100, (row.valueBillions / maxData) * 100) : 0;

                    return (
                        <div key={row.label} className=" gap-5">


                            <div className="flex items-center gap-4 min-w-0">
                                <span className="text-[13.5px] min-w-[70px] text-white/65 font-medium truncate">
                                    {row.label}
                                </span>
                                <div className="h-5 flex-1 rounded-r-md  overflow-hidden">
                                    <div
                                        className="h-full rounded-r-md"
                                        style={{
                                            width: `${widthPct}%`,
                                            backgroundColor: row.color,
                                            boxShadow: "0 10px 30px rgba(0,0,0,0.25)",
                                        }}
                                    />
                                </div>
                                <div className=" text-[13.5px] text-white/80 font-medium tabular-nums text-right">
                                    {formatBillions(row.valueBillions)}
                                </div>
                            </div>
                        </div>
                    );
                })}

                <div className=" pt-3 border-t border-white/6">
                    <div className="grid grid-cols-[96px,1fr] items-end gap-5">
                        <div />
                        <div className="flex items-center justify-between text-[11.5px] text-white/35 font-medium tabular-nums pr-[72px]">
                            {AXIS_TICKS.map((t) => (
                                <span key={t}>${t}B</span>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </Card>
    );
}

