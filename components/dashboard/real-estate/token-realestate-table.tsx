"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { ChevronDown, ChevronRight } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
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

const ITEMS_PER_PAGE = 15;
const TOTAL_RESULTS = 248;

type SortKey = "name" | "manager" | "propertyType" | "assetValue" | "yield7d" | "chg7d" | "apy";
type SortDir = "asc" | "desc";

type NetworkIcon = {
    id: string;
    icon: string;
    alt: string;
};

export type TokenRealEstateRow = {
    id: string;
    sortIndex?: number;
    name: string;
    subLabel: string;
    manager: string;
    propertyType: string;
    assetValueB: number;
    yield7d: number;
    change7d: number;
    apy: number;
    networks: NetworkIcon[];
    childRows?: TokenRealEstateRow[];
};

export type TokenRealEstateTableProps = {
    rows?: TokenRealEstateRow[];
    totalResults?: number;
};
const eth = { id: "eth", icon: "/assets/icons/ether.svg", alt: "Ethereum" };
const sol = { id: "sol", icon: "/assets/icons/usd.svg", alt: "Solana" };
const bnb = { id: "bnb", icon: "/assets/icons/usd.svg", alt: "BNB Chain" };

function formatValueB(value: number) {
    return `$${value.toFixed(2)}B`;
}

function formatPercent(value: number) {
    return `${Math.abs(value).toFixed(2)}%`;
}

function MetricCell({ value, positiveColor = "#4CAF82" }: { value: number; positiveColor?: string }) {
    if (value === 0) return <span className="text-[12.5px] text-white/45">-</span>;
    const isUp = value > 0;

    return (
        <span
            className="text-[12.5px] font-medium tabular-nums"
            style={{ color: isUp ? positiveColor : "#D66565" }}
        >
            {isUp ? "↑ " : "↓ "}
            {formatPercent(value)}
        </span>
    );
}

function SortLabel({
    label,
    active,
    dir,
    onClick,
}: {
    label: string;
    active: boolean;
    dir: SortDir;
    onClick: () => void;
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            className={cn(
                "inline-flex items-center gap-1 text-[11px] font-medium transition-colors",
                active ? "text-white/80" : "text-white/55 hover:text-white/80",
            )}
        >
            <span>{label}</span>
            <span className="text-[10px] leading-none">{active ? (dir === "asc" ? "↑↓" : "↓↑") : "↑↓"}</span>
        </button>
    );
}

