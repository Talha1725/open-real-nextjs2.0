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
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type {
    InstitutionalFundsExplorerRow,
    InstitutionalFundsExplorerSortKey,
    InstitutionalFundsExplorerTableProps,
} from "@/types/institutional-funds-explorer";

const DEFAULT_ITEMS_PER_PAGE = 25;
const DEFAULT_TOTAL_RESULTS = 2089;

function formatValueB(n: number): string {
    return `$${n.toFixed(2)}B`;
}

function buildPaddedRows(rows: InstitutionalFundsExplorerRow[], total = DEFAULT_TOTAL_RESULTS): InstitutionalFundsExplorerRow[] {
    const liquidityOptions = [
        "Daily",
        "Quarterly",
        "Weekly",
        "Annual",
        "Fortnightly",
        "Monthly",
        "Bimonthly",
        "Biannual",
        "Triennial",
        "Semi-Annual",
        "Quarterly Review",
    ];
    const domiciles = [
        { code: "USA", label: "United States", flag: "🇺🇸" },
        { code: "South Korea", label: "South Korea", flag: "🇰🇷" },
        { code: "Japan", label: "Japan", flag: "🇯🇵" },
        { code: "Australia", label: "Australia", flag: "🇦🇺" },
        { code: "Brazil", label: "Brazil", flag: "🇧🇷" },
        { code: "Germany", label: "Germany", flag: "🇩🇪" },
        { code: "India", label: "India", flag: "🇮🇳" },
        { code: "United Kingdom", label: "United Kingdom", flag: "🇬🇧" },
        { code: "China", label: "China", flag: "🇨🇳" },
        { code: "Canada", label: "Canada", flag: "🇨🇦" },
        { code: "South Africa", label: "South Africa", flag: "🇿🇦" },
        { code: "France", label: "France", flag: "🇫🇷" },
        { code: "Russia", label: "Russia", flag: "🇷🇺" },
        { code: "Sweden", label: "Sweden", flag: "🇸🇪" },
    ];
    const structures = [
        "Backed",
        "Mobile App",
        "AI Development",
        "Cloud Storage",
        "Sustainable Foods",
        "Financial",
        "Healthcare",
        "Digital",
        "Real Estate",
        "Smart Home",
        "Cybersecurity",
        "Tech Innovations",
        "Green Energy",
        "E-commerce",
    ];

    const out = [...rows];
    let i = out.length;
    while (out.length < total) {
        const n = i + 1;
        const template = rows[n % rows.length] ?? rows[0];
        out.push({
            ...template,
            id: String(n),
            sortIndex: n,
            fundName: `Institutional Fund ${n}`,
            fundSub: template.fundSub || `Program ${(n % 30) + 1}`,
            manager: template.manager || "Institutional Manager",
            strategy: template.strategy || ["Precious Metals", "Silver", "Gold"][n % 3]!,
            liquidity: liquidityOptions[n % liquidityOptions.length]!,
            domicile: domiciles[n % domiciles.length]!,
            structure: structures[n % structures.length]!,
            totalValueB: Number((40 + (n % 180) * 1.45 + (n % 13) * 0.22).toFixed(2)),
        });
        i += 1;
    }
    return out;
}
void buildPaddedRows;

