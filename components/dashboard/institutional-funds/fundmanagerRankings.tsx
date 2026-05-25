"use client";

import { useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Select as UiSelect } from "@/components/ui/select";
import { cn } from "@/lib/utils";

export type FundManagerRankingRow = {
    id: number;
    rank: number;
    manager: string;
    subtitle: string;
    initials: string;
    amount: number;
    amountDisplay?: string;
    changePct: number;
    bracket: "$0 - $100k" | "$100k-$1M" | "$1M-$10M" | "$10M+";
};

export type FundManagerRankingsProps = {
    title?: string;
    subtitle?: string;
    rows: FundManagerRankingRow[];
    brackets?: Array<FundManagerRankingRow["bracket"]>;
};

function formatAmount(amount: number): string {
    return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD",
        maximumFractionDigits: 0,
    }).format(amount);
}

function formatChange(value: number): string {
    const abs = Math.abs(value).toFixed(2);
    return `${value >= 0 ? "↑" : "↓"} ${abs}%`;
}

export function FundManagerRankings({
    title = "Fund Manager Rankings",
    subtitle = "By total represented fund value · Market share",
    rows,
    brackets = ["$0 - $100k", "$100k-$1M", "$1M-$10M", "$10M+"],
}: FundManagerRankingsProps) {
    const [activeBracket, setActiveBracket] = useState<FundManagerRankingRow["bracket"]>(brackets[0] ?? "$0 - $100k");
    const [timeRange, setTimeRange] = useState("24h");

    const filteredRows = useMemo(() => {
        return rows.filter((row) => row.bracket === activeBracket);
    }, [activeBracket, rows]);

    return (
        <Card className="flex h-full flex-col overflow-auto rounded-[16px] border-border-subtle py-0 max-h-[650px]">
            <div className="border-b border-white/5 px-5 py-4">
                <div className="flex items-start justify-between gap-4">
                    <div className="flex flex-col gap-1.5">
                        <h3 className="text-[17px] font-bold text-white">{title}</h3>
                        <p className="text-[13px] text-white/50">{subtitle}</p>
                    </div>

                    <UiSelect
                        options={[
                            { value: "24h", label: "Last 24h" },
                            { value: "7d", label: "Last 7d" },
                            { value: "30d", label: "Last 30d" },
                        ]}
                        value={timeRange}
                        onChange={setTimeRange}
                        containerClassName="w-[116px]"
                        className="h-[34px] rounded-lg border-white/10 bg-transparent px-3 text-xs text-white/80 shadow-none"
                    />
                </div>

                <div className="mt-5 flex flex-wrap items-center gap-7 border-b border-white/5">
                    {brackets.map((tab) => {
                        const isActive = activeBracket === tab;
                        return (
                            <button
                                key={tab}
                                type="button"
                                onClick={() => setActiveBracket(tab)}
                                className={cn(
                                    "relative pb-3 text-[14px] font-medium transition-colors",
                                    isActive ? "text-white" : "text-white/50 hover:text-white/75",
                                )}
                            >
                                {tab}
                                {isActive ? <span className="absolute -bottom-px left-0 right-0 h-[2px] rounded-t-full bg-[#4B6BFB]" /> : null}
                            </button>
                        );
                    })}
                </div>
            </div>

            <div className="flex flex-1 flex-col">
                {filteredRows.length ? (
                    filteredRows.map((row, index) => (
                        <div
                            key={row.id}
                            className={cn(
                                "flex items-center justify-between gap-4 px-5 py-4 transition-colors hover:bg-white/[0.02]",
                                index !== filteredRows.length - 1 && "border-b border-white/5",
                            )}
                        >
                            <div className="flex min-w-0 items-center gap-4">
                                <span className="w-8 text-[12px] font-medium text-white/85 tabular-nums">#{row.rank}</span>
                                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/8 ring-1 ring-white/10">
                                    <span className="text-[11px] font-semibold tracking-wider text-[#4B8BFF]">{row.initials}</span>
                                </div>
                                <div className="min-w-0">
                                    <h4 className="truncate text-[14px] font-medium text-white">{row.manager}</h4>
                                    <p className="truncate text-[12px] text-white/50">{row.subtitle}</p>
                                </div>
                            </div>

                            <div className="flex flex-col items-end gap-1">
                                <span className="text-[14px] font-semibold tabular-nums text-white">
                                    {row.amountDisplay ?? formatAmount(row.amount)}
                                </span>
                                <span
                                    className={cn(
                                        "text-[12px] font-medium tabular-nums",
                                        row.changePct >= 0 ? "text-[#4CAF82]" : "text-[#D66565]",
                                    )}
                                >
                                    {formatChange(row.changePct)}
                                </span>
                            </div>
                        </div>
                    ))
                ) : (
                    <div className="flex flex-1 items-center justify-center px-5 py-10 text-sm text-white/45">
                        No managers in this range.
                    </div>
                )}
            </div>
        </Card>
    );
}