function buildStaticRows(): TokenRealEstateRow[] {
    return [
        { id: "1", sortIndex: 1, name: "Circle USYC", subLabel: "Circle International", manager: "BlackRock", propertyType: "Industrial", assetValueB: 142.8, yield7d: 0.01, change7d: 0.01, apy: 0, networks: [eth, sol] },
        { id: "2", sortIndex: 2, name: "Nonagon USYC", subLabel: "Nonagon International", manager: "Franklin Templeton", propertyType: "Retail", assetValueB: 172.4, yield7d: -0.01, change7d: -0.01, apy: 0.02, networks: [eth, bnb] },
        { id: "3", sortIndex: 3, name: "Trapezoid USYC", subLabel: "Trapezoid International", manager: "Charles Schwab", propertyType: "Hospitality", assetValueB: 187.55, yield7d: 0.02, change7d: 0.02, apy: 0.02, networks: [eth, sol] },
        { id: "4", sortIndex: 4, name: "Decagon USYC", subLabel: "Decagon International", manager: "Goldman Sachs", propertyType: "Residential", assetValueB: 158.75, yield7d: -0.03, change7d: -0.03, apy: 0.02, networks: [eth, bnb] },
        { id: "5", sortIndex: 5, name: "Parallelogram USYC", subLabel: "Parallelogram International", manager: "State Street Global Advisors", propertyType: "Healthcare", assetValueB: 203.75, yield7d: -0.05, change7d: -0.05, apy: 0.02, networks: [eth, sol] },
        { id: "6", sortIndex: 6, name: "Circle USYC", subLabel: "Circle International", manager: "Fidelity Investments", propertyType: "Education", assetValueB: 210.6, yield7d: 0.05, change7d: 0.05, apy: 0, networks: [eth, bnb] },
        { id: "7", sortIndex: 7, name: "Hexagon USYC", subLabel: "Hexagon International", manager: "Invesco Ltd.", propertyType: "Recreational", assetValueB: 218.9, yield7d: 0.01, change7d: 0.01, apy: 0, networks: [eth, sol] },
        { id: "8", sortIndex: 8, name: "Square USYC", subLabel: "Square International", manager: "BNY Mellon", propertyType: "Mixed-Use", assetValueB: 225.75, yield7d: 0.04, change7d: 0.04, apy: 0, networks: [eth, bnb] },
        { id: "9", sortIndex: 9, name: "Rectangle USYC", subLabel: "Rectangle International", manager: "T. Rowe Price", propertyType: "Commercial", assetValueB: 285.75, yield7d: 0.06, change7d: 0.06, apy: 0, networks: [eth, sol] },
        { id: "10", sortIndex: 10, name: "Oval USYC", subLabel: "Oval International", manager: "J.P. Morgan Asset Management", propertyType: "Agricultural", assetValueB: 150.25, yield7d: 0.03, change7d: 0.03, apy: 0, networks: [eth, bnb] },
        { id: "11", sortIndex: 11, name: "Triangle USYC", subLabel: "Triangle International", manager: "Vanguard", propertyType: "Transportation", assetValueB: 232.4, yield7d: -0.02, change7d: -0.02, apy: 0.04, networks: [eth, sol] },
        { id: "12", sortIndex: 12, name: "Star USYC", subLabel: "Star International", manager: "Northern Trust Asset", propertyType: "Technology", assetValueB: 240.15, yield7d: -0.04, change7d: -0.04, apy: 0.02, networks: [eth, bnb] },
        { id: "13", sortIndex: 13, name: "Diamond USYC", subLabel: "Diamond International", manager: "AllianceBernstein", propertyType: "Government", assetValueB: 247.8, yield7d: -0.01, change7d: -0.01, apy: 0.05, networks: [eth, sol] },
        { id: "14", sortIndex: 14, name: "Pentagon USYC", subLabel: "Pentagon International", manager: "BlackRock", propertyType: "Cultural", assetValueB: 255.6, yield7d: -0.06, change7d: -0.06, apy: 0.03, networks: [eth, bnb] },
        { id: "15", sortIndex: 15, name: "Rhombus USYC", subLabel: "Rhombus International", manager: "Amundi Asset Management", propertyType: "Financial", assetValueB: 278.3, yield7d: 0.03, change7d: 0.03, apy: 0.06, networks: [eth, sol] },
    ];
}

function padRows(staticRows: TokenRealEstateRow[]): TokenRealEstateRow[] {
    const managers = [
        "BlackRock",
        "Franklin Templeton",
        "Charles Schwab",
        "Goldman Sachs",
        "State Street Global Advisors",
        "Fidelity Investments",
        "Invesco Ltd.",
        "BNY Mellon",
    ];
    const propertyTypes = [
        "Industrial",
        "Retail",
        "Hospitality",
        "Residential",
        "Healthcare",
        "Education",
        "Recreational",
        "Mixed-Use",
        "Commercial",
        "Agricultural",
    ];
    const out = [...staticRows];
    let i = out.length;

    while (out.length < TOTAL_RESULTS) {
        const n = i + 1;
        out.push({
            id: String(n),
            sortIndex: n,
            name: `Asset ${n} USYC`,
            subLabel: `Asset ${n} International`,
            manager: managers[n % managers.length]!,
            propertyType: propertyTypes[n % propertyTypes.length]!,
            assetValueB: Number((140 + (n % 130) * 1.17).toFixed(2)),
            yield7d: Number((((n % 9) - 4) * 0.01).toFixed(2)),
            change7d: Number((((n % 11) - 5) * 0.01).toFixed(2)),
            apy: Number(((n % 7) * 0.01).toFixed(2)),
            networks: n % 2 === 0 ? [eth, bnb] : [eth, sol],
        });
        i += 1;
    }

    return out;
}

