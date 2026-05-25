"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { SortTableHeader, type SortDir } from "@/components/dashboard/sort-table-header";
import { DataExportDropdown } from "@/components/dashboard/data-export-dropdown";
import { exportToCsv, exportToExcel, exportElementToImage } from "@/lib/utils/export";
import { cn } from "@/lib/utils";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";

const ITEMS_PER_PAGE = 25;
const TOTAL_RESULTS = 2099;

type SortKey = "asset" | "issuer" | "totalValue" | "holders" | "ch24" | "y7";

export type TokenizedStockRow = {
    id: string;
    sortIndex?: number;
    assetName: string;
    assetSub: string;
    issuer: string;
    networks: { id: string; icon: string; alt: string }[];
    totalValueB: number;
    holders: number;
    change24h: number;
    yield7d: number;
    childRows?: TokenizedStockRow[];
};

export type TokenizedStocksUniverseTableProps = {
    rows?: TokenizedStockRow[];
    totalResults?: number;
};

function formatValueB(n: number): string {
    return `$${n.toFixed(2)}B`;
}

function formatHolders(n: number): string {
    if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
    if (n >= 1_000) return `${(n / 1_000).toFixed(2)}K`;
    return String(n);
}

function PctCell({ value }: { value: number }) {
    if (value === 0) return <span className="text-white/45">—</span>;
    const up = value > 0;
    return (
        <span
            className={cn(
                "text-[13.5px] font-medium tabular-nums",
                up ? "text-[#4CAF82]" : "text-[#D66565]",
            )}
        >
            {up ? "↑ " : "↓ "}
            {Math.abs(value).toFixed(2)}%
        </span>
    );
}

