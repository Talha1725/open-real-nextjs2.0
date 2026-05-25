"use client";

import { useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Select as UiSelect } from "@/components/ui/select";
import { cn } from "@/lib/utils";

export type CreditLatestTransaction = {
    id: number;
    title: string;
    network: string;
    type: string;
    amount: number;
    time: string;
    bracket: "$0 - $100k" | "$100k-$1M" | "$1M-$10M" | "$10M+";
};

export type LatestTransactionsProps = {
    title?: string;
    subtitle?: string;
    rows: CreditLatestTransaction[];
    brackets?: Array<CreditLatestTransaction["bracket"]>;
};

function formatAmount(amount: number): string {
    return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD",
        maximumFractionDigits: 0,
    }).format(amount);
}

export function LatestTransactions({
    title = "Latest Transactions",
    subtitle = "Recent market activity",
    rows,
    brackets = ["$0 - $100k", "$100k-$1M", "$1M-$10M", "$10M+"],
}: LatestTransactionsProps) {
    const [activeBracket, setActiveBracket] = useState<CreditLatestTransaction["bracket"]>(brackets[1] ?? brackets[0] ?? "$100k-$1M");
    const [timeRange, setTimeRange] = useState("24h");
    const filteredRows = useMemo(() => {
        return rows.filter((row) => row.bracket === activeBracket);
    }, [activeBracket, rows]);

    return (
        <Card className="flex h-full flex-col overflow-hidden rounded-[16px] border-border-subtle py-0">
            <div className="border-b border-white/5 px-5 py-4">
                <div className="flex items-start justify-between gap-4">
                    <div className="flex flex-col gap-1">
                        <h3 className="text-[17px] font-semibold text-white">{title}</h3>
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
                                {isActive ? (
                                    <span className="absolute -bottom-px left-0 right-0 h-[2px] rounded-t-full bg-[#4B6BFB]" />
                                ) : null}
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
                                "flex items-center justify-between px-5 py-4 transition-colors hover:bg-white/2",
                                index !== filteredRows.length - 1 && "border-b border-white/5",
                            )}
                        >
                            <div className="flex min-w-0 flex-col gap-1">
                                <h4 className="truncate text-[14px] font-medium text-white">{row.title}</h4>
                                <div className="flex items-center gap-2 text-[12px] text-white/50">
                                    <span className="inline-flex items-center rounded-full bg-white/6 px-2 py-0.5 text-white/70">
                                        {row.network}
                                    </span>
                                    <span>&bull;</span>
                                    <span>{row.type}</span>
                                </div>
                            </div>

                            <div className="flex flex-col items-end gap-1">
                                <span className="text-[14px] font-semibold text-white">{formatAmount(row.amount)}</span>
                                <span className="text-[12px] text-white/50">{row.time}</span>
                            </div>
                        </div>
                    ))
                ) : (
                    <div className="flex flex-1 items-center justify-center px-5 py-10 text-sm text-white/45">
                        No transactions in this range.
                    </div>
                )}
            </div>
        </Card>
    );
}
