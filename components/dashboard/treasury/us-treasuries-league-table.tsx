"use client";

import { useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Select as UiSelect } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import Image from "next/image";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";

const TABS = ["Platform", "Managers", "Network", "Jurisdiction Country"] as const;

type TrendDir = "up" | "down";

export type TreasuryLeagueRow = {
    id: number;
    label: string;
    count: string;
    value: number;
    trend30D: string;
    trend30DDir: TrendDir;
    share: number;
    shareDir: TrendDir;
};

const ROW_ICON_SRC: Record<string, string> = {
    Ethereum: "/assets/icons/ether.svg",
    Solana: "/assets/icons/usd.svg",
    Stellar: "/assets/icons/ether.svg",
    Polygon: "/assets/icons/ether.svg",
    Arbitrum: "/assets/icons/ether.svg",
    Base: "/assets/icons/ether.svg",
    "BNB Chain": "/assets/icons/usd.svg",
};

function RowIcon({ label }: { label: string }) {
    const src = ROW_ICON_SRC[label] ?? "/assets/icons/ether.svg";
    return (
        <Image
            src={src}
            alt=""
            width={20}
            height={20}
            className="h-5 w-5 shrink-0 rounded-full object-cover"
        />
    );
}

export type UsTreasuriesLeagueTableProps = {
    title?: string;
    subtitle?: string;
    /** When set, replaces the default Platform / Managers / … tabs (e.g. tokenized stocks). */
    tabs?: readonly string[];
    /** Row data per tab key; keys must match `tabs` when `tabs` is provided. */
    tabData?: Record<string, TreasuryLeagueRow[]>;
};

const DEFAULT_TAB_KEYS = [...TABS] as string[];