function buildStaticRows(): TokenizedStockRow[] {
    const eth = { id: "eth", icon: "/assets/icons/ether.svg", alt: "Ethereum" };
    const poly = { id: "poly", icon: "/assets/icons/ether.svg", alt: "Polygon" };
    const sol = { id: "sol", icon: "/assets/icons/usd.svg", alt: "Solana" };
    const bnb = { id: "bnb", icon: "/assets/icons/usd.svg", alt: "BNB Chain" };

    return [
        {
            id: "1",
            sortIndex: 1,
            assetName: "Tesla Tokenized Stock",
            assetSub: "Circle International",
            issuer: "Backed Assets GmbH",
            networks: [eth, poly],
            totalValueB: 142.6,
            holders: 105_000,
            change24h: 0.42,
            yield7d: 0.18,
        },
        {
            id: "2",
            sortIndex: 2,
            assetName: "NVIDIA Tokenized Stock",
            assetSub: "Mobile App Studios",
            issuer: "Mobile App Studios",
            networks: [eth, sol],
            totalValueB: 128.4,
            holders: 92_400,
            change24h: -0.31,
            yield7d: 0.22,
        },
        {
            id: "3",
            sortIndex: 3,
            assetName: "Apple Tokenized Stock",
            assetSub: "Backed Finance",
            issuer: "Backed Assets GmbH",
            networks: [eth, bnb],
            totalValueB: 118.9,
            holders: 88_200,
            change24h: 0.15,
            yield7d: -0.04,
        },
        {
            id: "4",
            sortIndex: 4,
            assetName: "Microsoft Tokenized Stock",
            assetSub: "Ondo Tokenized Equities",
            issuer: "Ondo Finance",
            networks: [eth],
            totalValueB: 96.3,
            holders: 71_500,
            change24h: 0.08,
            yield7d: 0.11,
        },
        {
            id: "5",
            sortIndex: 5,
            assetName: "Amazon Tokenized Stock",
            assetSub: "Securitize Markets",
            issuer: "Securitize",
            networks: [eth, poly],
            totalValueB: 84.1,
            holders: 64_800,
            change24h: -0.12,
            yield7d: 0.05,
        },
        {
            id: "6",
            sortIndex: 6,
            assetName: "Meta Tokenized Stock",
            assetSub: "Tokeny Solutions",
            issuer: "Tokeny Solutions",
            networks: [poly, sol],
            totalValueB: 72.5,
            holders: 58_300,
            change24h: 0.27,
            yield7d: -0.09,
        },
        {
            id: "7",
            sortIndex: 7,
            assetName: "Alphabet Tokenized Stock",
            assetSub: "Circle International",
            issuer: "Backed Assets GmbH",
            networks: [eth, sol, bnb],
            totalValueB: 68.2,
            holders: 54_100,
            change24h: 0.19,
            yield7d: 0.14,
        },
        {
            id: "8",
            sortIndex: 8,
            assetName: "Broadcom Tokenized Stock",
            assetSub: "xStocks Program",
            issuer: "xStocks",
            networks: [sol],
            totalValueB: 54.7,
            holders: 41_900,
            change24h: -0.22,
            yield7d: 0.31,
        },
        {
            id: "9",
            sortIndex: 9,
            assetName: "JPMorgan Tokenized Stock",
            assetSub: "Backed Finance",
            issuer: "JPMorgan Onyx",
            networks: [eth, poly],
            totalValueB: 49.8,
            holders: 38_600,
            change24h: 0.05,
            yield7d: -0.02,
        },
        {
            id: "10",
            sortIndex: 10,
            assetName: "AMD Tokenized Stock",
            assetSub: "Mobile App Studios",
            issuer: "Mobile App Studios",
            networks: [bnb, eth],
            totalValueB: 44.2,
            holders: 35_200,
            change24h: 0.61,
            yield7d: 0.08,
        },
        {
            id: "11",
            sortIndex: 11,
            assetName: "Netflix Tokenized Stock",
            assetSub: "Securitize Markets",
            issuer: "Securitize",
            networks: [eth],
            totalValueB: 38.9,
            holders: 29_400,
            change24h: -0.08,
            yield7d: 0.12,
        },
        {
            id: "12",
            sortIndex: 12,
            assetName: "Costco Tokenized Stock",
            assetSub: "Circle International",
            issuer: "Backed Assets GmbH",
            networks: [poly],
            totalValueB: 33.5,
            holders: 26_800,
            change24h: 0.11,
            yield7d: -0.11,
        },
    ];
}

function padRows(staticRows: TokenizedStockRow[]): TokenizedStockRow[] {
    const issuers = ["Backed Assets GmbH", "Mobile App Studios", "Tokeny Solutions", "Securitize", "Ondo Finance"];
    const out = [...staticRows];
    let i = out.length;
    while (out.length < TOTAL_RESULTS) {
        const n = i + 1;
        out.push({
            id: String(n),
            sortIndex: n,
            assetName: `Synthetic Equity ${n}`,
            assetSub: `Program Entity ${(n % 18) + 1}`,
            issuer: issuers[n % issuers.length]!,
            networks: [
                { id: "eth", icon: "/assets/icons/ether.svg", alt: "Ethereum" },
                ...(n % 3 === 0
                    ? [{ id: "poly", icon: "/assets/icons/ether.svg", alt: "Polygon" }]
                    : []),
            ],
            totalValueB: Number((0.65 + (n % 210) * 0.09 + (n % 11) * 0.015).toFixed(2)),
            holders: 8_000 + ((n * 719) % 480_000),
            change24h: Number((((n % 11) - 5) * 0.06).toFixed(2)),
            yield7d: Number((((n % 7) - 3) * 0.04).toFixed(2)),
        });
        i += 1;
    }
    return out;
}

export function buildTokenizedStockRows(): TokenizedStockRow[] {
    return padRows(buildStaticRows());
}