export function InstitutionalFundsExplorerTable({
    title = "Institutional Funds Explorer",
    subtitle = "",
    rows,
    downloadFileName = "institutional-funds-explorer.csv",
    totalResults,
    itemsPerPage = DEFAULT_ITEMS_PER_PAGE,
}: InstitutionalFundsExplorerTableProps) {
    const baseRows = useMemo(() => rows, [rows]);
    const resolvedTotalResults = totalResults ?? baseRows.length;
    const [sortKey, setSortKey] = useState<InstitutionalFundsExplorerSortKey>("fund");
    const [sortDir, setSortDir] = useState<SortDir>("asc");
    const [userHasSorted, setUserHasSorted] = useState(false);
    const [page, setPage] = useState(1);
    const [selectedRow, setSelectedRow] = useState<InstitutionalFundsExplorerRow | null>(null);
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
                case "fund":
                    cmp = a.fundName.localeCompare(b.fundName);
                    break;
                case "manager":
                    cmp = a.manager.localeCompare(b.manager);
                    break;
                case "strategy":
                    cmp = a.strategy.localeCompare(b.strategy);
                    break;
                case "totalValue":
                    cmp = a.totalValueB - b.totalValueB;
                    break;
                case "liquidity":
                    cmp = a.liquidity.localeCompare(b.liquidity);
                    break;
                case "domicile":
                    cmp = a.domicile.label.localeCompare(b.domicile.label);
                    break;
                case "structure":
                    cmp = a.structure.localeCompare(b.structure);
                    break;
            }
            return cmp * dir;
        });
        return copy;
    }, [baseRows, sortDir, sortKey, userHasSorted]);

    const totalPages = Math.max(1, Math.ceil(resolvedTotalResults / itemsPerPage));
    const safePage = Math.min(page, totalPages);
    const pageButtonNumbers = useMemo(() => {
        if (totalPages <= 7) return Array.from({ length: totalPages }, (_, i) => i + 1);
        const max = 5;
        const half = Math.floor(max / 2);
        let start = Math.max(1, safePage - half);
        const end = Math.min(totalPages, start + max - 1);
        if (end - start + 1 < max) start = Math.max(1, end - max + 1);
        return Array.from({ length: end - start + 1 }, (_, i) => start + i);
    }, [safePage, totalPages]);

    const pageRows = useMemo(() => {
        const start = (safePage - 1) * itemsPerPage;
        return sortedRows.slice(start, start + itemsPerPage);
    }, [itemsPerPage, safePage, sortedRows]);

    const handleExport = useCallback(
        async (format: "csv" | "excel" | "png" | "svg") => {
            const header = ["Fund", "Manager", "Strategy", "TotalValueB", "Liquidity", "Domicile", "Structure"];
            const dataRows = sortedRows.map((r) => [
                r.fundName,
                r.manager,
                r.strategy,
                r.totalValueB,
                r.liquidity,
                r.domicile.label,
                r.structure,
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

    const toggleSort = (key: InstitutionalFundsExplorerSortKey) => {
        setUserHasSorted(true);
        if (sortKey === key) {
            setSortDir((d) => (d === "asc" ? "desc" : "asc"));
        } else {
            setSortKey(key);
            setSortDir(key === "fund" || key === "manager" || key === "strategy" || key === "domicile" || key === "structure" ? "asc" : "desc");
        }
        setPage(1);
    };

    const rangeStart = (safePage - 1) * itemsPerPage + 1;
    const rangeEnd = Math.min(safePage * itemsPerPage, resolvedTotalResults);

    return (
        <Card ref={tableRef} className="flex flex-col rounded-[16px] border-border-subtle">
            <div className="flex flex-col gap-4 border-b border-white/5 px-5 pb-4 pt-5">
                <div className="flex flex-col gap-4 sm:flex-row md:items-center sm:justify-between">
                    <div>
                        <h3 className="text-[17px] font-bold text-white">{title}</h3>
                        {subtitle ? <p className="text-[13px] text-white/50">{subtitle}</p> : null}
                    </div>
                    <DataExportDropdown onExport={handleExport} loading={isExporting} />
                </div>
            </div>

            <div className="custom-scrollbar overflow-x-auto">
                <Table className="min-w-[1360px]">
                    <TableHeader className="border-none bg-card-tertiary">
                        <TableRow className="border-none hover:bg-transparent">
                            <TableHead className="h-auto w-12 px-4 py-4" aria-label="Expand" />
                            <TableHead className="h-auto px-4 py-4">
                                <SortTableHeader label="Fund" active={userHasSorted && sortKey === "fund"} dir={sortDir} onClick={() => toggleSort("fund")} />
                            </TableHead>
                            <TableHead className="h-auto px-4 py-4">
                                <SortTableHeader label="Manager" active={userHasSorted && sortKey === "manager"} dir={sortDir} onClick={() => toggleSort("manager")} />
                            </TableHead>
                            <TableHead className="h-auto px-4 py-4">
                                <SortTableHeader label="Strategy" active={userHasSorted && sortKey === "strategy"} dir={sortDir} onClick={() => toggleSort("strategy")} />
                            </TableHead>
                            <TableHead className="h-auto px-4 py-4 text-right">
                                <div className="flex justify-end">
                                    <SortTableHeader label="Total Value" active={userHasSorted && sortKey === "totalValue"} dir={sortDir} onClick={() => toggleSort("totalValue")} className="text-right" />
                                </div>
                            </TableHead>
                            <TableHead className="h-auto px-4 py-4">
                                <SortTableHeader label="Liquidity" active={userHasSorted && sortKey === "liquidity"} dir={sortDir} onClick={() => toggleSort("liquidity")} />
                            </TableHead>
                            <TableHead className="h-auto px-4 py-4">
                                <SortTableHeader label="Domicile" active={userHasSorted && sortKey === "domicile"} dir={sortDir} onClick={() => toggleSort("domicile")} />
                            </TableHead>
                            <TableHead className="h-auto px-5 py-4">
                                <SortTableHeader label="Structure" active={userHasSorted && sortKey === "structure"} dir={sortDir} onClick={() => toggleSort("structure")} />
                            </TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {pageRows.map((row) => (
                            <TableRow key={row.id} className="border-b border-white/5 transition-colors hover:bg-white/2">
                                <TableCell className="px-4 py-[18px]">
                                    <button
                                        type="button"
                                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-white/10 bg-white/4 text-white/70 transition-colors hover:bg-white/8 hover:text-white"
                                        aria-label={`Open details for ${row.fundName}`}
                                        onClick={() => setSelectedRow(row)}
                                    >
                                        <ChevronRight className="h-4 w-4" />
                                    </button>
                                </TableCell>
                                <TableCell className="px-4 py-[18px]">
                                    <div className="flex min-w-0 flex-col">
                                        <div className="text-[13.5px] font-semibold text-white">{row.fundName}</div>
                                        <div className="text-[12px] text-white/45">{row.fundSub}</div>
                                    </div>
                                </TableCell>
                                <TableCell className="px-4 py-[18px] text-[13.5px] text-white/90">{row.manager}</TableCell>
                                <TableCell className="px-4 py-[18px]">
                                    <span className="inline-flex rounded-md shadow-[inset_0_1px_10px_rgba(255,255,255,0.08),0_1px_2px_rgba(0,0,0,0.45)]! bg-card-tertiary px-3 py-1.5 text-[11px] text-white/85">
                                        {row.strategy}
                                    </span>
                                </TableCell>
                                <TableCell className="px-4 py-[18px] text-right text-[13.5px] text-white/90 tabular-nums">
                                    {formatValueB(row.totalValueB)}
                                </TableCell>
                                <TableCell className="px-4 py-[18px] text-[13.5px] text-white/90">{row.liquidity}</TableCell>
                                <TableCell className="px-4 py-[18px] text-[13.5px] text-white/90">
                                    <span className="inline-flex items-center gap-2">
                                        <span>{row.domicile.flag}</span>
                                        <span>{row.domicile.code}</span>
                                    </span>
                                </TableCell>
                                <TableCell className="px-5 py-[18px] text-[13.5px] text-white/90">{row.structure}</TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>

            <div className="flex flex-col gap-4 border-t border-white/5 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-[12px] text-white/45">
                    Showing {rangeStart} to {rangeEnd} of {resolvedTotalResults.toLocaleString("en-US")} results
                </p>
                <div className="flex flex-wrap items-center gap-2">
                    <Button type="button" variant="ghost" size="sm" className="text-txt-muted" disabled={safePage <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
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

            <Dialog
                open={selectedRow !== null}
                onOpenChange={(open) => {
                    if (!open) setSelectedRow(null);
                }}
            >
                <DialogContent className="sm:max-w-[620px] bg-card border-border-subtle">
                    {selectedRow ? (
                        <div className="space-y-6">
                            <DialogHeader className="space-y-2">
                                <DialogTitle className="text-xl font-bold text-white">
                                    {selectedRow.fundName}
                                </DialogTitle>
                                <DialogDescription className="text-sm text-white/55">
                                    {selectedRow.fundSub}
                                </DialogDescription>
                            </DialogHeader>

                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                <div className="rounded-xl border border-white/10 bg-white/3 px-4 py-3">
                                    <p className="text-[11px] uppercase tracking-wide text-white/45">Manager</p>
                                    <p className="mt-1 text-sm font-medium text-white">{selectedRow.manager}</p>
                                </div>
                                <div className="rounded-xl border border-white/10 bg-white/3 px-4 py-3">
                                    <p className="text-[11px] uppercase tracking-wide text-white/45">Strategy</p>
                                    <p className="mt-1 text-sm font-medium text-white">{selectedRow.strategy}</p>
                                </div>
                                <div className="rounded-xl border border-white/10 bg-white/3 px-4 py-3">
                                    <p className="text-[11px] uppercase tracking-wide text-white/45">Total Value</p>
                                    <p className="mt-1 text-sm font-medium text-white">{formatValueB(selectedRow.totalValueB)}</p>
                                </div>
                                <div className="rounded-xl border border-white/10 bg-white/3 px-4 py-3">
                                    <p className="text-[11px] uppercase tracking-wide text-white/45">Liquidity</p>
                                    <p className="mt-1 text-sm font-medium text-white">{selectedRow.liquidity}</p>
                                </div>
                                <div className="rounded-xl border border-white/10 bg-white/3 px-4 py-3">
                                    <p className="text-[11px] uppercase tracking-wide text-white/45">Domicile</p>
                                    <p className="mt-1 text-sm font-medium text-white">
                                        {selectedRow.domicile.flag} {selectedRow.domicile.label}
                                    </p>
                                </div>
                                <div className="rounded-xl border border-white/10 bg-white/3 px-4 py-3">
                                    <p className="text-[11px] uppercase tracking-wide text-white/45">Structure</p>
                                    <p className="mt-1 text-sm font-medium text-white">{selectedRow.structure}</p>
                                </div>
                            </div>

                            <div className="flex items-center justify-end gap-3 pt-2">
                                <Button type="button" variant="outline" onClick={() => setSelectedRow(null)}>
                                    Close
                                </Button>
                            </div>
                        </div>
                    ) : null}
                </DialogContent>
            </Dialog>
        </Card>
    );
}