function buildRows() {
    return padRows(buildStaticRows());
}
void buildRows;

export function TokenRealEstateTable({
    rows,
    totalResults,
}: TokenRealEstateTableProps = {}) {
    const baseRows = useMemo(() => rows ?? [], [rows]);
    const [sortKey, setSortKey] = useState<SortKey>("name");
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
                case "name":
                    cmp = a.name.localeCompare(b.name);
                    break;
                case "manager":
                    cmp = a.manager.localeCompare(b.manager);
                    break;
                case "propertyType":
                    cmp = a.propertyType.localeCompare(b.propertyType);
                    break;
                case "assetValue":
                    cmp = a.assetValueB - b.assetValueB;
                    break;
                case "yield7d":
                    cmp = a.yield7d - b.yield7d;
                    break;
                case "chg7d":
                    cmp = a.change7d - b.change7d;
                    break;
                case "apy":
                    cmp = a.apy - b.apy;
                    break;
                default:
                    cmp = 0;
            }

            return cmp * dir;
        });

        return copy;
    }, [baseRows, sortDir, sortKey, userHasSorted]);

    const resolvedTotalResults = totalResults ?? baseRows.length;
    const totalPages = Math.max(1, Math.ceil(resolvedTotalResults / ITEMS_PER_PAGE));
    const safePage = Math.min(page, totalPages);

    const pageRows = useMemo(() => {
        const effectivePage = userHasSorted ? 1 : safePage;
        const start = (effectivePage - 1) * ITEMS_PER_PAGE;
        return sortedRows.slice(start, start + ITEMS_PER_PAGE);
    }, [safePage, sortedRows, userHasSorted]);

    const displayRows = useMemo(() => {
        const out: { row: TokenRealEstateRow; depth: number }[] = [];
        for (const row of pageRows) {
            out.push({ row, depth: 0 });
            if (row.childRows?.length && expanded.has(row.id)) {
                for (const child of row.childRows) {
                    out.push({ row: child, depth: 1 });
                }
            }
        }
        return out;
    }, [expanded, pageRows]);

    const toggleSort = (key: SortKey) => {
        setUserHasSorted(true);
        setPage(1);
        if (sortKey === key) {
            setSortDir((current) => (current === "asc" ? "desc" : "asc"));
            return;
        }
        setSortKey(key);
        setSortDir(key === "name" || key === "manager" || key === "propertyType" ? "asc" : "desc");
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
            const header = ["Name", "SubLabel", "Manager", "PropertyType", "AssetValueB", "Yield7D", "Change7D", "APY", "Networks"];
            const dataRows: (string | number)[][] = [];
            const addRow = (row: TokenRealEstateRow) => {
                dataRows.push([
                    row.name,
                    row.subLabel,
                    row.manager,
                    row.propertyType,
                    row.assetValueB,
                    row.yield7d,
                    row.change7d,
                    row.apy,
                    row.networks.map((network) => network.alt).join(";"),
                ]);
                row.childRows?.forEach(addRow);
            };
            sortedRows.forEach(addRow);

            if (format === "csv") {
                exportToCsv("tokenized-real-estate.csv", header, dataRows);
            } else if (format === "excel") {
                exportToExcel("tokenized-real-estate.xls", header, dataRows);
            } else if (format === "png" || format === "svg") {
                const element = tableRef.current;
                if (!element) return;
                setIsExporting(true);
                try {
                    await exportElementToImage(element, format, "tokenized-real-estate");
                } finally {
                    setIsExporting(false);
                }
            }
        },
        [sortedRows],
    );

    const effectivePage = userHasSorted ? 1 : safePage;
    const rangeStart = (effectivePage - 1) * ITEMS_PER_PAGE + 1;
    const rangeEnd = Math.min(effectivePage * ITEMS_PER_PAGE, resolvedTotalResults);

    return (
        <Card ref={tableRef} className="flex flex-col rounded-[16px] border-border-subtle py-0">
            <div className="flex items-center justify-between border-b border-white/5 px-5 py-3.5">
                <h3 className="text-[17px] font-semibold text-white">Tokenized Real Estate</h3>
                <DataExportDropdown onExport={handleExport} loading={isExporting} />
            </div>

            <div className="custom-scrollbar overflow-x-auto">
                <Table className="min-w-[1260px]">
                    <TableHeader className="border-none bg-card-tertiary">
                        <TableRow className="border-none hover:bg-transparent">
                            <TableHead className="h-auto w-11 px-3 py-3" />
                            <TableHead className="h-auto min-w-[220px] px-3 py-3">
                                <SortLabel label="Name" active={userHasSorted && sortKey === "name"} dir={sortDir} onClick={() => toggleSort("name")} />
                            </TableHead>
                            <TableHead className="h-auto min-w-[140px] px-3 py-3">
                                <SortLabel label="Manager" active={userHasSorted && sortKey === "manager"} dir={sortDir} onClick={() => toggleSort("manager")} />
                            </TableHead>
                            <TableHead className="h-auto min-w-[120px] px-3 py-3">
                                <SortLabel label="Property Type" active={userHasSorted && sortKey === "propertyType"} dir={sortDir} onClick={() => toggleSort("propertyType")} />
                            </TableHead>
                            <TableHead className="h-auto min-w-[120px] px-3 py-3">
                                <SortLabel label="Asset Value" active={userHasSorted && sortKey === "assetValue"} dir={sortDir} onClick={() => toggleSort("assetValue")} />
                            </TableHead>
                            <TableHead className="h-auto min-w-[90px] px-3 py-3">
                                <SortLabel label="7D Yield" active={userHasSorted && sortKey === "yield7d"} dir={sortDir} onClick={() => toggleSort("yield7d")} />
                            </TableHead>
                            <TableHead className="h-auto min-w-[90px] px-3 py-3">
                                <SortLabel label="7D Chg" active={userHasSorted && sortKey === "chg7d"} dir={sortDir} onClick={() => toggleSort("chg7d")} />
                            </TableHead>
                            <TableHead className="h-auto min-w-[80px] px-3 py-3">
                                <SortLabel label="APY" active={userHasSorted && sortKey === "apy"} dir={sortDir} onClick={() => toggleSort("apy")} />
                            </TableHead>
                            <TableHead className="h-auto min-w-[110px] px-3 py-3 text-[11px] font-medium text-white/55">
                                Network
                            </TableHead>
                        </TableRow>
                    </TableHeader>

                    <TableBody>
                        {displayRows.map(({ row, depth }) => {
                            const hasChildren = Boolean(row.childRows?.length);
                            const isExpanded = expanded.has(row.id);

                            return (
                                <TableRow
                                    key={`${row.id}-${depth}`}
                                    className={cn(
                                        "border-b border-white/5 transition-colors hover:bg-white/2",
                                        depth === 1 && "bg-white/2",
                                    )}
                                >
                                    <TableCell className="px-3 py-2.5">
                                        {depth === 0 ? (
                                            <button
                                                type="button"
                                                onClick={() => hasChildren && toggleExpand(row.id)}
                                                className={cn(
                                                    "flex h-4 w-4 items-center justify-center rounded-sm border border-white/10 bg-white/5 text-white/55",
                                                    !hasChildren && "cursor-default opacity-90",
                                                )}
                                                aria-expanded={hasChildren ? isExpanded : undefined}
                                            >
                                                {hasChildren && isExpanded ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />}
                                            </button>
                                        ) : (
                                            <span className="inline-block w-4" aria-hidden />
                                        )}
                                    </TableCell>

                                    <TableCell className={cn("px-3 py-2.5", depth === 1 && "pl-6")}>
                                        <div className="min-w-0">
                                            <div className="truncate text-[12.5px] font-medium text-white">{row.name}</div>
                                            <div className="truncate text-[10px] text-white/45">{row.subLabel}</div>
                                        </div>
                                    </TableCell>

                                    <TableCell className="px-3 py-2.5 text-[12px] text-white/85">{row.manager}</TableCell>

                                    <TableCell className="px-3 py-2.5">
                                        <span className="inline-flex rounded-md border border-white/10 bg-card-tertiary px-3 py-1.5 shadow-[inset_0_1px_10px_rgba(255,255,255,0.08),0_1px_2px_rgba(0,0,0,0.45)]! text-[10px] text-white/85">
                                            {row.propertyType}
                                        </span>
                                    </TableCell>

                                    <TableCell className="px-3 py-2.5 text-[12px] font-medium text-white/95 tabular-nums">
                                        {formatValueB(row.assetValueB)}
                                    </TableCell>

                                    <TableCell className="px-3 py-2.5">
                                        <MetricCell value={row.yield7d} positiveColor="#F2C94C" />
                                    </TableCell>

                                    <TableCell className="px-3 py-2.5">
                                        <MetricCell value={row.change7d} />
                                    </TableCell>

                                    <TableCell className="px-3 py-2.5">
                                        {row.apy === 0 ? (
                                            <span className="text-[12.5px] text-white/45">-</span>
                                        ) : (
                                            <span className="text-[12.5px] font-medium text-[#4CAF82]">↑ {formatPercent(row.apy)}</span>
                                        )}
                                    </TableCell>

                                    <TableCell className="px-3 py-2.5">
                                        <div className="flex items-center">
                                            {row.networks.map((network, index) => (
                                                <div
                                                    key={`${row.id}-${network.id}-${index}`}
                                                    className={cn(
                                                        "relative h-5 w-5 overflow-hidden rounded-full border border-white/15 bg-card-tertiary",
                                                        index > 0 && "-ml-1.5",
                                                    )}
                                                    style={{ zIndex: row.networks.length - index }}
                                                >
                                                    <Image
                                                        src={network.icon}
                                                        alt={network.alt}
                                                        width={20}
                                                        height={20}
                                                        className="h-full w-full object-cover"
                                                    />
                                                </div>
                                            ))}
                                        </div>
                                    </TableCell>
                                </TableRow>
                            );
                        })}
                    </TableBody>
                </Table>
            </div>

            <div className="flex flex-col gap-4 border-t border-white/5 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-[12px] text-white/45">
                    Showing {rangeStart}-{rangeEnd} of {resolvedTotalResults} assets
                </p>

                <div className="flex items-center gap-2">
                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-8 rounded-md border border-white/8 bg-white/3 px-3 text-[12px] text-white/60 hover:bg-white/6"
                        disabled={safePage <= 1}
                        onClick={() => setPage((current) => Math.max(1, current - 1))}
                    >
                        Previous
                    </Button>

                    {[1, 2].map((pageNumber) => (
                        <Button
                            key={pageNumber}
                            type="button"
                            size="sm"
                            variant="ghost"
                            className={cn(
                                "h-8 min-w-8 rounded-md border px-0 text-[12px]",
                                pageNumber === safePage
                                    ? "border-white/12 bg-white/8 text-white"
                                    : "border-white/8 bg-white/3 text-white/60 hover:bg-white/6",
                            )}
                            onClick={() => setPage(pageNumber)}
                        >
                            {pageNumber}
                        </Button>
                    ))}

                    <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-8 rounded-md border border-white/8 bg-white/3 px-3 text-[12px] text-white/60 hover:bg-white/6"
                        disabled={safePage >= totalPages}
                        onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
                    >
                        Next
                    </Button>
                </div>
            </div>
        </Card>
    );
}
