"use client";

import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { Card } from "../ui/card";

export type TopMarketValueRow = {
    rank: string | number;
    name: string;
    symbol: string;
    value: string;
    percentage?: string;
    progress: number;
    color: string;
};

export function TopMarketValue({ data = [] }: { data?: TopMarketValueRow[] }) {
    return (
        <Card className=" h-full border border-border-subtle rounded-[20px] flex flex-col font-sans overflow-hidden w-full shadow-2xl">
            {/* Header section with bottom border spanning full width */}
            <div className="px-6 pb-[22px] flex flex-col md:flex-row md:items-center justify-between border-b border-white/[0.05] gap-4">
                <div className="flex flex-col gap-1.5">
                    <h2 className="text-[19px] font-semibold text-white tracking-wide">Top Stablecoins by Market Value</h2>
                    <p className="text-[14px] text-[#A0A4B0] font-medium">Ranked by total circulating market Valueitalization</p>
                </div>
                <div>
                    <button className="flex items-center gap-3 px-3.5 py-2 border border-white/[0.08] rounded-[10px] text-[13px] text-white/90 hover:bg-white/[0.06] transition-colors bg-[#18191E] shadow-sm font-medium">
                        Distributed <ChevronDown className="w-[16px] h-[16px] text-[#787B85]" strokeWidth={2.5} />
                    </button>
                </div>
            </div>

            {/* List items section */}
            <div className="px-6 py-[26px] pb-8 flex flex-col gap-[30px]">
                {data.length > 0 ? (
                    data.map((item, idx) => (
                        <div key={idx} className="flex flex-col gap-3">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-[14px]">
                                    <span className="text-[#656974] text-[15.5px] font-medium w-[22px] shrink-0 font-mono">{item.rank}</span>
                                    <div className="flex items-baseline gap-2">
                                        <span className="text-white font-semibold text-[15.5px] tracking-wide">{item.name}</span>
                                        <span className="text-[#656974] text-[13px] font-bold">{item.symbol}</span>
                                    </div>
                                </div>
                                <div className="flex items-baseline gap-2">
                                    <span className="text-white font-bold text-[15.5px] tracking-wide">{item.value}</span>
                                    <span className="text-[#656974] text-[13px] font-bold">{item.percentage}</span>
                                </div>
                            </div>

                            {/* Progress bar container: aligned under the name (skipping rank width) */}
                            <div className="w-full flex">
                                <div className="w-[36px] shrink-0" /> {/* Spacer roughly matching w-[22px] + gap-[14px] */}
                                <div className="h-[4.5px] w-full bg-[#1A1C21] rounded-full overflow-hidden shadow-inner">
                                    <div
                                        className={cn("h-full rounded-full transition-all duration-500 ease-in-out", item.color)}
                                        style={{ width: `${item.progress}%` }}
                                    />
                                </div>
                            </div>
                        </div>
                    ))
                ) : (
                    <div className="py-10 text-center text-[14px] text-white/40">No market data available</div>
                )}
            </div>
        </Card>
    );
}
