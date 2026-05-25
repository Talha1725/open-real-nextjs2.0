"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { ArrowUpDown, ChevronDown, ExternalLink, Filter, Search } from "lucide-react";
import Image from "next/image";
import { Drawer, DrawerBody, DrawerContent, DrawerFooter, DrawerHeader, useDisclosure } from "@heroui/react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { SortTableHeader } from "@/components/dashboard/sort-table-header";
import { DataExportDropdown } from "@/components/dashboard/data-export-dropdown";
import { exportToCsv, exportToExcel, exportElementToImage } from "@/lib/utils/export";
import {
    AssetFiltersModal,
    type AssetFilterState,
    isDefaultAssetTableFilters,
} from "@/components/dashboard/asset-screener/asset-filters-modal";
import { TablePagination } from "@/components/common/table-pagination";
import { cn } from "@/lib/utils";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Checkbox } from "@/components/ui/checkbox";

const DEFAULT_PAGE_SIZE = 5;
const DEFAULT_TOTAL_RESULTS = 248;
type SortKey = "asset" | "marketValue" | "yieldApy" | "holders" | "change7d" | "change7dApy" | "type";
type SortDir = "asc" | "desc";

export type TokenizedAssetRow = {
    id: string;
    assetClassKey?: string;
    listingStatus?: string;
    assetSymbol: string;
    assetName: string;
    assetSubtitle: string;
    marketValueB: number;
    yieldApyPct: number;
    holders: number;
    change7dPct: number;
    change7dApyPct: number;
    type: string;
    assetIconSrc?: string;
    externalHref?: string;
    drawerStatus?: string;
    drawerAbout?: string;
    drawerIssuerManager?: string;
    drawerJurisdiction?: string;
    drawerMinInvestment?: string;
    drawerMaturity?: string;
    drawerCreditRating?: string;
    drawerLastUpdated?: string;
    drawerTags?: string[];
    drawerPriceTrend?: number[];
};

export type TokenizedAssetsUniverseTableProps = {
    title?: string;
    subtitle?: string;
    rows?: TokenizedAssetRow[];
    downloadFileName?: string;
    totalResults?: number;
    itemsPerPage?: number;
    assetClassFilterOptions?: Array<{ key: string; label: string }>;
    onFilteredRowCountChange?: (visibleCount: number) => void;
};

const fmtB = (v: number) => `$${v.toFixed(1)}B`;
const fmtPct = (v: number) => (v === 0 ? "0.00%" : `${v > 0 ? "+" : "-"}${Math.abs(v).toFixed(2)}%`);
const fmtRate = (v: number) => `${Math.abs(v).toFixed(1)}%`;
const fmtHolders = (v: number) => (v >= 1_000_000 ? `${(v / 1_000_000).toFixed(1)}M` : v >= 1_000 ? `${(v / 1_000).toFixed(1)}K` : String(v));

function coercePriceTrend(raw: unknown): number[] {
    if (!Array.isArray(raw)) return [];
    const out: number[] = [];
    for (const v of raw) {
        const n = typeof v === "number" ? v : Number(v);
        if (Number.isFinite(n)) out.push(n);
    }
    return out;
}

/** When the API omits drawerPriceTrend (e.g. stablecoins), build a 12-point sparkline from 7D change. */
function buildSyntheticPriceTrend(change7dPct: number, points = 12): number[] {
    const n = Math.max(2, points);
    const start = 100;
    const end = start * (1 + change7dPct / 100);
    const amplitude = Math.max(Math.abs(change7dPct) * 0.12 + 0.08, 0.06);
    const out: number[] = [];
    for (let i = 0; i < n; i++) {
        const t = i / (n - 1);
        const linear = start + (end - start) * t;
        const wave = Math.sin(t * Math.PI * 2.75) * amplitude + Math.sin(t * Math.PI * 5.1) * (amplitude * 0.35);
        out.push(linear + wave);
    }
    return out;
}

