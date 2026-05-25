"use client";

import { AlertCircle } from "lucide-react";
import { Card } from "@/components/ui/card";

/** Scale max matches x-axis ($160B). */
const AXIS_MAX_B = 160;

const AXIS_TICKS = [0, 40, 80, 120, 160] as const;

const NETWORKS = [
    { name: "Ethereum", valueB: 142.4, color: "#627EEAD9" },
    { name: "Tron", valueB: 105, color: "#FF6B6BD9" },
    { name: "BNB Chain", valueB: 82, color: "#F3BA2FD9" },
    { name: "Solana", valueB: 14.2, color: "#9945FFD9" },
    { name: "Base", valueB: 8.6, color: "#0095FFD9" },
    { name: "Avalanche", valueB: 4.8, color: "#E84142D9" },
    { name: "Polygon", valueB: 3.2, color: "#8247E5D9" },
];

export type NetworkDistributionBarsProps = {
    rows?: Array<{ name: string; valueB: number; color: string }>;
};

export function NetworkDistributionBars({ rows }: NetworkDistributionBarsProps = {}) {
    const activeRows = rows && rows.length > 0 ? rows : NETWORKS;
    const hasNoData = !rows || rows.length === 0;
    return (
        <Card className="flex h-full flex-col overflow-hidden rounded-[16px] border-border-subtle">
            <div className="flex flex-col gap-1.5 border-b border-white/5  ">
                <div className="flex items-start justify-between gap-3 px-6 py-4">
                    <div>

                        <h3 className="text-lg font-semibold text-white">Issuer Market Share</h3>
                        <p className="text-sm text-white/50">
                            Stablecoin supply distributed across blockchain networks (USD Billions)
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

                        className="grid w-full gap-x-3 gap-y-3"
                        style={{ gridTemplateColumns: "auto minmax(0,1fr)" }}
                    >
                        {activeRows.map((row) => {
                            const pct = Math.min(100, (row.valueB / AXIS_MAX_B) * 100);
                            return (
                                <div key={row.name} className="contents">

                                    <div className="flex items-center justify-end pr-1 text-right text-xs font-medium text-white/90">
                                        {row.name}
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
                                        <span className="shrink-0 text-[12px] tabular-nums text-white/55">
                                            ${row.valueB.toFixed(1)}B
                                        </span>
                                    </div>
                                </div>
                            );
                        })}

                        <div className="contents">
                            <div className="h-0 overflow-hidden" aria-hidden />
                            <div className="mt-3 flex min-w-0 justify-between text-[11px] font-medium tabular-nums text-white/40">
                                {AXIS_TICKS.map((t) => (
                                    <span key={t}>${t}B</span>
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
