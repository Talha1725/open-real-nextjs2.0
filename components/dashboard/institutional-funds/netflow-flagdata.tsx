"use client";

import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Select as UiSelect } from "@/components/ui/select";

export type NetFlowJurisdictionRow = {
    id: string;
    country: string;
    flag: string;
    fundsDisplay: string;
    barWidthPct: number;
    barColor: string;
    amountDisplay: string;
    percentDisplay: string;
};

export type NetFlowJurisdictionProps = {
    title?: string;
    subtitle?: string;
    summaryAmount?: string;
    summaryLabel?: string;
    summaryChange?: string;
    summaryChangeLabel?: string;
    rows: NetFlowJurisdictionRow[];
    timeOptions?: Array<{ value: string; label: string }>;
};

export function NetFlowFlagData({
    title = "Net Flows by Jurisdiction",
    subtitle = "30-day capital flows - Domicile breakdown",
    summaryAmount = "+$842M Net Inflow",
    summaryLabel = "Trailing 30 days - All jurisdictions",
    summaryChange = "+18.3%",
    summaryChangeLabel = "vs prior 30d",
    rows,
    timeOptions = [{ value: "24h", label: "Last 24h" }],
}: NetFlowJurisdictionProps) {
    const [timeRange, setTimeRange] = useState(timeOptions[0]?.value ?? "24h");

    return (
        <Card className="flex h-full flex-col overflow-hidden rounded-[16px] border-border-subtle py-0">
            <div className="border-b border-white/5 px-5 py-4">
                <div className="flex items-start justify-between gap-4">
                    <div className="flex flex-col gap-1">
                        <h3 className="text-[17px] font-semibold text-white">{title}</h3>
                        <p className="text-[13px] text-white/50">{subtitle}</p>
                    </div>

                    <UiSelect
                        options={timeOptions}
                        value={timeRange}
                        onChange={setTimeRange}
                        containerClassName="w-[116px]"
                        className="h-[34px] rounded-lg border-white/10 bg-transparent px-3 text-xs text-white/80 shadow-none"
                    />
                </div>
            </div>

            <div className="border-b border-white/5 px-4 py-4">
                <div className="flex items-center justify-between gap-4 rounded-2xl border border-white/5 bg-white/[0.02] px-4 py-4">
                    <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#0C2F24] text-[#16C784] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
                            <ArrowUpRight className="h-5 w-5" aria-hidden />
                        </div>

                        <div className="flex flex-col gap-0.5">
                            <span className="text-[16px] font-semibold text-white">{summaryAmount}</span>
                            <span className="text-[13px] text-white/55">{summaryLabel}</span>
                        </div>
                    </div>

                    <div className="text-right">
                        <div className="text-[15px] font-semibold text-[#4CAF82]">{summaryChange}</div>
                        <div className="text-[12px] text-white/55">{summaryChangeLabel}</div>
                    </div>
                </div>
            </div>

            <div className="flex flex-1 flex-col px-4 pb-4">
                <div className="flex flex-col gap-8 pt-2">
                    {rows.map((row) => (
                        <div key={row.id} className="grid grid-cols-[120px_minmax(0,1fr)_74px_54px] items-center gap-3">
                            <div className="flex min-w-0 items-center gap-3">
                                <span className="text-[16px] leading-none">{row.flag}</span>
                                <div className="min-w-0">
                                    <h4 className="truncate text-[14px] font-medium text-white">{row.country}</h4>
                                    <p className="truncate text-[12px] text-white/50">{row.fundsDisplay}</p>
                                </div>
                            </div>

                            <div className="flex h-3 items-center">
                                <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
                                    <span
                                        className="absolute left-0 top-0 h-full rounded-full"
                                        style={{
                                            width: `${Math.max(4, Math.min(100, row.barWidthPct))}%`,
                                            backgroundColor: row.barColor,
                                            boxShadow: "0 0 0 1px rgba(255,255,255,0.03) inset",
                                        }}
                                    />
                                </div>
                            </div>

                            <span className="text-right text-[13px] font-semibold tabular-nums text-[#4CAF82]">
                                {row.amountDisplay}
                            </span>

                            <span className="text-right text-[13px] font-medium tabular-nums text-white/70">
                                {row.percentDisplay}
                            </span>
                        </div>
                    ))}
                </div>
            </div>
        </Card>
    );
}
