"use client";

import { useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Select as UiSelect } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import Image from "next/image";
import { FUND_LEAGUE_TABS, type FundLeagueTableProps } from "@/types/fund-league";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";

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
            loading="lazy"
            decoding="async"
        />
    );
}

const DEFAULT_TAB_KEYS = [...FUND_LEAGUE_TABS] as string[];

export function FundLeagueTable({
    title = "Tokenized U.S. Treasury League Table",
    subtitle = "Rankings by represented value across platforms and distribution dimensions",
    tabs: tabsFromProps,
    tabData: tabDataProp,
}: FundLeagueTableProps = {}) {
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
    const [sortKey, setSortKey] = useState<"label" | "count" | "value" | "trend30D" | "share">("value");
    const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");

    const resolvedActiveTab = tabList.includes(activeTab) ? activeTab : (tabList[0] ?? DEFAULT_TAB_KEYS[0]!);

    const displayData = useMemo(() => {
        const base = tabSource[resolvedActiveTab] ?? tabSource[tabList[0]!] ?? [];
        let mult = 1;
        if (filter === "issued") mult = 0.8;
        if (filter === "outstanding") mult = 0.45;

        if (!base.length) return [];

        const computed = base.map((item) => ({
            ...item,
            processedValue: item.value * mult,
            processedShare: Math.round(item.share * mult),
            trend30DValue: Number(item.trend30D.replace("%", "")) * (item.trend30DDir === "down" ? -1 : 1),
        }));

        const dir = sortDir === "asc" ? 1 : -1;
        const sorted = [...computed].sort((a, b) => {
            let cmp = 0;
            switch (sortKey) {
                case "label":
                    cmp = a.label.localeCompare(b.label, undefined, { numeric: true, sensitivity: "base" });
                    break;
                case "count": {
                    const av = Number(a.count.replace(/,/g, ""));
                    const bv = Number(b.count.replace(/,/g, ""));
                    cmp = (Number.isFinite(av) ? av : 0) - (Number.isFinite(bv) ? bv : 0);
                    break;
                }
                case "value":
                    cmp = a.processedValue - b.processedValue;
                    break;
                case "trend30D":
                    cmp = a.trend30DValue - b.trend30DValue;
                    break;
                case "share":
                    cmp = a.processedShare - b.processedShare;
                    break;
                default:
                    cmp = 0;
            }
            return cmp * dir;
        });

        return sorted.map((item, idx) => ({
            ...item,
            rank: `#${idx + 1}`,
            valueLabel: `$${item.processedValue.toFixed(1)}B`,
            share: item.processedShare,
        }));
    }, [filter, resolvedActiveTab, sortDir, sortKey, tabSource, tabList]);

    const toggleSort = (key: typeof sortKey) => {
        if (sortKey === key) {
            setSortDir((d) => (d === "asc" ? "desc" : "asc"));
            return;
        }
        setSortKey(key);
        setSortDir(key === "label" ? "asc" : "desc");
    };

    const indicator = (key: typeof sortKey) => {
        if (sortKey !== key) return "↑↓";
        return sortDir === "asc" ? "↑↓" : "↓↑";
    };

    const showChainIcon =
        resolvedActiveTab === "Network" ||
        resolvedActiveTab === "Networks" ||
        resolvedActiveTab === "Platform" ||
        resolvedActiveTab === "Platforms";

    return (
        <Card className="flex h-full flex-col overflow-hidden rounded-[16px] border-border-subtle">
            <div className="p-4 pb-0">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex flex-col gap-1.5">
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
                                <button
                                    type="button"
                                    onClick={() => toggleSort("label")}
                                    className={cn(
                                        "inline-flex items-center gap-1.5 hover:text-white transition-colors",
                                        sortKey === "label" && "text-white",
                                    )}
                                >
                                    {resolvedActiveTab} <span className="text-[12px] opacity-80">{indicator("label")}</span>
                                </button>
                            </TableHead>
                            <TableHead className="h-auto px-4 py-4 text-[13px] font-normal text-white/50">
                                <button
                                    type="button"
                                    onClick={() => toggleSort("count")}
                                    className={cn(
                                        "inline-flex items-center gap-1.5 hover:text-white transition-colors",
                                        sortKey === "count" && "text-white",
                                    )}
                                >
                                    Count <span className="text-[12px] opacity-80">{indicator("count")}</span>
                                </button>
                            </TableHead>
                            <TableHead className="h-auto px-4 py-4 text-[13px] font-normal text-white/50">
                                <button
                                    type="button"
                                    onClick={() => toggleSort("value")}
                                    className={cn(
                                        "inline-flex items-center gap-1.5 hover:text-white transition-colors",
                                        sortKey === "value" && "text-white",
                                    )}
                                >
                                    Total Value <span className="text-[12px] opacity-80">{indicator("value")}</span>
                                </button>
                            </TableHead>
                            <TableHead className="h-auto px-4 py-4 text-[13px] font-normal text-white/50">
                                <button
                                    type="button"
                                    onClick={() => toggleSort("trend30D")}
                                    className={cn(
                                        "inline-flex items-center gap-1.5 hover:text-white transition-colors",
                                        sortKey === "trend30D" && "text-white",
                                    )}
                                >
                                    30D <span className="text-[12px] opacity-80">{indicator("trend30D")}</span>
                                </button>
                            </TableHead>
                            <TableHead className="h-auto px-6 py-4 text-[13px] font-normal text-white/50">
                                <button
                                    type="button"
                                    onClick={() => toggleSort("share")}
                                    className={cn(
                                        "inline-flex items-center gap-1.5 hover:text-white transition-colors",
                                        sortKey === "share" && "text-white",
                                    )}
                                >
                                    Share <span className="text-[12px] opacity-80">{indicator("share")}</span>
                                </button>
                            </TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {displayData.length > 0 ? (
                            displayData.map((item) => (
                                <TableRow
                                    key={`${resolvedActiveTab}-${item.id}`}
                                    className="border-b border-white/5 transition-colors hover:bg-white/2"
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
