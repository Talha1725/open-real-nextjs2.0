"use client";

import { AlertCircle } from "lucide-react";
import { Card } from "@/components/ui/card";

const AXIS_MAX_PCT = 20;

const AXIS_TICKS = [0, 5, 10, 15, 20] as const;

const ROWS = [
    { label: "USD0", pct: 18.4, color: "#FB923CD9" },
    { label: "USD0", pct: 8.2, color: "#34D399D9" },
    { label: "AUSD", pct: 7.84, color: "#F472B6D9" },
    { label: "FRAX", pct: 5.1, color: "#9945FFD9" },
    { label: "Base", pct: 4.95, color: "#38BDF8D9" },
    { label: "Avalanche", pct: 6.2, color: "#93C5FDD9" },
    { label: "Polygon", pct: 4.2, color: "#FCD34DD9" },
];

function formatYieldPct(p: number): string {
    return `${parseFloat(p.toFixed(2))}%`;
}

export type YieldRatesByNetworkProps = {
    rows?: Array<{ label: string; pct: number; color: string }>;
};

export function YieldRatesByNetwork({ rows }: YieldRatesByNetworkProps = {}) {
    const activeRows = rows && rows.length > 0 ? rows : ROWS;
    const hasNoData = !rows || rows.length === 0;
    return (
        <Card className="flex h-full flex-col overflow-hidden rounded-[16px] border-border-subtle">
            <div className="flex flex-col gap-1.5 border-b border-white/5  ">
                <div className="flex items-start justify-between gap-3 px-6 py-4">
                    <div>

                        <h3 className="text-lg font-semibold text-white">Network Distribution</h3>
                        <p className="text-sm text-white/50">
                            Annualised yield rates across yield-generating stablecoin instruments
                        </p>
                    </div>
                </div>
            </div>

            <div className="flex flex-1 flex-col px-5 py-4">
                {hasNoData ? (
                    <div className="flex min-h-[240px] flex-1 flex-col items-center justify-center rounded-[16px] border border-white/5 bg-card/40 px-6 text-center text-white/55">
                        <AlertCircle className="mb-3 h-8 w-8 text-white/30" />
                        <p className="text-sm font-medium text-white/80">No data available for this period</p>
                        <p className="mt-1 text-xs text-white/45">Try a different time range or filter set.</p>
                    </div>
                ) : (
                <div>
                    <div

                        className="grid w-full gap-x-2 gap-y-3"
                        style={{ gridTemplateColumns: "auto minmax(0,1fr)" }}
                    >
                        {activeRows.map((row, i) => {
                            const pct = Math.min(100, (row.pct / AXIS_MAX_PCT) * 100);
                            const pctLabel = formatYieldPct(row.pct);
                            return (
                                <div key={`${row.label}-${i}`} className="contents">

                                    <div className="flex items-center justify-end pr-1 text-right text-xs font-medium text-white/90">
                                        {row.label}
                                    </div>
                                    <div className="flex min-w-0 w-full items-center gap-2">
                                        <div

                                            className="flex h-[18px] shrink-0 items-stretch"
                                            style={{
                                                width: `${pct}%`,
                                                minWidth: pct > 0 ? 3 : 0,
                                            }}
                                        >
                                            <div
                                                className="h-full w-full rounded-r-sm"
                                                style={{ backgroundColor: row.color }}
                                            />
                                        </div>
                                        <span className="shrink-0 text-xs tabular-nums text-white/55">{pctLabel}</span>
                                    </div>
                                </div>
                            );
                        })}

                        <div className="contents">
                            <div className="h-0 overflow-hidden" aria-hidden />
                            <div className="mt-3 flex min-w-0 justify-between text-[11px] font-medium tabular-nums text-white/40">
                                {AXIS_TICKS.map((t) => (
                                    <span key={t}>{t}%</span>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
                )}
            </div>
        </Card>
    );
}