function trendGeometry(values: number[]) {
    if (!values.length) return { line: "", area: "", x: 160, y: 60 };
    const width = 320, height = 120, paddingY = 8;
    const min = Math.min(...values), max = Math.max(...values), range = Math.max(max - min, 0.0001);
    const pts = values.map((value, i) => {
        const x = values.length === 1 ? width / 2 : (i / (values.length - 1)) * width;
        const y = height - paddingY - ((value - min) / range) * (height - paddingY * 2);
        return { x, y };
    });
    const line = pts.map((p, i) => `${i ? "L" : "M"} ${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join(" ");
    let peakIndex = 0;
    for (let i = 1; i < pts.length; i++) {
        if (pts[i]!.y < pts[peakIndex]!.y) peakIndex = i;
    }
    const peak = pts[peakIndex]!;
    const last = pts[pts.length - 1]!;
    const area = [`M ${pts[0]!.x.toFixed(2)} ${height - 2}`, ...pts.map((p) => `L ${p.x.toFixed(2)} ${p.y.toFixed(2)}`), `L ${last.x.toFixed(2)} ${height - 2}`, "Z"].join(" ");
    return { line, area, x: peak.x, y: peak.y };
}

function expandRows(rows: TokenizedAssetRow[], totalResults: number): TokenizedAssetRow[] {
    if (!rows.length) return [];
    if (rows.length >= totalResults) return rows.slice(0, totalResults);
    const out = [...rows];
    for (let i = 0; out.length < totalResults; i += 1) out.push({ ...rows[i % rows.length]!, id: `${rows[i % rows.length]!.id}-${out.length + 1}` });
    return out;
}

function filterRows(rows: TokenizedAssetRow[], query: string): TokenizedAssetRow[] {
    const q = query.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((row) => [row.assetSymbol, row.assetName, row.assetSubtitle, row.type, row.drawerIssuerManager, row.drawerJurisdiction, row.drawerAbout, row.drawerTags?.join(" ")].filter(Boolean).join(" ").toLowerCase().includes(q));
}

function applyTableFilters(
    rows: TokenizedAssetRow[],
    filters: AssetFilterState | null,
): TokenizedAssetRow[] {
    if (!filters) return rows;
    const yMin = Number.parseFloat(filters.yieldMin);
    const yMax = Number.parseFloat(filters.yieldMax);
    const mMin = Number.parseFloat(filters.marketMin);
    const mMaxRaw = filters.marketMax.trim();
    const mMaxParsed = Number.parseFloat(mMaxRaw);
    const yieldLo = Number.isFinite(yMin) ? yMin : 0;
    const yieldHi = Number.isFinite(yMax) ? yMax : 100;
    const marketLo = Number.isFinite(mMin) ? mMin : 0;
    const marketHi =
        mMaxRaw === "" || !Number.isFinite(mMaxParsed)
            ? Number.POSITIVE_INFINITY
            : mMaxParsed;

    return rows.filter((row) => {
        if (filters.assetClasses.length > 0) {
            const k = row.assetClassKey ?? "";
            if (!filters.assetClasses.includes(k)) return false;
        }
        if (filters.statuses.length > 0) {
            const st = row.listingStatus ?? "";
            if (!filters.statuses.includes(st)) return false;
        }
        if (row.yieldApyPct < yieldLo || row.yieldApyPct > yieldHi) return false;
        const mvMil = row.marketValueB * 1000;
        if (mvMil < marketLo || mvMil > marketHi) return false;
        return true;
    });
}

function AssetDetailDrawer({ row, isOpen, onOpenChange }: { row: TokenizedAssetRow | null; isOpen: boolean; onOpenChange: (open: boolean) => void; }) {
    const uid = useId().replace(/:/g, "");
    const fillId = `asset-trend-fill-${uid}`;
    const glowId = `asset-trend-glow-${uid}`;
    const tags = row?.drawerTags ?? [];
    const coerced = coercePriceTrend(row?.drawerPriceTrend);
    const trend =
        coerced.length >= 2 ? coerced : buildSyntheticPriceTrend(row?.change7dPct ?? 0, 12);
    const { line, area, x, y } = trendGeometry(trend);
    const delta = fmtPct(row?.change7dPct ?? 0);
    const trendUp = (row?.change7dPct ?? 0) >= 0;
    const aboutText = row?.drawerAbout?.trim() || "No description available for this asset.";
    const issuerDisplay =
        row?.drawerIssuerManager?.trim() ||
        row?.assetSubtitle?.trim() ||
        row?.assetName ||
        "—";

    return (
        <Drawer
            isOpen={isOpen}
            onOpenChange={onOpenChange}
            placement="right"
            scrollBehavior="inside"
            backdrop="blur"
            classNames={{
                base: "max-w-full md:max-w-[520px] h-[100dvh] max-h-[100dvh]",
                backdrop: "bg-black/35",
                closeButton: "right-4 top-4 z-20 cursor-pointer",
            }}
        >
            <DrawerContent className="flex h-full max-h-dvh flex-col overflow-hidden border-l border-white/5 bg-card-tertiary shadow-[0_0_104px_color-mix(in_srgb,var(--color-primary)_22%,transparent)]">
                {(onClose) => (
                    <>
                        
                        <DrawerHeader className="relative z-10 shrink-0 flex flex-col gap-4 border-b border-white/5 px-5 pb-4 pt-5">
                            <div className="flex items-start justify-between gap-4">
                                <div className="min-w-0">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="inline-flex items-center rounded-md border border-white/10 shadow-[inset_0_1px_10px_rgba(255,255,255,0.08),0_1px_2px_rgba(0,0,0,0.45)]!  px-2.5 py-1 text-[11px] font-medium text-white/75">{row?.type.replace(/^#/, "") ?? "Asset"}</span>
                                        <span className="inline-flex items-center rounded-md border border-white/10 shadow-[inset_0_1px_10px_rgba(255,255,255,0.08),0_1px_2px_rgba(0,0,0,0.45)]!  px-2.5 py-1 text-[11px] font-medium text-green-400">{row?.drawerStatus ?? "Active"}</span>
                                    </div>
                                    <h2 className="mt-3 truncate text-[22px] font-semibold tracking-tight text-white">{row?.assetName ?? "Asset Detail"}</h2>
                                    <p className="mt-1 truncate text-[13px] text-white/55">{row?.assetSubtitle ?? "No asset subtitle available"}</p>
                                </div>
                                
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                <div className="rounded-[16px] border border-white/5 bg-card px-3 py-3"><p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-white">Market Value</p><p className="mt-2 text-[18px] font-semibold text-white">{fmtB(row?.marketValueB ?? 0)}</p></div>
                                <div className="rounded-[16px] border border-white/5 bg-card px-3 py-3"><p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-white">Token Holders</p><p className="mt-2 text-[18px] font-semibold text-white">{fmtHolders(row?.holders ?? 0)}</p></div>
                                <div className="rounded-[16px] border border-white/5 bg-card px-3 py-3"><p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-white">Yield / APY</p><p className="mt-2 text-[18px] font-semibold text-green-400 ">{fmtPct(row?.yieldApyPct ?? 0)}</p></div>
                                <div className="rounded-[16px] border border-white/5 bg-card px-3 py-3"><p className="text-[10px] uppercase tracking-[0.14em] font-semibold text-white">7D Change</p><p className={cn("mt-2 text-[18px] font-semibold tabular-nums", (row?.change7dPct ?? 0) > 0 && "text-green-400", (row?.change7dPct ?? 0) < 0 && "text-[#D66565]", (row?.change7dPct ?? 0) === 0 && "text-white")}>{fmtPct(row?.change7dPct ?? 0)}</p></div>
                            </div>
                        </DrawerHeader>
                        <DrawerBody className="relative z-10 min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-5">
                            <div className="rounded-[18px] border border-white/5 bg-card ">
                                <div className=" flex items-start justify-between gap-3 p-4">
                                    <div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-white">12-Period Price Trend</p>
                                    </div>
                                    <div className={cn("text-[12px] font-semibold tabular-nums", trendUp ? "text-[#4CAF82]" : "text-[#D66565]")}>{delta}</div>
                                </div>
                                <div className="relative h-[160px] w-full overflow-hidden rounded-[16px] bg-black/20">
                                    <svg
                                        viewBox="0 0 320 120"
                                        preserveAspectRatio="none"
                                        className="relative z-10 h-full w-full"
                                        aria-hidden
                                    >
                                        <defs>
                                            <linearGradient id={fillId} x1="0" x2="0" y1="0" y2="1">
                                                <stop offset="0%" stopColor="rgba(34,197,94,0.35)" />
                                                <stop offset="100%" stopColor="rgba(34,197,94,0)" />
                                            </linearGradient>
                                            <filter id={glowId} x="-50%" y="-50%" width="200%" height="200%">
                                                <feGaussianBlur stdDeviation="4" result="coloredBlur" />
                                                <feMerge>
                                                    <feMergeNode in="coloredBlur" />
                                                    <feMergeNode in="SourceGraphic" />
                                                </feMerge>
                                            </filter>
                                        </defs>
                                        {line ? (
                                            <>
                                                <path d={area} fill={`url(#${fillId})`} opacity="0.65" />
                                                <path
                                                    d={line}
                                                    fill="none"
                                                    stroke="#22C55E"
                                                    strokeWidth="2.5"
                                                    strokeLinecap="round"
                                                    strokeLinejoin="round"
                                                />
                                                <circle cx={x} cy={y} r="9" fill="rgba(34,197,94,0.18)" filter={`url(#${glowId})`} />
                                                <circle cx={x} cy={y} r="4.5" fill="#F4FFF0" />
                                            </>
                                        ) : null}
                                    </svg>
                                </div>
                            </div>
                            <section className="space-y-3"><div><p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white">About</p><p className="mt-2 text-[13px] leading-6 text-white">{aboutText}</p></div></section>
                            <section className="space-y-3">
                                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white">Instrument Details</p>
                                <div className="overflow-hidden rounded-[16px] border border-white/5 ">
                                    {[
                                        ["Issuer / Manager", issuerDisplay],
                                        ["Jurisdiction", row?.drawerJurisdiction ?? "—"],
                                        ["Min. Investment", row?.drawerMinInvestment ?? "—"],
                                        ["Maturity", row?.drawerMaturity ?? "—"],
                                        ["Credit Rating", row?.drawerCreditRating ?? "—"],
                                        ["Last Updated", row?.drawerLastUpdated ?? "—"],
                                    ].map(([label, value], index) => <div key={label} className={cn("flex items-center justify-between gap-4 px-4 py-3",index % 2 !== 0 && "bg-card", index !== 5 && "border-b border-white/5")}><span className="text-[13px] text-white/45">{label}</span><span className="text-right text-[13px] font-medium text-white/88">{value}</span></div>)}
                                </div>
                            </section>
                            <section className="space-y-3">
                                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white">Tags</p>
                                <div className="flex flex-wrap gap-2">{tags.length ? tags.map((tag) => <span key={tag} className="inline-flex items-center rounded-md border border-white/10 shadow-[inset_0_1px_10px_rgba(255,255,255,0.08),0_1px_2px_rgba(0,0,0,0.45)]! px-3 py-1 text-[11px] text-white/75">{tag}</span>) : <span className="text-[13px] text-white/45">No tags available</span>}</div>
                            </section>
                        </DrawerBody>
                        <DrawerFooter className="relative z-10 shrink-0 flex flex-col gap-3 border-t border-white/5 px-5 py-4 w-full">
                            <Button color="primary" className="h-11 w-full gap-2 rounded-xl text-white text-[13px]" onClick={() => { if (row?.externalHref) { window.open(row.externalHref, "_blank", "noopener,noreferrer"); return; } onClose(); }}>
                                View Full Asset Detail
                                <ExternalLink className="h-4 w-4" />
                            </Button>
                        </DrawerFooter>
                    </>
                )}
            </DrawerContent>
        </Drawer>
    );
}

