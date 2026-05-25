"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowUpDown, ChevronLeft, ChevronRight, ExternalLink } from "lucide-react";
import { DataExportDropdown } from "@/components/dashboard/data-export-dropdown";
import { exportToCsv, exportToExcel, exportElementToImage } from "@/lib/utils/export";
import { Card } from "@/components/ui/card";
import { Select as UiSelect } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ToggleSwitch } from "@/components/ui/toggle-switch";
import { TablePagination } from "@/components/common/table-pagination";
import type { StablecoinUniverseTableProps } from "@/types/stablecoin-universe";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import Image from "next/image";

function AssetsCoinBadge() {
    return <Image src="/assets/icons/usd.svg" alt="Coin" width={20} height={20} />;
}

type AssetsSortDir = "asc" | "desc";

function AssetsSortIcon({ active, dir }: { active: boolean; dir: AssetsSortDir }) {
    return (
        <svg
            width="12"
            height="12"
            viewBox="0 0 10 10"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className={cn(
                "inline ml-1.5 align-middle transition-opacity",
                active ? "opacity-90 text-white/80" : "opacity-50 text-txt-muted/70",
            )}
            style={{ transform: active && dir === "asc" ? "rotate(180deg)" : undefined }}
        >
            <path
                d="M3 8V2M3 2L1 4M3 2L5 4"
                stroke="currentColor"
                strokeWidth="1.2"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
            <path
                d="M7 2V8M7 8L5 6M7 8L9 6"
                stroke="currentColor"
                strokeWidth="1.2"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    );
}

type SortKey =
    | "name"
    | "issuer"
    | "backing"
    | "marketValue"
    | "change7d"
    | "holders"
    | "apy"
    | "network";

type SortDir = "asc" | "desc";

const ITEMS_PER_PAGE = 10;


type SortTableHeaderProps = {
    label: string;
    active: boolean;
    dir: SortDir;
    onClick: () => void;
    className?: string;
};

function SortTableHeader({ label, active, dir, onClick, className }: SortTableHeaderProps) {
    return (
        <button
            type="button"
            onClick={onClick}
            className={cn(
                "inline-flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-wide text-white/60 transition-colors hover:text-white",
                active && "text-white",
                className,
            )}
            aria-label={`${label}${active ? `, sorted ${dir === "asc" ? "ascending" : "descending"}` : ""}`}
        >
            <span>{label}</span>
            <span className={cn("text-[11px] leading-none opacity-70", !active && "opacity-30")}>
                {dir === "asc" ?  <ArrowUpDown className="w-4 h-4 text-white" />   : <ArrowUpDown className="w-4 h-4" />}
            </span>
        </button>
    );
}

const NETWORK_FILTER_OPTIONS = [
    { value: "any", label: "Any" },
    { value: "eth", label: "Ethereum" },
    { value: "bnb", label: "BNB Chain" },
    { value: "sol", label: "Solana" },
    { value: "tron", label: "Tron" },
    { value: "waves", label: "Waves" },
    { value: "arb", label: "Arbitrum" },
];

const PEG_FILTER_OPTIONS = [
    { value: "any", label: "Any" },
    { value: "USD", label: "USD" },
    { value: "EUR", label: "EUR" },
    { value: "Gold", label: "Gold" },
];

function formatMarketValueBillions(n: number): string {
    return `$${n.toFixed(2)}B`;
}

function formatHolders(n: number): string {
    if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
    if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
    return String(n);
}

