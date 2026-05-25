 "use client";

import React, { useMemo } from "react";
import { Card } from "@/components/ui/card";

type DistributionRow = {
    label: string;
    valuePct: number;
    color: string;
};

const DEFAULT_ROWS: DistributionRow[] = [
    { label: "USD0", valuePct: 18.4, color: "#C47A2A" },
    { label: "USD0", valuePct: 8.2, color: "#4FB281" },
    { label: "AUSD", valuePct: 7.84, color: "#C96AA3" },
    { label: "FRAX", valuePct: 5.1, color: "#6D28D9" },
    { label: "Base", valuePct: 4.95, color: "#4FA0D9" },
    { label: "Avalanche", valuePct: 6.2, color: "#86A5D6" },
    { label: "Polygon", valuePct: 4.2, color: "#CBB22C" },
];

const AXIS_TICKS = [0, 5, 10, 15, 20];

function formatPct(value: number) {
    // Keep up to 2 decimals when needed, but avoid trailing zeros.
    const s = value.toFixed(2).replace(/\.?0+$/, "");
    return `${s}%`;
}

export function NetworkDistribution({
    rows = DEFAULT_ROWS,
}: {
    rows?: DistributionRow[];
}) {
    const maxTick = AXIS_TICKS[AXIS_TICKS.length - 1] ?? 0;
    const maxValue = useMemo(() => {
        const max = rows.reduce((acc, r) => Math.max(acc, r.valuePct), 0);
        return Math.max(max, maxTick);
    }, [rows, maxTick]);

    return (
        <Card className="h-full border border-border-subtle rounded-[20px] flex flex-col overflow-hidden w-full shadow-2xl">
            <div className="px-6 py-5 border-b border-white/6">
                <h3 className="text-[19px] font-semibold text-white tracking-wide">Network Distribution</h3>
                <p className="mt-1 text-[13.5px] text-white/50 font-medium">
                    Annualised yield rates across yield-generating stablecoin instruments
                </p>
            </div>

            <div className="px-6 py-6 flex flex-col gap-4">
                {rows.map((row, idx) => {
                    const widthPct = maxValue > 0 ? Math.min(100, (row.valuePct / maxValue) * 100) : 0;

                    return (
                        <div key={`${row.label}-${idx}`} className=" items-center gap-5">

                            <div className="flex items-center gap-4 min-w-0">
                            <div className="text-[13.5px] min-w-[70px] text-white/65 font-medium truncate">{row.label}</div>

                                <div className="h-5 flex-1 rounded-r-md overflow-hidden">
                                    <div
                                        className="h-full rounded-r-md"
                                        style={{
                                            width: `${widthPct}%`,
                                            backgroundColor: row.color,
                                            boxShadow: "0 10px 30px rgba(0,0,0,0.25)",
                                        }}
                                    />
                                </div>

                                <span className="w-[56px] text-[13.5px] text-white/75 font-medium tabular-nums text-left">
                                    {formatPct(row.valuePct)}
                                </span>
                            </div>
                        </div>
                    );
                })}

                <div className=" pt-3 border-t border-white/6">
                    <div className="grid grid-cols-[96px,1fr] items-end gap-5">
                        <div />
                        <div className="flex items-center justify-between text-[11.5px] text-white/35 font-medium tabular-nums pr-[56px]">
                            {AXIS_TICKS.map((t) => (
                                <span key={t}>{t}%</span>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </Card>
    );
}