export function TokenizedAssetsUniverseTable({ title = "All Tokenized Assets", subtitle, rows = [], downloadFileName = "tokenized-assets.csv", totalResults = DEFAULT_TOTAL_RESULTS, itemsPerPage = DEFAULT_PAGE_SIZE, assetClassFilterOptions, onFilteredRowCountChange, }: TokenizedAssetsUniverseTableProps) {
    const [page, setPage] = useState(1);
    const [sortKey, setSortKey] = useState<SortKey>("marketValue");
    const [sortDir, setSortDir] = useState<SortDir>("desc");
    const [searchQuery, setSearchQuery] = useState("");
    const [modalFilters, setModalFilters] = useState<AssetFilterState | null>(null);
    const [selectedRowIds, setSelectedRowIds] = useState<Set<string>>(() => new Set());
    const [selectedRow, setSelectedRow] = useState<TokenizedAssetRow | null>(null);
    const [isExporting, setIsExporting] = useState(false);
    const tableRef = useRef<HTMLDivElement>(null);
    const { isOpen: isFilterModalOpen, onOpen: onOpenFilterModal, onOpenChange: onFilterModalOpenChange } = useDisclosure();
    const { isOpen, onOpen, onClose } = useDisclosure();

    const expandedRows = useMemo(() => expandRows(rows, totalResults), [rows, totalResults]);
    const modalFiltered = useMemo(
        () => applyTableFilters(expandedRows, modalFilters),
        [expandedRows, modalFilters],
    );
    const filteredRows = useMemo(() => filterRows(modalFiltered, searchQuery), [modalFiltered, searchQuery]);

    useEffect(() => {
        onFilteredRowCountChange?.(filteredRows.length);
    }, [filteredRows.length, onFilteredRowCountChange]);
    const sortedRows = useMemo(() => {
        const copy = [...filteredRows];
        const dir = sortDir === "asc" ? 1 : -1;
        copy.sort((a, b) => {
            let cmp = 0;
            if (sortKey === "asset") cmp = a.assetSymbol.localeCompare(b.assetSymbol);
            else if (sortKey === "marketValue") cmp = a.marketValueB - b.marketValueB;
            else if (sortKey === "yieldApy") cmp = a.yieldApyPct - b.yieldApyPct;
            else if (sortKey === "holders") cmp = a.holders - b.holders;
            else if (sortKey === "change7d") cmp = a.change7dPct - b.change7dPct;
            else if (sortKey === "change7dApy") cmp = a.change7dApyPct - b.change7dApyPct;
            else if (sortKey === "type") cmp = a.type.localeCompare(b.type);
            return cmp * dir;
        });
        return copy;
    }, [filteredRows, sortDir, sortKey]);

    const totalPages = Math.max(1, Math.ceil(sortedRows.length / itemsPerPage));
    const safePage = Math.min(page, totalPages);
    const pageSlice = useMemo(() => sortedRows.slice((safePage - 1) * itemsPerPage, (safePage - 1) * itemsPerPage + itemsPerPage), [itemsPerPage, safePage, sortedRows]);
    const pageIds = useMemo(() => pageSlice.map((row) => row.id), [pageSlice]);
    const allowedIds = useMemo(() => new Set(sortedRows.map((row) => row.id)), [sortedRows]);
    const effectiveSelectedRowIds = useMemo(() => {
        if (selectedRowIds.size === 0) return selectedRowIds;
        const next = new Set<string>();
        for (const id of selectedRowIds) if (allowedIds.has(id)) next.add(id);
        return next;
    }, [allowedIds, selectedRowIds]);

    const selectedCount = effectiveSelectedRowIds.size;
    const allOnPageSelected = pageIds.length > 0 && pageIds.every((id) => effectiveSelectedRowIds.has(id));

    const toggleSelectAllOnPage = () => {
        const next = new Set(selectedRowIds);
        if (allOnPageSelected) {
            pageIds.forEach((id) => next.delete(id));
        } else {
            pageIds.forEach((id) => next.add(id));
        }
        setSelectedRowIds(next);
    };

    const toggleRowSelection = (id: string) => {
        const next = new Set(selectedRowIds);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        setSelectedRowIds(next);
    };

    const toggleSort = (key: SortKey) => {
        setPage(1);
        if (sortKey === key) return setSortDir((cur) => (cur === "asc" ? "desc" : "asc"));
        setSortKey(key);
        setSortDir(key === "asset" || key === "type" ? "asc" : "desc");
    };

    const clearSelection = useCallback(() => {
        setSelectedRowIds(new Set());
    }, []);

    const handleExport = useCallback(
        async (format: "csv" | "excel" | "png" | "svg") => {
            const header = ["Asset", "Subtitle", "MarketValueB", "YieldAPY", "Holders", "7D", "7DAPY", "Type", "IssuerManager", "Jurisdiction", "MinInvestment", "Maturity", "CreditRating", "LastUpdated", "Tags"];
            const dataRows = sortedRows.map((row) => [
                row.assetSymbol,
                row.assetSubtitle,
                row.marketValueB,
                row.yieldApyPct,
                row.holders,
                row.change7dPct,
                row.change7dApyPct,
                row.type,
                row.drawerIssuerManager ?? "",
                row.drawerJurisdiction ?? "",
                row.drawerMinInvestment ?? "",
                row.drawerMaturity ?? "",
                row.drawerCreditRating ?? "",
                row.drawerLastUpdated ?? "",
                row.drawerTags?.join(" | ") ?? "",
            ]);

            if (format === "csv") {
                exportToCsv(downloadFileName, header, dataRows);
            } else if (format === "excel") {
                exportToExcel(downloadFileName, header, dataRows);
            } else if (format === "png" || format === "svg") {
                const element = tableRef.current;
                if (!element) return;
                setIsExporting(true);
                try {
                    await exportElementToImage(element, format, downloadFileName);
                } finally {
                    setIsExporting(false);
                }
            }
        },
        [downloadFileName, sortedRows],
    );

    const footerStart = sortedRows.length === 0 ? 0 : (safePage - 1) * itemsPerPage + 1;
    const footerEnd = Math.min(safePage * itemsPerPage, sortedRows.length);

    return (
        <>
            <Card ref={tableRef} className="flex flex-col rounded-[18px] border border-white/5 shadow-lg">
                <div className="flex flex-col gap-4 border-b border-white/5 px-5 py-4">
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                        <div><h3 className="text-[20px] font-semibold text-white">{title}</h3>{subtitle ? <p className="mt-1 text-[13px] text-white/55">{subtitle}</p> : null}</div>
                        <div className="flex flex-wrap items-center gap-2">
                            <label className="relative"><Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-white/30" /><input value={searchQuery} onChange={(e) => { setSearchQuery(e.target.value); setPage(1); }} placeholder="Search assets, tickers, issuers..." className="h-9 w-[220px] rounded-lg border border-white/8 bg-white/3 pl-9 pr-3 text-[12px] text-white/75 outline-none placeholder:text-white/25 focus:border-white/15" /></label>
                            <Button type="button" variant="ghost" size="sm" className="h-9 gap-2 rounded-lg border border-white/8 bg-white/3 px-3 text-[12px] text-white/70 hover:bg-white/6" onClick={onOpenFilterModal}><Filter className="h-3.5 w-3.5" />Filters</Button>
                            <Button type="button" variant="ghost" size="sm" className="h-9 gap-2 rounded-lg border border-white/8 bg-white/3 px-3 text-[12px] text-white/70 hover:bg-white/6" onClick={() => toggleSort("marketValue")}><ArrowUpDown className="h-3.5 w-3.5" />Sort</Button>
                            <DataExportDropdown onExport={handleExport} loading={isExporting} />
                        </div>
                    </div>
                </div>
                <div className="custom-scrollbar overflow-x-auto">
                    <Table className="min-w-[1120px]">
                        <TableHeader className="bg-card-tertiary">
                            <TableRow className="border-white/5 hover:bg-transparent">
                                <TableHead className="w-10 px-3 py-4">
                                    <div className="flex items-center justify-center">
                                        <Checkbox
                                            checked={allOnPageSelected}
                                            onChange={toggleSelectAllOnPage}
                                            className="text-white"
                                            checkboxColor="#ffffff20"
                                            tickColor="#ffffff"
                                        />
                                    </div>
                                </TableHead>
                                <TableHead className="h-auto px-3 py-4"><SortTableHeader label="Asset" active={sortKey === "asset"} dir={sortDir} onClick={() => toggleSort("asset")} /></TableHead>
                                <TableHead className="h-auto px-3 py-4 text-right"><div className="flex justify-end"><SortTableHeader label="Market Value" active={sortKey === "marketValue"} dir={sortDir} onClick={() => toggleSort("marketValue")} className="justify-end" /></div></TableHead>
                                <TableHead className="h-auto px-3 py-4 text-right"><div className="flex justify-end"><SortTableHeader label="Yield / APY" active={sortKey === "yieldApy"} dir={sortDir} onClick={() => toggleSort("yieldApy")} className="justify-end" /></div></TableHead>
                                <TableHead className="h-auto px-3 py-4 text-right"><div className="flex justify-end"><SortTableHeader label="Holders" active={sortKey === "holders"} dir={sortDir} onClick={() => toggleSort("holders")} className="justify-end" /></div></TableHead>
                                <TableHead className="h-auto px-3 py-4 text-right"><div className="flex justify-end"><SortTableHeader label="7D" active={sortKey === "change7d"} dir={sortDir} onClick={() => toggleSort("change7d")} className="justify-end" /></div></TableHead>
                                <TableHead className="h-auto px-3 py-4 text-right"><div className="flex justify-end"><SortTableHeader label="7D APY" active={sortKey === "change7dApy"} dir={sortDir} onClick={() => toggleSort("change7dApy")} className="justify-end" /></div></TableHead>
                                <TableHead className="h-auto px-3 py-4"><SortTableHeader label="Type" active={sortKey === "type"} dir={sortDir} onClick={() => toggleSort("type")} /></TableHead>
                                <TableHead className="w-12 px-3 py-4" />
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {pageSlice.map((row) => (
                                <TableRow key={row.id} className="border-white/5 hover:bg-white/1.5">
                                    <TableCell className="px-3 py-[16px] align-middle">
                                        <div className="flex items-center justify-center">
                                            <Checkbox
                                                checked={effectiveSelectedRowIds.has(row.id)}
                                                onChange={() => toggleRowSelection(row.id)}
                                                className="text-white"
                                                checkboxColor="#ffffff20"
                                                tickColor="#ffffff"
                                            />
                                        </div>
                                    </TableCell>
                                    <TableCell className="px-3 py-[16px]"><div className="flex items-center gap-3"><div className="relative h-5 w-5 shrink-0 overflow-hidden rounded-full border border-white/10 bg-[#151515]"><Image src={row.assetIconSrc ?? "/assets/icons/usd.svg"} alt={row.assetSymbol} width={20} height={20} className="h-full w-full object-cover" /></div><div className="min-w-0 leading-tight"><div className="truncate text-[13px] font-medium text-white/90">{row.assetSymbol}</div><div className="truncate text-[11px] text-white/45">{row.assetSubtitle}</div></div></div></TableCell>
                                    <TableCell className="px-3 py-[16px] text-right text-[13px] font-medium tabular-nums text-white/90">{fmtB(row.marketValueB)}</TableCell>
                                    <TableCell className="px-3 py-[16px] text-right text-[13px] font-medium tabular-nums text-[#4CAF82]">{fmtPct(row.yieldApyPct)}</TableCell>
                                    <TableCell className="px-3 py-[16px] text-right text-[13px] font-medium tabular-nums text-white/90">{fmtHolders(row.holders)}</TableCell>
                                    <TableCell className={cn("px-3 py-[16px] text-right text-[13px] font-medium tabular-nums", row.change7dPct > 0 && "text-[#4CAF82]", row.change7dPct < 0 && "text-[#D66565]", row.change7dPct === 0 && "text-white/70")}>{fmtPct(row.change7dPct)}</TableCell>
                                    <TableCell className="px-3 py-[16px] text-right text-[13px] font-medium tabular-nums text-[#C9F263]">{fmtRate(row.change7dApyPct)}</TableCell>
                                    <TableCell className="px-3 py-[16px]"><span className="inline-flex items-center rounded-md border border-white/10 bg-card-tertiary px-3 py-1 text-[11px] text-white/85 shadow-[inset_0_1px_10px_rgba(255,255,255,0.08),0_1px_2px_rgba(0,0,0,0.45)]!">{row.type}</span></TableCell>
                                    <TableCell className="px-3 py-[16px]"><button type="button" className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-white/10 bg-white/4 text-white/55 transition-colors hover:bg-white/8 hover:text-white" aria-label={`Open ${row.assetSymbol}`} onClick={() => { setSelectedRow(row); onOpen(); }}><ExternalLink className="h-3.5 w-3.5" /></button></TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </div>
                <TablePagination
                    currentPage={safePage}
                    totalPages={totalPages}
                    totalItems={sortedRows.length}
                    startItem={footerStart}
                    endItem={footerEnd}
                    onPageChange={setPage}
                    itemName="assets"
                    className="border-white/5 px-5 py-4"
                />

                {selectedCount > 0 ? (
                    <div className="flex flex-col gap-3 border-t border-white/5 bg-card-tertiary/30 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                        <div className="min-w-0">
                            <p className="text-[12px] font-medium text-white/80">{selectedCount} Assets Selected</p>
                            <p className="text-[11px] text-white/45">Ready to compare</p>
                        </div>
                        <div className="flex flex-wrap items-center gap-3">
                            <Button
                                type="button"
                                className="text-[12px] text-white/55 hover:bg-white/5 hover:text-white/80"
                                variant="ghost"
                                onClick={clearSelection}
                            >
                                Clear selection
                            </Button>
                            <Button type="button" size="sm" className="h-9 rounded-lg px-4 text-[12px]">
                                Compare Assets
                            </Button>
                        </div>
                    </div>
                ) : null}
            </Card>
            <AssetFiltersModal
                isOpen={isFilterModalOpen}
                onOpenChange={onFilterModalOpenChange}
                assetClassOptions={assetClassFilterOptions}
                onApply={(next) => {
                    setModalFilters(isDefaultAssetTableFilters(next) ? null : next);
                    setPage(1);
                }}
            />
            <AssetDetailDrawer
                row={selectedRow}
                isOpen={isOpen}
                onOpenChange={(open) => {
                    if (open) onOpen();
                    else {
                        onClose();
                        setSelectedRow(null);
                    }
                }}
            />
        </>
    );
}