function StablecoinUniverseAssetsTable({
    title = "All Assets",
    assetRows,
    distributedCount = 0,
    representedCount = 0,
    allCount = 0,
    showStablecoinsToggle = true,
    includeStablecoins,
    onIncludeStablecoinsChange,
}: Pick<
    StablecoinUniverseTableProps,
    | "title"
    | "assetRows"
    | "distributedCount"
    | "representedCount"
    | "allCount"
    | "showStablecoinsToggle"
    | "includeStablecoins"
    | "onIncludeStablecoinsChange"
>) {
    const [uncontrolledIncludeStablecoins, setUncontrolledIncludeStablecoins] = useState(false);
    const [assetPage, setAssetPage] = useState(1);
    const [assetSortKey, setAssetSortKey] = useState<
        "rank" | "name" | "category" | "value" | "d7" | "d30" | "apy" | "type" | "network"
    >("rank");
    const [assetSortDir, setAssetSortDir] = useState<AssetsSortDir>("asc");
    const effectiveIncludeStablecoins = includeStablecoins ?? uncontrolledIncludeStablecoins;

    const setIncludeStablecoins = (next: boolean) => {
        if (onIncludeStablecoinsChange) onIncludeStablecoinsChange(next);
        if (includeStablecoins == null) setUncontrolledIncludeStablecoins(next);
    };

    const sourceAssetRows = useMemo(() => assetRows ?? [], [assetRows]);
    const pageSize = 5;

    const toggleAssetSort = (key: typeof assetSortKey) => {
        setAssetPage(1);
        if (assetSortKey === key) {
            setAssetSortDir((d) => (d === "asc" ? "desc" : "asc"));
        } else {
            setAssetSortKey(key);
            setAssetSortDir(
                key === "rank" || key === "name" || key === "category" || key === "type" || key === "network"
                    ? "asc"
                    : "desc",
            );
        }
    };

    const parseMoney = (value: string) => {
        const trimmed = value.trim();
        const cleaned = trimmed.replace(/\$/g, "").replace(/,/g, "");
        const match = cleaned.match(/^(-?\d+(?:\.\d+)?)([KMBT])?$/i);
        if (!match) return Number.NaN;
        const n = Number(match[1]);
        if (!Number.isFinite(n)) return Number.NaN;
        const unit = (match[2] ?? "").toUpperCase();
        const mult =
            unit === "K" ? 1e3 :
            unit === "M" ? 1e6 :
            unit === "B" ? 1e9 :
            unit === "T" ? 1e12 :
            1;
        return n * mult;
    };

    const parsePercent = (value: string) => {
        const cleaned = value.replace("%", "").replace("+", "").trim();
        const n = Number(cleaned);
        return Number.isFinite(n) ? n : Number.NaN;
    };

    const sortedAssetRows = useMemo(() => {
        const copy = [...sourceAssetRows];
        const dir = assetSortDir === "asc" ? 1 : -1;

        const cmpString = (a: string, b: string) =>
            a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" });

        copy.sort((a, b) => {
            let cmp = 0;
            switch (assetSortKey) {
                case "rank":
                    cmp = a.rank - b.rank;
                    break;
                case "name":
                    cmp = cmpString(a.symbol, b.symbol) || cmpString(a.name, b.name);
                    break;
                case "category":
                    cmp = cmpString(a.category, b.category);
                    break;
                case "value": {
                    const av = parseMoney(a.value);
                    const bv = parseMoney(b.value);
                    cmp = (Number.isFinite(av) ? av : -Infinity) - (Number.isFinite(bv) ? bv : -Infinity);
                    break;
                }
                case "d7": {
                    const av = parsePercent(a.d7);
                    const bv = parsePercent(b.d7);
                    cmp = (Number.isFinite(av) ? av : -Infinity) - (Number.isFinite(bv) ? bv : -Infinity);
                    break;
                }
                case "d30": {
                    const av = parsePercent(a.d30);
                    const bv = parsePercent(b.d30);
                    cmp = (Number.isFinite(av) ? av : -Infinity) - (Number.isFinite(bv) ? bv : -Infinity);
                    break;
                }
                case "apy": {
                    const av = parsePercent(a.apy);
                    const bv = parsePercent(b.apy);
                    cmp = (Number.isFinite(av) ? av : -Infinity) - (Number.isFinite(bv) ? bv : -Infinity);
                    break;
                }
                case "type":
                    cmp = cmpString(a.type, b.type);
                    break;
                case "network":
                    cmp = cmpString(a.network, b.network);
                    break;
                default:
                    cmp = 0;
            }
            return cmp * dir;
        });
        return copy;
    }, [assetSortDir, assetSortKey, sourceAssetRows]);

    const totalPages = Math.max(1, Math.ceil(sortedAssetRows.length / pageSize));
    const safePage = Math.min(assetPage, totalPages);
    const start = (safePage - 1) * pageSize;
    const pageSlice = sortedAssetRows.slice(start, start + pageSize);

    return (
        <Card className=" border border-white/5 rounded-[20px] flex flex-col  w-full font-sans pb-5 relative shadow-lg">
            <div className="flex flex-col xl:flex-row xl:items-center justify-between  gap-4 px-6 py-4">
                <h3 className="text-[20px] font-semibold text-white tracking-wide">{title}</h3>

                <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
                    <div className="flex items-center gap-5 text-[13px] text-txt-muted font-medium">
                        <span className="flex items-center gap-2.5">
                            Distributed:{" "}
                            <span className="bg-[#1C1E23] text-white/90 px-2 py-px rounded-sm shadow-sm border border-white/5">
                                {distributedCount}
                            </span>
                        </span>
                        <span className="flex items-center gap-2.5">
                            Represented:{" "}
                            <span className="bg-[#1C1E23] text-white/90 px-2 py-px rounded-sm shadow-sm border border-white/5">
                                {representedCount}
                            </span>
                        </span>
                        <span className="flex items-center gap-2.5">
                            All:{" "}
                            <span className="bg-[#1C1E23] text-white/90 px-2 py-px rounded-sm shadow-sm border border-white/5">
                                {allCount}
                            </span>
                        </span>
                    </div>

                    {showStablecoinsToggle ? (
                        <ToggleSwitch
                            checked={effectiveIncludeStablecoins}
                            onCheckedChange={setIncludeStablecoins}
                            className="bg-transparent border-0 p-0 gap-2.5"
                            label="Include Stablecoins"
                            labelClassName="text-[13px] font-normal text-white/90 tracking-wide"
                        />
                    ) : null}
                </div>
            </div>

            <div className="overflow-x-auto ">
                <table className="w-full text-left whitespace-nowrap">
                    <thead className="bg-card-tertiary px-6 py-4">
                        <tr className="border-b border-border-subtle">
                            <th className="py-3 px-3 font-medium text-[#7D8087] text-[12px]">
                                <button
                                    type="button"
                                    onClick={() => toggleAssetSort("rank")}
                                    className="inline-flex items-center hover:text-white transition-colors"
                                >
                                    Rank <AssetsSortIcon active={assetSortKey === "rank"} dir={assetSortDir} />
                                </button>
                            </th>
                            <th className="py-3 px-3 font-medium text-[#7D8087] text-[12px]">
                                <button
                                    type="button"
                                    onClick={() => toggleAssetSort("name")}
                                    className="inline-flex items-center hover:text-white transition-colors"
                                >
                                    Name <AssetsSortIcon active={assetSortKey === "name"} dir={assetSortDir} />
                                </button>
                            </th>
                            <th className="py-3 px-3 font-medium text-[#7D8087] text-[12px]">
                                <button
                                    type="button"
                                    onClick={() => toggleAssetSort("category")}
                                    className="inline-flex items-center hover:text-white transition-colors"
                                >
                                    Asset Class{" "}
                                    <AssetsSortIcon active={assetSortKey === "category"} dir={assetSortDir} />
                                </button>
                            </th>
                            <th className="py-3 px-3 font-medium text-[#7D8087] text-[12px]">
                                <button
                                    type="button"
                                    onClick={() => toggleAssetSort("value")}
                                    className="inline-flex items-center hover:text-white transition-colors"
                                >
                                    Total Value <AssetsSortIcon active={assetSortKey === "value"} dir={assetSortDir} />
                                </button>
                            </th>
                            <th className="py-3 px-3 font-medium text-[#7D8087] text-[12px]">
                                <button
                                    type="button"
                                    onClick={() => toggleAssetSort("d7")}
                                    className="inline-flex items-center hover:text-white transition-colors"
                                >
                                    7D <AssetsSortIcon active={assetSortKey === "d7"} dir={assetSortDir} />
                                </button>
                            </th>
                            <th className="py-3 px-3 font-medium text-[#7D8087] text-[12px]">
                                <button
                                    type="button"
                                    onClick={() => toggleAssetSort("d30")}
                                    className="inline-flex items-center hover:text-white transition-colors"
                                >
                                    30D <AssetsSortIcon active={assetSortKey === "d30"} dir={assetSortDir} />
                                </button>
                            </th>
                            <th className="py-3 px-3 font-medium text-[#7D8087] text-[12px]">
                                <button
                                    type="button"
                                    onClick={() => toggleAssetSort("apy")}
                                    className="inline-flex items-center hover:text-white transition-colors"
                                >
                                    7D APY <AssetsSortIcon active={assetSortKey === "apy"} dir={assetSortDir} />
                                </button>
                            </th>
                            <th className="py-3 px-3 font-medium text-[#7D8087] text-[12px]">
                                <button
                                    type="button"
                                    onClick={() => toggleAssetSort("type")}
                                    className="inline-flex items-center hover:text-white transition-colors"
                                >
                                    Type <AssetsSortIcon active={assetSortKey === "type"} dir={assetSortDir} />
                                </button>
                            </th>
                            <th className="py-3 px-3 font-medium text-[#7D8087] text-[12px]">
                                <button
                                    type="button"
                                    onClick={() => toggleAssetSort("network")}
                                    className="inline-flex items-center hover:text-white transition-colors"
                                >
                                    Network <AssetsSortIcon active={assetSortKey === "network"} dir={assetSortDir} />
                                </button>
                            </th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-border-subtle/50 ">
                        {pageSlice.map((asset) => (
                            <tr key={asset.id} className="hover:bg-white/1.5 transition-colors group">
                                <td className="py-3.5 px-3 text-[13px] text-white/80 font-medium">#{asset.rank}</td>
                                <td className="py-3.5 px-3">
                                    <div className="flex items-center gap-3">
                                        <AssetsCoinBadge />
                                        <div className="flex flex-col leading-[1.3]">
                                            <span className="text-[13px] font-medium text-white/90">{asset.symbol}</span>
                                            <span className="text-[11.5px] text-[#7D8087]">{asset.name}</span>
                                        </div>
                                    </div>
                                </td>
                                <td className="py-3.5 px-3">
                                    <span className="text-[13px] text-[#5b87c7] font-medium tracking-wide">
                                        {asset.category}
                                    </span>
                                </td>
                                <td className="py-3.5 px-3 text-[13px] text-white/90 font-medium tracking-wide">{asset.value}</td>
                                <td className="py-3.5 px-3 text-[13px] font-medium tracking-wide">
                                    <span className={asset.d7up ? "text-[#4CAF82]" : "text-[#D66565]"}>{asset.d7}</span>
                                </td>
                                <td className="py-3.5 px-3 text-[13px] font-medium tracking-wide">
                                    <span className={asset.d30up ? "text-[#4CAF82]" : "text-[#D66565]"}>{asset.d30}</span>
                                </td>
                                <td className="py-3.5 px-3 text-[13px] font-medium tracking-wide">
                                    <span className="text-[#C9F263]">{asset.apy}</span>
                                </td>
                                <td className="py-3.5 px-3">
                                    <span className="inline-block bg-card-tertiary shadow-[inset_0_1px_10px_rgba(255,255,255,0.08),0_1px_2px_rgba(0,0,0,0.45)]! border border-white/6 rounded-md px-3 py-1.5 text-[11.5px] text-white tracking-wide">
                                        {asset.type}
                                    </span>
                                </td>
                                <td className="py-3.5 px-3">
                                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[5px] bg-[#1e2434]/80 border border-[#2b3a56] text-[#759cd4] text-[12px] font-medium">
                                        {asset.network} <ExternalLink className="w-3.5 h-3.5 opacity-80" />
                                    </span>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            <TablePagination
                currentPage={safePage}
                totalPages={totalPages}
                totalItems={sourceAssetRows.length}
                startItem={sourceAssetRows.length === 0 ? 0 : start + 1}
                endItem={Math.min(start + pageSize, sourceAssetRows.length)}
                onPageChange={setAssetPage}
                className="mt-1"
            />
        </Card>
    );
}

export function StablecoinUniverseStablecoinsTable({
    rows,
    title = "Stablecoin Universe",
    showFilters = true,
    showDownload = true,
}: Pick<StablecoinUniverseTableProps, "rows" | "title" | "showFilters" | "showDownload">) {
    const [networkFilter, setNetworkFilter] = useState("any");
    const [peggedFilter, setPeggedFilter] = useState("any");
    const [sortKey, setSortKey] = useState<SortKey>("marketValue");
    const [sortDir, setSortDir] = useState<SortDir>("desc");
    const [page, setPage] = useState(1);
    const [isExporting, setIsExporting] = useState(false);
    const tableRef = useRef<HTMLDivElement>(null);
    const mobileCarouselRef = useRef<HTMLDivElement | null>(null);
    const [canScrollMobilePrev, setCanScrollMobilePrev] = useState(false);
    const [canScrollMobileNext, setCanScrollMobileNext] = useState(false);

    const sourceRows = useMemo(() => rows ?? [], [rows]);
    const filtered = useMemo(() => {
        return sourceRows.filter((row) => {
            if (peggedFilter !== "any" && row.peggedAsset !== peggedFilter) return false;
            if (networkFilter !== "any" && !row.networks.some((n) => n.id === networkFilter)) return false;
            return true;
        });
    }, [networkFilter, peggedFilter, sourceRows]);

    useEffect(() => {
        setPage(1);
    }, [networkFilter, peggedFilter]);

    const sorted = useMemo(() => {
        const copy = [...filtered];
        const dir = sortDir === "asc" ? 1 : -1;
        copy.sort((a, b) => {
            let cmp = 0;
            switch (sortKey) {
                case "name":
                    cmp = a.name.localeCompare(b.name);
                    break;
                case "issuer":
                    cmp = a.issuer.localeCompare(b.issuer);
                    break;
                case "backing":
                    cmp = a.backing.localeCompare(b.backing);
                    break;
                case "marketValue":
                    cmp = a.marketValue - b.marketValue;
                    break;
                case "change7d":
                    cmp = a.change7d - b.change7d;
                    break;
                case "holders":
                    cmp = a.holders - b.holders;
                    break;
                case "apy": {
                    const av = a.apy ?? -Infinity;
                    const bv = b.apy ?? -Infinity;
                    cmp = av - bv;
                    break;
                }
                case "network":
                    cmp = a.networks[0]?.id.localeCompare(b.networks[0]?.id ?? "") ?? 0;
                    break;
                default:
                    cmp = 0;
            }
            return cmp * dir;
        });
        return copy;
    }, [filtered, sortKey, sortDir]);

    const totalPages = Math.max(1, Math.ceil(sorted.length / ITEMS_PER_PAGE));
    const safePage = Math.min(page, totalPages);
    const pageSlice = useMemo(() => {
        const start = (safePage - 1) * ITEMS_PER_PAGE;
        return sorted.slice(start, start + ITEMS_PER_PAGE);
    }, [sorted, safePage]);

    const updateMobileScrollState = useCallback(() => {
        const node = mobileCarouselRef.current;
        if (!node) {
            setCanScrollMobilePrev(false);
            setCanScrollMobileNext(false);
            return;
        }

        const maxScrollLeft = node.scrollWidth - node.clientWidth;
        const tolerance = 4;
        setCanScrollMobilePrev(node.scrollLeft > tolerance);
        setCanScrollMobileNext(node.scrollLeft < maxScrollLeft - tolerance);
    }, []);

    useEffect(() => {
        const node = mobileCarouselRef.current;
        if (!node) return;

        const handleScroll = () => updateMobileScrollState();
        const frame = window.requestAnimationFrame(handleScroll);
        node.addEventListener("scroll", handleScroll, { passive: true });
        window.addEventListener("resize", handleScroll);

        return () => {
            window.cancelAnimationFrame(frame);
            node.removeEventListener("scroll", handleScroll);
            window.removeEventListener("resize", handleScroll);
        };
    }, [sorted, updateMobileScrollState]);

    const scrollMobileCarousel = useCallback((direction: "prev" | "next") => {
        const node = mobileCarouselRef.current;
        if (!node) return;

        const scrollAmount = Math.max(node.clientWidth * 0.85, 280);
        node.scrollBy({
            left: direction === "next" ? scrollAmount : -scrollAmount,
            behavior: "smooth",
        });
    }, []);

    const toggleSort = (key: SortKey) => {
        setPage(1);
        if (sortKey === key) {
            setSortDir((d) => (d === "asc" ? "desc" : "asc"));
        } else {
            setSortKey(key);
            setSortDir(key === "name" || key === "issuer" || key === "backing" || key === "network" ? "asc" : "desc");
        }
    };

    const handleExport = useCallback(
        async (format: "csv" | "excel" | "png" | "svg") => {
            const header = ["Stablecoin", "Ticker", "Issuer", "Backing", "MarketValueB", "7DChgPct", "Holders", "APY", "Networks"];
            const dataRows = sorted.map((r) => [
                r.name,
                r.ticker,
                r.issuer,
                r.backing,
                r.marketValue,
                r.change7d,
                r.holders,
                r.apy == null ? "" : r.apy,
                r.networks.map((n) => n.alt).join(";"),
            ]);

            if (format === "csv") {
                exportToCsv("stablecoin-universe.csv", header, dataRows);
            } else if (format === "excel") {
                exportToExcel("stablecoin-universe.xls", header, dataRows);
            } else if (format === "png" || format === "svg") {
                const element = tableRef.current;
                if (!element) return;
                setIsExporting(true);
                try {
                    await exportElementToImage(element, format, "stablecoin-universe");
                } finally {
                    setIsExporting(false);
                }
            }
        },
        [sorted],
    );

    const footerLeft = `${sorted.length} stablecoins · Page ${safePage} of ${totalPages} · ${ITEMS_PER_PAGE} per page`;

    return (
        <Card ref={tableRef} className="flex flex-col rounded-[16px] border-border-subtle">
            <div className="flex flex-col gap-4 border-b border-white/5 px-5 pb-4 pt-5">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">

                    <div className="flex items-center justify-between gap-3">
                        <h3 className="text-lg font-semibold text-white">{title}</h3>
                        <div className="flex items-center gap-2 md:hidden">
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 rounded-full border border-white/10 bg-white/5 text-white/70 hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                                disabled={!canScrollMobilePrev}
                                onClick={() => scrollMobileCarousel("prev")}
                                aria-label="Scroll to previous stablecoins"
                            >
                                <ChevronLeft className="h-4 w-4" />
                            </Button>
                            <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 rounded-full border border-white/10 bg-white/5 text-white/70 hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                                disabled={!canScrollMobileNext}
                                onClick={() => scrollMobileCarousel("next")}
                                aria-label="Scroll to next stablecoins"
                            >
                                <ChevronRight className="h-4 w-4" />
                            </Button>
                        </div>
                    </div>
                    {showFilters ? (
                        <div className="flex flex-wrap items-center gap-3">
                            <div className="flex flex-wrap items-center gap-2 text-[12px] text-white/60">
                                <span className="whitespace-nowrap">Network:</span>
                                <UiSelect
                                    options={NETWORK_FILTER_OPTIONS}
                                    value={networkFilter}
                                    onChange={setNetworkFilter}
                                    containerClassName="w-auto min-w-[140px]"
                                    className="h-[34px] rounded-lg border-white/10 bg-transparent px-3 text-xs text-white/80"
                                />
                            </div>
                            <div className="flex flex-wrap items-center gap-2 text-[12px] text-white/60">
                                <span className="whitespace-nowrap">Pegged Asset:</span>
                                <UiSelect
                                    options={PEG_FILTER_OPTIONS}
                                    value={peggedFilter}
                                    onChange={setPeggedFilter}
                                    containerClassName="w-auto min-w-[140px]"
                                    className="h-[34px] rounded-lg border-white/10 bg-transparent px-3 text-xs text-white/80"
                                />
                            </div>
                            {showDownload ? (
                                <DataExportDropdown onExport={handleExport} loading={isExporting} />
                            ) : null}
                        </div>
                    ) : showDownload ? (
                        <div className="flex flex-wrap items-center gap-3">
                            <DataExportDropdown onExport={handleExport} loading={isExporting} />
                        </div>
                    ) : null}
                </div>
            </div>

            <div
                ref={mobileCarouselRef}
                className="custom-scrollbar flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 py-5 md:hidden"
                aria-label="Stablecoin universe cards"
            >
                {pageSlice.map((row) => (
                    <article
                        key={`mobile-${row.id}`}
                        className="min-w-[280px] snap-start rounded-[16px] border border-white/8 bg-card-tertiary p-4"
                    >
                        <div className="flex items-start justify-between gap-3">
                            <div className="flex min-w-0 items-center gap-3">
                                <div className="relative shrink-0 overflow-hidden rounded-full ring-1 ring-white/10">
                                    <Image
                                        src="/assets/icons/usd.svg"
                                        alt="USD"
                                        width={24}
                                        height={24}
                                        className="object-cover"
                                        loading="lazy"
                                        decoding="async"
                                    />
                                </div>
                                <div className="min-w-0">
                                    <div className="truncate text-sm font-medium text-white">{row.name}</div>
                                    <div className="text-[11px] text-white/45">{row.ticker}</div>
                                </div>
                            </div>
                            <button
                                type="button"
                                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-white/10 bg-white/4 text-white/60 transition-colors hover:bg-white/8 hover:text-white"
                                aria-label={`Details for ${row.ticker}`}
                            >
                                <ChevronRight className="h-4 w-4" />
                            </button>
                        </div>

                        <div className="mt-4 grid grid-cols-2 gap-3 text-[12px] text-white/60">
                            <div>
                                <div className="text-white/40">Issuer</div>
                                <div className="mt-1 text-white/90">{row.issuer}</div>
                            </div>
                            <div>
                                <div className="text-white/40">Backing</div>
                                <div className="mt-1 text-white/90">{row.backing}</div>
                            </div>
                            <div>
                                <div className="text-white/40">Market Value</div>
                                <div className="mt-1 text-white/90">{formatMarketValueBillions(row.marketValue)}</div>
                            </div>
                            <div>
                                <div className="text-white/40">Holders</div>
                                <div className="mt-1 text-white/90">{formatHolders(row.holders)}</div>
                            </div>
                            <div>
                                <div className="text-white/40">7D Chg</div>
                                <div
                                    className={cn(
                                        "mt-1 font-medium",
                                        row.change7d > 0 && "text-[#4CAF82]",
                                        row.change7d < 0 && "text-[#D66565]",
                                        row.change7d === 0 && "text-white/70",
                                    )}
                                >
                                    {row.change7d === 0 ? "—" : `${row.change7d > 0 ? "+" : "-"}${Math.abs(row.change7d).toFixed(2)}%`}
                                </div>
                            </div>
                            <div>
                                <div className="text-white/40">APY</div>
                                <div className="mt-1 text-white/90">
                                    {row.apy == null ? "—" : `${row.apy.toFixed(2)}%`}
                                </div>
                            </div>
                        </div>

                        <div className="mt-4 flex items-center pl-1">
                            {row.networks.map((n, i) => (
                                <div
                                    key={`mobile-network-${row.id}-${n.id}-${i}`}
                                    className={cn(
                                        "relative overflow-hidden rounded-full border border-white/15 bg-card-tertiary",
                                        i > 0 && "-ml-2",
                                    )}
                                    style={{ zIndex: row.networks.length - i }}
                                    title={n.alt}
                                >
                                    <Image
                                        src={n.icon}
                                        alt={n.alt}
                                        width={22}
                                        height={22}
                                        loading="lazy"
                                        decoding="async"
                                    />
                                </div>
                            ))}
                        </div>
                    </article>
                ))}
            </div>

            <div className="hidden md:block">
            <div className="custom-scrollbar overflow-x-auto">
                <Table className="min-w-[960px]">

                    <TableHeader className="border-none bg-card-tertiary">
                        <TableRow className="border-none hover:bg-transparent">
                            <TableHead className="h-auto px-5 py-4">
                                <SortTableHeader
                                    label="Stablecoin"
                                    active={sortKey === "name"}
                                    dir={sortDir}
                                    onClick={() => toggleSort("name")}
                                />
                            </TableHead>
                            <TableHead className="h-auto px-4 py-4">
                                <SortTableHeader
                                    label="Issuer"
                                    active={sortKey === "issuer"}
                                    dir={sortDir}
                                    onClick={() => toggleSort("issuer")}
                                />
                            </TableHead>
                            <TableHead className="h-auto px-4 py-4">
                                <SortTableHeader
                                    label="Backing"
                                    active={sortKey === "backing"}
                                    dir={sortDir}
                                    onClick={() => toggleSort("backing")}
                                />
                            </TableHead>
                            <TableHead className="h-auto px-4 py-4 text-right">
                                <div className="flex justify-end">
                                    <SortTableHeader
                                        label="Market Value"
                                        active={sortKey === "marketValue"}
                                        dir={sortDir}
                                        onClick={() => toggleSort("marketValue")}
                                        className="text-right"
                                    />
                                </div>
                            </TableHead>
                            <TableHead className="h-auto px-4 py-4 text-right">
                                <div className="flex justify-end">
                                    <SortTableHeader
                                        label="7D Chg"
                                        active={sortKey === "change7d"}
                                        dir={sortDir}
                                        onClick={() => toggleSort("change7d")}
                                        className="text-right"
                                    />
                                </div>
                            </TableHead>
                            <TableHead className="h-auto px-4 py-4 text-right">
                                <div className="flex justify-end">
                                    <SortTableHeader
                                        label="Holders"
                                        active={sortKey === "holders"}
                                        dir={sortDir}
                                        onClick={() => toggleSort("holders")}
                                        className="text-right"
                                    />
                                </div>
                            </TableHead>
                            <TableHead className="h-auto px-4 py-4 text-right">
                                <div className="flex justify-end">
                                    <SortTableHeader
                                        label="APY"
                                        active={sortKey === "apy"}
                                        dir={sortDir}
                                        onClick={() => toggleSort("apy")}
                                        className="text-right"
                                    />
                                </div>
                            </TableHead>
                            <TableHead className="h-auto px-4 py-4">
                                <SortTableHeader
                                    label="Network"
                                    active={sortKey === "network"}
                                    dir={sortDir}
                                    onClick={() => toggleSort("network")}
                                />
                            </TableHead>
                            <TableHead className="h-auto w-12 px-3 py-4" aria-label="Row action" />
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {pageSlice.map((row) => (
                            <TableRow
                                key={row.id}

                                className="border-b border-white/5 transition-colors hover:bg-white/2"
                            >
                                <TableCell className="px-5 py-[18px]">
                                    <div className="flex items-center gap-3">
                                        <div className="relative  shrink-0 overflow-hidden rounded-full  ring-1 ring-white/10">
                                            <Image
                                                src="/assets/icons/usd.svg"
                                                alt="USD"
                                                width={22}
                                                height={22}
                                                className=" object-cover"
                                                loading="lazy"
                                                decoding="async"
                                            />
                                        </div>
                                        <div className="min-w-0">

                                            <div className="text-xs font-medium text-white">{row.name}</div>
                                            <div className="text-[10px] text-white/45">{row.ticker}</div>
                                        </div>
                                    </div>
                                </TableCell>
                                <TableCell className="px-4 py-[18px] text-[13.5px] text-white/90">{row.issuer}</TableCell>
                                <TableCell className="px-4 py-[18px]">

                                    <span className="inline-flex items-center rounded-md px-3 py-1 text-[12px] text-white/90 border-white/10 bg-card-tertiary
    shadow-[inset_-1px_2px_3px_0px_#FFFFFF45,inset_2px_-8px_4px_0px_#FFFFFF14,0px_2px_6px_rgba(0,0,0,0.4)]!
    backdrop-blur-sm ">
                                        {row.backing}
                                    </span>
                                </TableCell>
                                <TableCell className="px-4 py-[18px] text-right text-[13.5px] text-white/90 tabular-nums">
                                    {formatMarketValueBillions(row.marketValue)}
                                </TableCell>
                                <TableCell
                                    className={cn(
                                        "px-4 py-[18px] text-right text-[13.5px] font-medium tabular-nums",
                                        row.change7d > 0 && "text-[#4CAF82]",
                                        row.change7d < 0 && "text-[#D66565]",
                                        row.change7d === 0 && "text-white/70",
                                    )}
                                >
                                    {row.change7d > 0 && "↑ "}
                                    {row.change7d < 0 && "↓ "}
                                    {row.change7d === 0 ? "—" : `${Math.abs(row.change7d).toFixed(2)}%`}
                                </TableCell>
                                <TableCell className="px-4 py-[18px] text-right text-[13.5px] text-white/90 tabular-nums">
                                    {formatHolders(row.holders)}
                                </TableCell>
                                <TableCell className="px-4 py-[18px] text-right text-[13.5px] tabular-nums">
                                    {row.apy == null ? (
                                        <span className="text-white/45">—</span>
                                    ) : (
                                        <span className="font-medium text-[#4CAF82]">↑ {row.apy.toFixed(2)}%</span>
                                    )}
                                </TableCell>
                                <TableCell className="px-4 py-[18px]">
                                    <div className="flex items-center pl-1">
                                        {row.networks.map((n, i) => (
                                            <div
                                                key={`${row.id}-${n.id}-${i}`}
                                                className={cn(

                                                    "relative overflow-hidden rounded-full border border-white/15 bg-card-tertiary",
                                                    i > 0 && "-ml-2",
                                                )}
                                                style={{ zIndex: row.networks.length - i }}
                                            >

                                                <Image
                                                    src={n.icon}
                                                    alt={n.alt}
                                                    width={22}
                                                    height={22}
                                                    className=""
                                                    loading="lazy"
                                                    decoding="async"
                                                />
                                            </div>
                                        ))}
                                    </div>
                                </TableCell>
                                <TableCell className="px-3 py-[18px]">
                                    <button
                                        type="button"

                                        className="flex h-8 w-8 items-center justify-center rounded-md border border-white/10 bg-white/4 text-white/60 transition-colors hover:bg-white/8 hover:text-white"
                                        aria-label={`Details for ${row.ticker}`}
                                    >
                                        <ChevronRight className="h-4 w-4" />
                                    </button>
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>
            </div>

            <div className="flex flex-col gap-4 border-t border-white/5 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-[12px] text-white/45">{footerLeft}</p>
                <div className="flex flex-wrap items-center gap-2">
                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="text-txt-muted"
                        disabled={safePage <= 1}
                        onClick={() => setPage((p) => Math.max(1, p - 1))}
                    >
                        Previous
                    </Button>
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                        <Button
                            key={p}
                            type="button"
                            size="sm"

                            variant={p === safePage ? "outline" : "ghost"}
                            className={cn(
                                "h-8 min-w-8 px-2",
                                p !== safePage && "text-txt-muted",
                                p === safePage && "text-white",
                            )}
                            onClick={() => setPage(p)}
                        >
                            {p}
                        </Button>
                    ))}
                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="text-txt-muted"
                        disabled={safePage >= totalPages}
                        onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    >
                        Next
                    </Button>
                </div>
            </div>
        </Card>
    );
}

export function StablecoinUniverseTable(props: StablecoinUniverseTableProps = {}) {
    const { mode = "stablecoins" } = props;
    if (mode === "assets") {
        return (
            <StablecoinUniverseAssetsTable
                title={props.title ?? "All Assets"}
                assetRows={props.assetRows}
                distributedCount={props.distributedCount}
                representedCount={props.representedCount}
                allCount={props.allCount}
                showStablecoinsToggle={props.showStablecoinsToggle}
                includeStablecoins={props.includeStablecoins}
                onIncludeStablecoinsChange={props.onIncludeStablecoinsChange}
            />
        );
    }

    return (
        <StablecoinUniverseStablecoinsTable
            rows={props.rows}
            title={props.title ?? "Stablecoin Universe"}
            showFilters={props.showFilters ?? true}
            showDownload={props.showDownload ?? true}
        />
    );
}
