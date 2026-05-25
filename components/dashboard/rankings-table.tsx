"use client";
import Image from "next/image";
import { useState, useMemo } from "react";
import { Card } from "@/components/ui/card";
import { RankingsTableProps } from "@/types/overview";
import { Select as UiSelect } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";

const TABS = ["Networks", "Managers", "Platforms", "Asset Classes"];

type LeagueTrendDir = "up" | "down";

type LeagueRow = {
    id: number;
    network: string;
    count: string;
    value: number;
    trend30D: string;
    trend30DDir: LeagueTrendDir;
    share: number;
    shareDir: LeagueTrendDir;
};

type LeagueRowComputed = LeagueRow & {
    processedValue: number;
    processedShare: number;
};

type LeagueRowView = Omit<LeagueRowComputed, "value"> & {
    rank: string;
    value: string;
    share: number;
};

const NetworkIcon = () => (
    <Image src="/assets/icons/ether.svg" alt="Network" width={20} height={20} />
);

export function RankingsTable({ leaguesData = {} }: RankingsTableProps) {
    const [activeTab, setActiveTab] = useState("Networks");
    const [filter, setFilter] = useState("distributed");

    const displayData = useMemo<LeagueRowView[]>(() => {
        const baseData = leaguesData[activeTab as (typeof TABS)[number]] ?? leaguesData["Networks"] ?? [];
        
        let multiplier = 1;
        if (filter === "issued") multiplier = 0.8;
        if (filter === "outstanding") multiplier = 0.45;

        // Apply dummy calculations to make view responsive to filters naturally
        const mapped = baseData.map((item) => ({
            ...item,
            processedValue: item.value * multiplier,
            processedShare: Math.round(item.share * multiplier)
        })).sort((a, b) => b.processedValue - a.processedValue);

        return mapped.map((item, idx) => ({
            ...item,
            rank: `#${idx + 1}`,
            value: `$${item.processedValue.toFixed(1)}B`,
            share: item.processedShare
        }));
    }, [activeTab, filter, leaguesData]);

    return (
        <Card className=" border-border-subtle flex flex-col h-full rounded-[16px] overflow-hidden">
            {/* Header */}
            <div className="p-4 pb-0">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div className="flex flex-col gap-1.5">
                        <h3 className="text-[17px] font-bold text-white">OpenReal League Table</h3>
                        <p className="text-[13px] text-white/50">Largest asset segments by represented value</p>
                    </div>
                    
                    <UiSelect
                        options={[
                            { value: "distributed", label: "Distributed" },
                            { value: "issued", label: "Issued" },
                            { value: "outstanding", label: "Outstanding" },
                        ]}
                        value={filter}
                        onChange={setFilter}
                        containerClassName="w-auto"
                        className="h-[34px] text-xs bg-transparent border-white/10 text-white/80 hover:text-white rounded-lg px-3 min-w-[120px] transition-colors"
                    />
                </div>

                {/* Tabs */}
                <div className="flex items-center gap-7 mt-6 border-b border-white/5">
                    {TABS.map((tab) => {
                        const isActive = activeTab === tab;
                        return (
                            <button
                                key={tab}
                                onClick={() => setActiveTab(tab)}
                                className={cn(
                                    "pb-3 text-[14px] font-medium cursor-pointer transition-colors relative",
                                    isActive ? "text-white" : "text-white/50 hover:text-white/70"
                                )}
                            >
                                {tab}
                                {isActive && (
                                    <div className="absolute -bottom-px left-0 right-0 h-[2px] bg-[#4B6BFB] rounded-t-full" />
                                )}
                            </button>
                        );
                    })}
                </div>
            </div>

            <div className="flex-1 overflow-x-auto custom-scrollbar">
                <Table className="min-w-[800px]">
                    <TableHeader className="border-none">
                        <TableRow className="hover:bg-transparent border-none">
                            <TableHead className="py-4 px-6 text-[13px] font-normal text-white/50 h-auto w-12">#</TableHead>
                            <TableHead className="py-4 px-4 text-[13px] font-normal text-white/50 h-auto">{activeTab} &uarr;&darr;</TableHead>
                            <TableHead className="py-4 px-4 text-[13px] font-normal text-white/50 h-auto">Count &uarr;&darr;</TableHead>
                            <TableHead className="py-4 px-4 text-[13px] font-normal text-white/50 h-auto">Total Value &uarr;&darr;</TableHead>
                            <TableHead className="py-4 px-4 text-[13px] font-normal text-white/50 h-auto">30D &uarr;&darr;</TableHead>
                            <TableHead className="py-4 px-6 text-[13px] font-normal text-white/50 h-auto">Share &uarr;&darr;</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {displayData.length > 0 ? (
                            displayData.map((item) => (
                                <TableRow key={item.id} className="border-b border-white/5 hover:bg-white/[0.02] transition-colors group">
                                    <TableCell className="py-[18px] px-6 text-[13.5px] text-white/70">{item.rank}</TableCell>
                                    <TableCell className="py-[18px] px-4">
                                        <div className="flex items-center gap-3">
                                            <NetworkIcon />
                                            <span className="text-[13.5px] text-white font-medium">{item.network}</span>
                                        </div>
                                    </TableCell>
                                    <TableCell className="py-[18px] px-4 text-[13.5px] text-white/90">{item.count}</TableCell>
                                    <TableCell className="py-[18px] px-4 text-[13.5px] text-white/90">{item.value}</TableCell>
                                    <TableCell className={cn(
                                        "py-[18px] px-4 text-[13.5px] font-medium tracking-wide",
                                        item.trend30DDir === "up" ? "text-[#4CAF82]" : "text-[#D66565]"
                                    )}>
                                        {item.trend30DDir === "up" ? "↑" : "↓"} {item.trend30D}
                                    </TableCell>
                                    <TableCell className="py-[18px] px-6 text-[13.5px] text-white/90">
                                        <span className="mr-1.5">{item.share}</span>
                                        <span className={item.shareDir === "up" ? "text-[#4CAF82]" : "text-[#D66565] font-medium"}>
                                            {item.shareDir === "up" ? "↑" : "↓"}
                                        </span>
                                    </TableCell>
                                </TableRow>
                            ))
                        ) : (
                            <TableRow>
                                <TableCell colSpan={6} className="py-20 text-center text-[14px] text-white/40">
                                    No league data available
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </div>
        </Card>
    );
}
