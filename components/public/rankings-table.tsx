"use client";
import Image from "next/image";
import { useState, useMemo } from "react";
import { Card } from "@/components/ui/card";
import { RankingsTableProps, RankingItem } from "@/types/overview";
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

export function RankingsTable({ data }: RankingsTableProps) {
    const [activeTab, setActiveTab] = useState("Networks");
    const [filter, setFilter] = useState("distributed");

    // Unified data access: handle both old array and new Record formats
    const currentTabData = useMemo(() => {
        if (!data) return [];
        if (Array.isArray(data)) return data;
        return (data as Record<string, RankingItem[]>)[activeTab] || [];
    }, [data, activeTab]);

    const hasData = currentTabData.length > 0;

    const displayData = useMemo<LeagueRowView[]>(() => {
        return currentTabData.slice(0, 10).map((item, idx) => {
            const rawValue = typeof item.value === "string" 
                ? Number.parseFloat(item.value.replace(/[^0-9.-]/g, "")) || 0
                : Number(item.value);
            
            const formattedValue = typeof item.value === "string" && item.value.includes("$")
                ? item.value
                : new Intl.NumberFormat("en-US", {
                    style: "currency",
                    currency: "USD",
                    notation: "compact",
                    maximumFractionDigits: 1,
                }).format(rawValue);

            const trendVal = Number.parseFloat(item.change.replace(/[^0-9.-]/g, "")) || 0;

            return {
                id: idx + 1,
                network: item.category,
                count: item.region || "Global",
                processedValue: rawValue,
                processedShare: trendVal,
                trend30D: item.change.replace(/^[+-]\s*/, ""),
                trend30DDir: trendVal >= 0 ? "up" : "down",
                share: Number.parseFloat(item.assets.replace(/[^0-9.-]/g, "")) || 0,
                shareDir: Number.parseFloat(item.assets.replace(/[^0-9.-]/g, "")) >= 0 ? "up" : "down",
                rank: item.rank || `#${idx + 1}`,
                value: formattedValue,
            };
        });
    }, [currentTabData]);

    return (
        <Card className=" border-border-subtle flex flex-col h-full rounded-[16px] overflow-hidden bg-surface">
            {/* Header */}
            <div className="p-4 pb-0">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div className="flex flex-col gap-1">
                        <h3 className="text-[17px] font-bold" style={{ color: "var(--tenant-text-primary, #FFFFFF)" }}>
                            OpenReal League Table
                        </h3>
                        <p className="text-[13px]" style={{ color: "var(--tenant-text-muted, rgba(255,255,255,0.50))" }}>
                            Largest asset segments by represented value
                        </p>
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

                {/* Tabs - Always Show */}
                <div className="flex items-center gap-7 mt-6 border-b border-white/5">
                    {TABS.map((tab) => {
                        const isActive = activeTab === tab;
                        return (
                            <button
                                key={tab}
                                onClick={() => setActiveTab(tab)}
                                className={cn(
                                    "pb-3 text-[14px] font-medium cursor-pointer transition-colors relative outline-none",
                                    isActive ? "text-white" : "text-white/40 hover:text-white/70"
                                )}
                            >
                                {tab}
                                {isActive && (
                                    <div
                                        className="absolute -bottom-px left-0 right-0 h-[2px] rounded-t-full"
                                        style={{ backgroundColor: "var(--tenant-accent, #4B6BFB)" }}
                                    />
                                )}
                            </button>
                        );
                    })}
                </div>
            </div>

            <div className="flex-1 overflow-x-auto custom-scrollbar">
                <Table className="min-w-[800px]">
                    <TableHeader className="border-none bg-card-tertiary">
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
                        {!hasData ? (
                            <TableRow className="border-b border-white/5 hover:bg-white/[0.02] transition-colors group">
                                <TableCell colSpan={6} className="py-20 text-center text-[13px] text-white/45">
                                    No {activeTab} data available for the selected view.
                                </TableCell>
                            </TableRow>
                        ) : displayData.map((item) => (
                            <TableRow key={item.id} className="border-b border-white/5 hover:bg-white/[0.02] transition-colors group">
                                <TableCell className="py-[18px] px-4 text-[13.5px] text-white/70">{item.rank}</TableCell>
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
                                    item.trend30DDir === "up" ? "text-[#22C55E]" : "text-[#F04646]"
                                )}>
                                    {item.trend30DDir === "up" ? "↑" : "↓"} {item.trend30D}
                                </TableCell>
                                <TableCell className="py-[18px] px-4 text-[13.5px] text-white/90">
                                    <span className="mr-1.5">{item.share}</span>
                                    <span className={item.shareDir === "up" ? "text-[#22C55E]" : "text-[#F04646] font-medium"}>
                                        {item.shareDir === "up" ? "↑" : "↓"}
                                    </span>
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>
        </Card>
    );
}