export function UsTreasuriesLeagueTable({
    title = "Tokenized U.S. Treasury League Table",
    subtitle = "Rankings by represented value across platforms and distribution dimensions",
    tabs: tabsFromProps,
    tabData: tabDataProp,
}: UsTreasuriesLeagueTableProps = {}) {
    const tabList = useMemo(
        () => (tabsFromProps?.length ? [...tabsFromProps] : DEFAULT_TAB_KEYS),
        [tabsFromProps],
    );
    const tabSource = useMemo(
        () => (tabDataProp ?? ({} as Record<string, TreasuryLeagueRow[]>)) as Record<string, TreasuryLeagueRow[]>,
        [tabDataProp],
    );
    const [activeTab, setActiveTab] = useState<string>(() => tabList[0] ?? DEFAULT_TAB_KEYS[0]!);
    const [filter, setFilter] = useState("distributed");
    const resolvedActiveTab = tabList.includes(activeTab) ? activeTab : (tabList[0] ?? DEFAULT_TAB_KEYS[0]!);

    const displayData = useMemo(() => {
        const base = tabSource[resolvedActiveTab] ?? tabSource[tabList[0]!] ?? [];
        let mult = 1;
        if (filter === "issued") mult = 0.8;
        if (filter === "outstanding") mult = 0.45;

        if (!base.length) return [];

        return base
            .map((item) => ({
                ...item,
                processedValue: item.value * mult,
                processedShare: Math.round(item.share * mult),
            }))
            .sort((a, b) => b.processedValue - a.processedValue)
            .map((item, idx) => ({
                ...item,
                rank: `#${idx + 1}`,
                valueLabel: `$${item.processedValue.toFixed(1)}B`,
                share: item.processedShare,
            }));
    }, [filter, resolvedActiveTab, tabSource, tabList]);

    const showChainIcon =
        resolvedActiveTab === "Network" ||
        resolvedActiveTab === "Networks" ||
        resolvedActiveTab === "Platform" ||
        resolvedActiveTab === "Platforms";

    return (
        <Card className="flex h-full flex-col overflow-hidden rounded-[16px] border-border-subtle">
            <div className="p-4 pb-0">
                <div className="flex border-b border-white/5 pb-4 flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex flex-col gap-1">
                        <h3 className="text-[17px] font-bold text-white">{title}</h3>
                        <p className="text-[13px] text-white/50">{subtitle}</p>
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
                        className="h-[34px] min-w-[120px] rounded-lg border-white/10 bg-transparent px-3 text-xs text-white/80 transition-colors hover:text-white"
                    />
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-6 border-b border-white/5 md:gap-7">
                    {tabList.map((tab) => {
                        const isActive = resolvedActiveTab === tab;
                        return (
                            <button
                                key={tab}
                                type="button"
                                onClick={() => setActiveTab(tab)}
                                className={cn(
                                    "relative cursor-pointer pb-3 text-[14px] font-medium transition-colors",
                                    isActive ? "text-white" : "text-white/50 hover:text-white/70",
                                )}
                            >
                                {tab}
                                {isActive ? (
                                    <div className="absolute -bottom-px left-0 right-0 h-0.5 rounded-t-full bg-[#4B6BFB]" />
                                ) : null}
                            </button>
                        );
                    })}
                </div>
            </div>

            <div className="custom-scrollbar flex-1 overflow-x-auto">
                <Table className="min-w-[800px]">
                    <TableHeader className="border-none bg-card-tertiary">
                        <TableRow className="border-none hover:bg-transparent">
                            <TableHead className="h-auto w-12 px-6 py-4 text-[13px] font-normal text-white/50">#</TableHead>
                            <TableHead className="h-auto px-4 py-4 text-[13px] font-normal text-white/50">
                                {activeTab} ↑↓
                            </TableHead>
                            <TableHead className="h-auto px-4 py-4 text-[13px] font-normal text-white/50">Count ↑↓</TableHead>
                            <TableHead className="h-auto px-4 py-4 text-[13px] font-normal text-white/50">
                                Total Value ↑↓
                            </TableHead>
                            <TableHead className="h-auto px-4 py-4 text-[13px] font-normal text-white/50">30D ↑↓</TableHead>
                            <TableHead className="h-auto px-6 py-4 text-[13px] font-normal text-white/50">Share ↑↓</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {displayData.length > 0 ? (
                            displayData.map((item) => (
                                <TableRow
                                key={`${resolvedActiveTab}-${item.id}`}
                                    className="border-b border-white/5 transition-colors hover:bg-white/[0.02]"
                                >
                                    <TableCell className="px-6 py-[18px] text-[13.5px] text-white/70">{item.rank}</TableCell>
                                    <TableCell className="px-4 py-[18px]">
                                        <div className="flex items-center gap-3">
                                            {showChainIcon ? (
                                                <RowIcon label={item.label} />
                                            ) : (
                                                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/10 text-[10px] font-semibold text-white/70">
                                                    {item.label.slice(0, 1)}
                                                </span>
                                            )}
                                            <span className="text-[13.5px] font-medium text-white">{item.label}</span>
                                        </div>
                                    </TableCell>
                                    <TableCell className="px-4 py-[18px] text-[13.5px] text-white/90">{item.count}</TableCell>
                                    <TableCell className="px-4 py-[18px] text-[13.5px] text-white/90">{item.valueLabel}</TableCell>
                                    <TableCell
                                        className={cn(
                                            "px-4 py-[18px] text-[13.5px] font-medium tracking-wide",
                                            item.trend30DDir === "up" ? "text-[#4CAF82]" : "text-[#D66565]",
                                        )}
                                    >
                                        {item.trend30DDir === "up" ? "↑" : "↓"} {item.trend30D}
                                    </TableCell>
                                    <TableCell className="px-6 py-[18px] text-[13.5px] text-white/90">
                                        <span className="mr-1.5">{item.share}</span>
                                        <span
                                            className={
                                                item.shareDir === "up" ? "text-[#4CAF82]" : "text-[#D66565] font-medium"
                                            }
                                        >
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
