"use client";

import { Info } from "lucide-react";
import { Tooltip } from "@heroui/react";
import { Card } from "@/components/ui/card";
import { stablecoinBarColor } from "./chart-colors";

type Row = {
    name: string;
    ticker: string;
    valueLabel: string;
    sharePct: number;
};

const ROWS: Row[] = [
    { name: "Tether USD", ticker: "USDT", valueLabel: "$142.80B", sharePct: 47.7 },
    { name: "USD Coin", ticker: "USDC", valueLabel: "$56.20B", sharePct: 18.7 },
    { name: "Ethena USDe", ticker: "USDe", valueLabel: "$8.20B", sharePct: 7.4 },
    { name: "USDS (Sky)", ticker: "USDS", valueLabel: "$5.40B", sharePct: 5.8 },
    { name: "First Digital USD", ticker: "FDUSD", valueLabel: "$3.18B", sharePct: 3.4 },
];

export type TopStablecoinsByValueProps = {
    rows?: Row[];
};

export function TopStablecoinsByValue({ rows }: TopStablecoinsByValueProps = {}) {
    const activeRows = rows && rows.length > 0 ? rows : ROWS;
    const maxShare = Math.max(...activeRows.map((r) => r.sharePct), 1);

    return (
        <Card className="flex h-full flex-col overflow-hidden rounded-[16px] border-border-subtle">
            <div className="flex flex-col gap-1.5 border-b border-white/5  ">
                <div className="flex items-start justify-between  px-6 py-4">
                    <div>
                        <h3 className="text-[17px] font-bold text-white">Top Stablecoins by Market Value</h3>
                        <p className="text-[13px] text-white/50">Ranked by total circulating market capitalization</p>
                    </div>
                    <Tooltip
                        content={
                            <div className="max-w-[220px] rounded-lg border border-border-subtle bg-card-tertiary px-2 py-2 text-sm leading-5 text-white">
                                Face-value rankings for informational purposes only; not investment advice.
                            </div>
                        }
                    >
                        <button
                            type="button"
                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-txt-light-grey transition-colors hover:text-white"
                            aria-label="More about this chart"
                        >
                            <Info size={16} />
                        </button>
                    </Tooltip>
                </div>
            </div>

            <div className="flex flex-1 flex-col gap-5 px-5 py-4">
                {activeRows.map((row, index) => {
                    const barPct = (row.sharePct / maxShare) * 100;
                    const fill = stablecoinBarColor(index);
                    return (
                        <div key={row.ticker} className="flex flex-col gap-2">
                            <div className="flex flex-wrap items-baseline justify-between gap-2">
                                <div className="min-w-0">
                                    <span className="text-[13px] font-semibold text-white">
                                        #{index + 1} {row.name}
                                    </span>
                                    <span className="ml-2 text-[12px] text-white/45">{row.ticker}</span>
                                </div>
                                <div className="text-right">
                                    <span className="text-[13px] font-medium text-white/95">{row.valueLabel}</span>
                                    <span className="ml-2 text-[12px] font-medium" style={{ color: fill }}>
                                        {row.sharePct.toFixed(1)}%
                                    </span>
                                </div>
                            </div>
                            <div className="h-1 w-full overflow-hidden rounded-full bg-white/[0.06]">
                                <div
                                    className="h-full rounded-full"
                                    style={{ width: `${barPct}%`, backgroundColor: fill }}
                                />
                            </div>
                        </div>
                    );
                })}
            </div>
        </Card>
    );
}