export function TokenizedStocksUniverseTable({
    rows,
    totalResults,
}: TokenizedStocksUniverseTableProps = {}) {
    const baseRows = useMemo(
        () => rows ?? [],
        [rows],
    );
    const [sortKey, setSortKey] = useState<SortKey>("asset");
    const [sortDir, setSortDir] = useState<SortDir>("asc");
    const [userHasSorted, setUserHasSorted] = useState(false);
    const [page, setPage] = useState(1);
    const [expanded, setExpanded] = useState<Set<string>>(() => new Set());
    const [isExporting, setIsExporting] = useState(false);
    const tableRef = useRef<HTMLDivElement>(null);

    const sortedRows = useMemo(() => {
        const copy = [...baseRows];
        if (!userHasSorted) {
            copy.sort((a, b) => (a.sortIndex ?? 0) - (b.sortIndex ?? 0));
            return copy;
        }
        const dir = sortDir === "asc" ? 1 : -1;
        copy.sort((a, b) => {
            let cmp = 0;
            switch (sortKey) {
                case "asset":
                    cmp = a.assetName.localeCompare(b.assetName);
                    break;
                case "issuer":
                    cmp = a.issuer.localeCompare(b.issuer);
                    break;
                case "totalValue":
                    cmp = a.totalValueB - b.totalValueB;
                    break;
                case "holders":
                    cmp = a.holders - b.holders;
                    break;
                case "ch24":
                    cmp = a.change24h - b.change24h;
                    break;
                case "y7":
                    cmp = a.yield7d - b.yield7d;
                    break;
                default:
                    cmp = 0;
            }
            return cmp * dir;
        });
        return copy;
    }, [baseRows, sortKey, sortDir, userHasSorted]);

    const resolvedTotalResults = totalResults ?? baseRows.length;
    const totalPages = Math.max(1, Math.ceil(resolvedTotalResults / ITEMS_PER_PAGE));
    const safePage = Math.min(page, totalPages);

    const pageButtonNumbers = useMemo(() => {
        if (totalPages <= 7) {
            return Array.from({ length: totalPages }, (_, i) => i + 1);
        }
        const max = 5;
        const half = Math.floor(max / 2);
        let start = Math.max(1, safePage - half);
        const end = Math.min(totalPages, start + max - 1);
        if (end - start + 1 < max) start = Math.max(1, end - max + 1);
        return Array.from({ length: end - start + 1 }, (_, i) => start + i);
    }, [totalPages, safePage]);

    const pageParents = useMemo(() => {
        const start = (safePage - 1) * ITEMS_PER_PAGE;
        return sortedRows.slice(start, start + ITEMS_PER_PAGE);
    }, [sortedRows, safePage]);

    const displayRows = useMemo(() => {
        const out: { row: TokenizedStockRow; depth: number }[] = [];
        for (const p of pageParents) {
            out.push({ row: p, depth: 0 });
            if (p.childRows?.length && expanded.has(p.id)) {
                for (const c of p.childRows) {
                    out.push({ row: c, depth: 1 });
                }
            }
        }
        return out;
    }, [pageParents, expanded]);

    const toggleSort = (key: SortKey) => {
        setUserHasSorted(true);
        if (sortKey === key) {
            setSortDir((d) => (d === "asc" ? "desc" : "asc"));
        } else {
            setSortKey(key);
            setSortDir(key === "asset" || key === "issuer" ? "asc" : "desc");
        }
    };

    const toggleExpand = (id: string) => {
        setExpanded((prev) => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });
    };

    const handleExport = useCallback(
        async (format: "csv" | "excel" | "png" | "svg") => {
            const header = ["Asset", "SubLabel", "Issuer", "Networks", "TotalValueB", "Holders", "Chg24h", "Yield7d"];
            const dataRows: (string | number)[][] = [];
            const addRow = (r: TokenizedStockRow) => {
                dataRows.push([
                    r.assetName,
                    r.assetSub,
                    r.issuer,
                    r.networks.map((n) => n.alt).join(";"),
                    r.totalValueB,
                    r.holders,
                    r.change24h,
                    r.yield7d,
                ]);
                r.childRows?.forEach(addRow);
            };
            sortedRows.forEach(addRow);

            if (format === "csv") {
                exportToCsv("tokenized-stocks-universe.csv", header, dataRows);
            } else if (format === "excel") {
                exportToExcel("tokenized-stocks-universe.xls", header, dataRows);
            } else if (format === "png" || format === "svg") {
                const element = tableRef.current;
                if (!element) return;
                setIsExporting(true);
                try {
                    await exportElementToImage(element, format, "tokenized-stocks-universe");
                } finally {
                    setIsExporting(false);
                }
            }
        },
        [sortedRows],
    );



    const rangeStart = (safePage - 1) * ITEMS_PER_PAGE + 1;
    const rangeEnd = Math.min(safePage * ITEMS_PER_PAGE, resolvedTotalResults);
    const footerStatus = `Showing ${rangeStart} to ${rangeEnd} of ${resolvedTotalResults.toLocaleString("en-US")} results`;

    return (
        <Card ref={tableRef} className="flex flex-col rounded-[16px] border-border-subtle">
            <div className="flex flex-col gap-4 border-b border-white/5 px-5 pb-4 pt-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                        <h3 className="text-[17px] font-bold text-white">Tokenized Stocks</h3>
                        <p className="text-[13px] text-white/50">
                            Tokenized single-name equities and equity wrappers by issuer and network
                        </p>
                    </div>
                    <DataExportDropdown onExport={handleExport} loading={isExporting} />
                </div>
            </div>

            <div className="custom-scrollbar overflow-x-auto">
                <Table className="min-w-[1080px]">
                    <TableHeader className="border-none">
                        <TableRow className="border-none hover:bg-transparent">
                            <TableHead className="h-auto w-12 px-4 py-4" aria-label="Expand" />
                            <TableHead className="h-auto px-4 py-4">
                                <SortTableHeader
                                    label="Asset"
                                    active={userHasSorted && sortKey === "asset"}
                                    dir={sortDir}
                                    onClick={() => toggleSort("asset")}
                                />
                            </TableHead>
                            <TableHead className="h-auto px-4 py-4">
                                <SortTableHeader
                                    label="Issuer"
                                    active={userHasSorted && sortKey === "issuer"}
                                    dir={sortDir}
                                    onClick={() => toggleSort("issuer")}
                                />
                            </TableHead>
                            <TableHead className="h-auto px-4 py-4 text-[13px] font-normal text-white/50">
                                Network
                            </TableHead>
                            <TableHead className="h-auto px-4 py-4 text-right">
                                <div className="flex justify-end">
                                    <SortTableHeader
                                        label="Total Value"
                                        active={userHasSorted && sortKey === "totalValue"}
                                        dir={sortDir}
                                        onClick={() => toggleSort("totalValue")}
                                        className="text-right"
                                    />
                                </div>
                            </TableHead>
                            <TableHead className="h-auto px-4 py-4 text-right">
                                <div className="flex justify-end">
                                    <SortTableHeader
                                        label="Holders"
                                        active={userHasSorted && sortKey === "holders"}
                                        dir={sortDir}
                                        onClick={() => toggleSort("holders")}
                                        className="text-right"
                                    />
                                </div>
                            </TableHead>
                            <TableHead className="h-auto px-4 py-4 text-right">
                                <div className="flex justify-end">
                                    <SortTableHeader
                                        label="24h Change"
                                        active={userHasSorted && sortKey === "ch24"}
                                        dir={sortDir}
                                        onClick={() => toggleSort("ch24")}
                                        className="text-right"
                                    />
                                </div>
                            </TableHead>
                            <TableHead className="h-auto px-5 py-4 text-right">
                                <div className="flex justify-end">
                                    <SortTableHeader
                                        label="7D Yield"
                                        active={userHasSorted && sortKey === "y7"}
                                        dir={sortDir}
                                        onClick={() => toggleSort("y7")}
                                        className="text-right"
                                    />
                                </div>
                            </TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {displayRows.map(({ row, depth }) => {
                            const hasChildren = Boolean(row.childRows?.length);
                            const isTop = depth === 0;
                            const isOpen = expanded.has(row.id);

                            return (
                                <TableRow
                                    key={`${row.id}-${depth}`}
                                    className={cn(
                                        "border-b border-white/5 transition-colors hover:bg-white/[0.02]",
                                        depth === 1 && "bg-white/[0.02]",
                                    )}
                                >
                                    <TableCell className="px-4 py-[18px]">
                                        {isTop ? (
                                            <button
                                                type="button"
                                                onClick={() => hasChildren && toggleExpand(row.id)}
                                                className={cn(
                                                    "flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-white/10 bg-white/[0.04] text-white/70 transition-colors hover:bg-white/[0.08] hover:text-white",
                                                    !hasChildren && "cursor-default opacity-90",
                                                )}
                                                aria-expanded={hasChildren ? isOpen : undefined}
                                                aria-label={hasChildren ? (isOpen ? "Collapse" : "Expand") : "Row"}
                                            >
                                                {hasChildren && isOpen ? (
                                                    <ChevronDown className="h-4 w-4" />
                                                ) : (
                                                    <ChevronRight className="h-4 w-4" />
                                                )}
                                            </button>
                                        ) : (
                                            <span className="inline-block w-8" aria-hidden />
                                        )}
                                    </TableCell>
                                    <TableCell className={cn("px-4 py-[18px]", depth === 1 && "pl-8")}>
                                        <div className="min-w-0">
                                            <div className="text-[13.5px] font-semibold text-white">{row.assetName}</div>
                                            <div className="text-[12px] text-white/45">{row.assetSub}</div>
                                        </div>
                                    </TableCell>
                                    <TableCell className="px-4 py-[18px] text-[13.5px] text-white/90">{row.issuer}</TableCell>
                                    <TableCell className="px-4 py-[18px]">
                                        <div className="flex items-center pl-1">
                                            {row.networks.map((n, idx) => (
                                                <div
                                                    key={`${row.id}-${n.id}-${idx}`}
                                                    className={cn(
                                                        "relative h-7 w-7 overflow-hidden rounded-full border border-white/15 bg-card-tertiary",
                                                        idx > 0 && "-ml-2",
                                                    )}
                                                    style={{ zIndex: row.networks.length - idx }}
                                                >
                                                    <img
                                                        src={n.icon}
                                                        alt={n.alt}
                                                        width={28}
                                                        height={28}
                                                        className="h-full w-full object-cover"
                                                        loading="lazy"
                                                        decoding="async"
                                                    />
                                                </div>
                                            ))}
                                        </div>
                                    </TableCell>
                                    <TableCell className="px-4 py-[18px] text-right text-[13.5px] text-white/90 tabular-nums">
                                        {formatValueB(row.totalValueB)}
                                    </TableCell>
                                    <TableCell className="px-4 py-[18px] text-right text-[13.5px] text-white/90 tabular-nums">
                                        {formatHolders(row.holders)}
                                    </TableCell>
                                    <TableCell className="px-4 py-[18px] text-right">
                                        <PctCell value={row.change24h} />
                                    </TableCell>
                                    <TableCell className="px-5 py-[18px] text-right">
                                        <PctCell value={row.yield7d} />
                                    </TableCell>
                                </TableRow>
                            );
                        })}
                    </TableBody>
                </Table>
            </div>

            <div className="flex flex-col gap-4 border-t border-white/5 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-[12px] text-white/45">{footerStatus}</p>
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
                    {pageButtonNumbers.map((p) => (
                        <Button
                            key={p}
                            type="button"
                            size="sm"
                            variant={p === safePage ? "outline" : "ghost"}
                            className={cn("h-8 min-w-8 px-2", p !== safePage && "text-txt-muted")}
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
