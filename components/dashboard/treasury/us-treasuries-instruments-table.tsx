"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowUpDown, ChevronDown, ChevronRight, Search } from "lucide-react";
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

const ITEMS_PER_PAGE = 5;
const TOTAL_ASSET_COUNT = 248;

type SortKey =
    | "fund"
    | "manager"
    | "totalValue"
    | "yield7d"
    | "chg7d"
    | "apy"
    | "eligibility"
    | "holders";

export type TreasuryInstrumentTableRow = {
    id: string;
    fundName: string;
    productSub: string;
    manager: string;
    totalValueB: number;
    yield7d: number;
    chg7d: number;
    apy: number | null;
    eligibility: string;
    holders: number;
    /** Default table order before the user sorts a column */
    sortIndex?: number;
    childRows?: TreasuryInstrumentTableRow[];
};

const MANAGERS = [
    "BlackRock",
    "Franklin Templeton",
    "Charles Schwab",
    "Goldman Sachs",
    "Fidelity",
    "Vanguard",
    "State Street",
    "JPMorgan",
    "Morgan Stanley",
    "BNY Mellon",
] as const;

const ELIGIBILITY = [
    "Professional Investor",
    "Portfolio Manager",
    "Angel Investor",
    "Risk Management Specialist",
    "Qualified Purchaser",
    "Accredited Investor",
] as const;

/** Reference dataset (first 15 rows) matching the product mock. */
function buildStaticShowcaseRows(): TreasuryInstrumentTableRow[] {
    return [
        {
            id: "1",
            sortIndex: 1,
            fundName: "Circle USYC",
            productSub: "Circle International",
            manager: "BlackRock",
            totalValueB: 142.8,
            yield7d: 0.01,
            chg7d: 0.01,
            apy: null,
            eligibility: "Professional Investor",
            holders: 105_000_000,
        },
        {
            id: "2",
            sortIndex: 2,
            fundName: "Nonagon USYC",
            productSub: "Nonagon International",
            manager: "Franklin Templeton",
            totalValueB: 172.4,
            yield7d: -0.01,
            chg7d: -0.01,
            apy: 0.02,
            eligibility: "Portfolio Manager",
            holders: 84_000,
        },
        {
            id: "3",
            sortIndex: 3,
            fundName: "Trapezoid USYC",
            productSub: "Trapezoid International",
            manager: "Charles Schwab",
            totalValueB: 187.55,
            yield7d: 0.02,
            chg7d: 0.02,
            apy: 0.02,
            eligibility: "Angel Investor",
            holders: 86_000,
        },
        {
            id: "4",
            sortIndex: 4,
            fundName: "Decagon USYC",
            productSub: "Decagon International",
            manager: "Goldman Sachs",
            totalValueB: 158.75,
            yield7d: -0.03,
            chg7d: -0.03,
            apy: 0.02,
            eligibility: "Risk Management Specialist",
            holders: 90_000,
        },
        {
            id: "5",
            sortIndex: 5,
            fundName: "Parallelogram USYC",
            productSub: "Parallelogram International",
            manager: "State Street Global Advisors",
            totalValueB: 203.75,
            yield7d: -0.05,
            chg7d: -0.05,
            apy: 0.02,
            eligibility: "Private Equity Investor",
            holders: 91_000,
        },
        {
            id: "6",
            sortIndex: 6,
            fundName: "Circle USYC",
            productSub: "Circle International",
            manager: "Fidelity Investments",
            totalValueB: 210.6,
            yield7d: 0.05,
            chg7d: 0.05,
            apy: null,
            eligibility: "Asset Manager",
            holders: 92_000,
        },
        {
            id: "7",
            sortIndex: 7,
            fundName: "Hexagon USYC",
            productSub: "Hexagon International",
            manager: "Invesco Ltd.",
            totalValueB: 218.9,
            yield7d: 0.01,
            chg7d: 0.01,
            apy: null,
            eligibility: "Institutional Investor",
            holders: 93_000,
        },
        {
            id: "8",
            sortIndex: 8,
            fundName: "Square USYC",
            productSub: "Square International",
            manager: "BNY Mellon",
            totalValueB: 225.75,
            yield7d: 0.04,
            chg7d: 0.04,
            apy: null,
            eligibility: "Market Analyst",
            holders: 85_000,
        },
        {
            id: "9",
            sortIndex: 9,
            fundName: "Rectangle USYC",
            productSub: "Rectangle International",
            manager: "T. Rowe Price",
            totalValueB: 285.75,
            yield7d: 0.06,
            chg7d: 0.06,
            apy: null,
            eligibility: "Quantitative Analyst",
            holders: 89_000,
        },
        {
            id: "10",
            sortIndex: 10,
            fundName: "Oval USYC",
            productSub: "Oval International",
            manager: "J.P. Morgan Asset Management",
            totalValueB: 150.25,
            yield7d: 0.03,
            chg7d: 0.03,
            apy: null,
            eligibility: "Hedge Fund Manager",
            holders: 94_000,
        },
        {
            id: "11",
            sortIndex: 11,
            fundName: "Triangle USYC",
            productSub: "Triangle International",
            manager: "Vanguard",
            totalValueB: 232.4,
            yield7d: -0.02,
            chg7d: -0.02,
            apy: 0.04,
            eligibility: "Financial Advisor",
            holders: 98_000,
        },
        {
            id: "12",
            sortIndex: 12,
            fundName: "Star USYC",
            productSub: "Star International",
            manager: "Northern Trust Asset",
            totalValueB: 240.15,
            yield7d: -0.04,
            chg7d: -0.04,
            apy: 0.02,
            eligibility: "Venture Valueitalist",
            holders: 95_000,
        },
        {
            id: "13",
            sortIndex: 13,
            fundName: "Diamond USYC",
            productSub: "Diamond International",
            manager: "AllianceBernstein",
            totalValueB: 247.8,
            yield7d: -0.01,
            chg7d: -0.01,
            apy: 0.05,
            eligibility: "Retail Investor",
            holders: 102_000,
        },
        {
            id: "14",
            sortIndex: 14,
            fundName: "Pentagon USYC",
            productSub: "Pentagon International",
            manager: "BlackRock",
            totalValueB: 255.6,
            yield7d: -0.06,
            chg7d: -0.06,
            apy: 0.03,
            eligibility: "Investment Banker",
            holders: 96_000,
        },
        {
            id: "15",
            sortIndex: 15,
            fundName: "Rhombus USYC",
            productSub: "Rhombus International",
            manager: "Amundi Asset Management",
            totalValueB: 278.3,
            yield7d: 0.03,
            chg7d: 0.03,
            apy: 0.06,
            eligibility: "Professional Investor",
            holders: 87_000,
        },
    ];
}

/** Same numeric profile as the U.S. table, with sovereign / non-U.S. program labels. */
function buildNonUsStaticShowcaseRows(): TreasuryInstrumentTableRow[] {
    return [
        {
            id: "1",
            sortIndex: 1,
            fundName: "Germany Bund Token",
            productSub: "Bundesrepublik Finanzagentur",
            manager: "BlackRock",
            totalValueB: 142.8,
            yield7d: 0.01,
            chg7d: 0.01,
            apy: null,
            eligibility: "Professional Investor",
            holders: 105_000_000,
        },
        {
            id: "2",
            sortIndex: 2,
            fundName: "UK Gilt OnChain",
            productSub: "UK Debt Management Office",
            manager: "Franklin Templeton",
            totalValueB: 172.4,
            yield7d: -0.01,
            chg7d: -0.01,
            apy: 0.02,
            eligibility: "Portfolio Manager",
            holders: 84_000,
        },
        {
            id: "3",
            sortIndex: 3,
            fundName: "Japan JGB Digital",
            productSub: "Ministry of Finance Japan",
            manager: "Charles Schwab",
            totalValueB: 187.55,
            yield7d: 0.02,
            chg7d: 0.02,
            apy: 0.02,
            eligibility: "Angel Investor",
            holders: 86_000,
        },
        {
            id: "4",
            sortIndex: 4,
            fundName: "France OAT Token",
            productSub: "Agence France Trésor",
            manager: "Goldman Sachs",
            totalValueB: 158.75,
            yield7d: -0.03,
            chg7d: -0.03,
            apy: 0.02,
            eligibility: "Risk Management Specialist",
            holders: 90_000,
        },
        {
            id: "5",
            sortIndex: 5,
            fundName: "Italy BTP Smart",
            productSub: "Ministero dell'Economia",
            manager: "State Street Global Advisors",
            totalValueB: 203.75,
            yield7d: -0.05,
            chg7d: -0.05,
            apy: 0.02,
            eligibility: "Private Equity Investor",
            holders: 91_000,
        },
        {
            id: "6",
            sortIndex: 6,
            fundName: "Spain Letras Chain",
            productSub: "Tesoro Público",
            manager: "Fidelity Investments",
            totalValueB: 210.6,
            yield7d: 0.05,
            chg7d: 0.05,
            apy: null,
            eligibility: "Asset Manager",
            holders: 92_000,
        },
        {
            id: "7",
            sortIndex: 7,
            fundName: "Netherlands DSL Digital",
            productSub: "Dutch State Treasury Agency",
            manager: "Invesco Ltd.",
            totalValueB: 218.9,
            yield7d: 0.01,
            chg7d: 0.01,
            apy: null,
            eligibility: "Institutional Investor",
            holders: 93_000,
        },
        {
            id: "8",
            sortIndex: 8,
            fundName: "EU Bill Program EUR",
            productSub: "European Commission issuance",
            manager: "BNY Mellon",
            totalValueB: 225.75,
            yield7d: 0.04,
            chg7d: 0.04,
            apy: null,
            eligibility: "Market Analyst",
            holders: 85_000,
        },
        {
            id: "9",
            sortIndex: 9,
            fundName: "Swiss CONF Bond CHF",
            productSub: "Swiss National Bank window",
            manager: "T. Rowe Price",
            totalValueB: 285.75,
            yield7d: 0.06,
            chg7d: 0.06,
            apy: null,
            eligibility: "Quantitative Analyst",
            holders: 89_000,
        },
        {
            id: "10",
            sortIndex: 10,
            fundName: "Singapore SGS Token",
            productSub: "Monetary Authority of Singapore",
            manager: "J.P. Morgan Asset Management",
            totalValueB: 150.25,
            yield7d: 0.03,
            chg7d: 0.03,
            apy: null,
            eligibility: "Hedge Fund Manager",
            holders: 94_000,
        },
        {
            id: "11",
            sortIndex: 11,
            fundName: "Australia ACGB Digital",
            productSub: "Australian Office of Financial Management",
            manager: "Vanguard",
            totalValueB: 232.4,
            yield7d: -0.02,
            chg7d: -0.02,
            apy: 0.04,
            eligibility: "Financial Advisor",
            holders: 98_000,
        },
        {
            id: "12",
            sortIndex: 12,
            fundName: "Canada CAN Bond Token",
            productSub: "Bank of Canada program",
            manager: "Northern Trust Asset",
            totalValueB: 240.15,
            yield7d: -0.04,
            chg7d: -0.04,
            apy: 0.02,
            eligibility: "Venture Valueitalist",
            holders: 95_000,
        },
        {
            id: "13",
            sortIndex: 13,
            fundName: "South Korea MSB Token",
            productSub: "Ministry of Economy & Finance",
            manager: "AllianceBernstein",
            totalValueB: 247.8,
            yield7d: -0.01,
            chg7d: -0.01,
            apy: 0.05,
            eligibility: "Retail Investor",
            holders: 102_000,
        },
        {
            id: "14",
            sortIndex: 14,
            fundName: "Mexico CETES Chain",
            productSub: "Banco de México window",
            manager: "BlackRock",
            totalValueB: 255.6,
            yield7d: -0.06,
            chg7d: -0.06,
            apy: 0.03,
            eligibility: "Investment Banker",
            holders: 96_000,
        },
        {
            id: "15",
            sortIndex: 15,
            fundName: "Brazil LTN Digital",
            productSub: "National Treasury of Brazil",
            manager: "Amundi Asset Management",
            totalValueB: 278.3,
            yield7d: 0.03,
            chg7d: 0.03,
            apy: 0.06,
            eligibility: "Professional Investor",
            holders: 87_000,
        },
    ];
}

function padTreasuryInstrumentRows(
    staticRows: TreasuryInstrumentTableRow[],
    fundNamePrefix = "Series USYC",
): TreasuryInstrumentTableRow[] {
    const out = [...staticRows];
    let i = out.length;
    while (out.length < TOTAL_ASSET_COUNT) {
        const n = i + 1;
        out.push({
            id: String(n),
            sortIndex: n,
            fundName: `${fundNamePrefix} ${n}`,
            productSub: `Program Entity ${(i % 24) + 1}`,
            manager: MANAGERS[i % MANAGERS.length],
            totalValueB: Number((42 + (i % 155) + (i % 11) * 0.37).toFixed(2)),
            yield7d: Number((((i % 7) - 3) * 0.01).toFixed(2)),
            chg7d: Number((((i % 7) - 3) * 0.01).toFixed(2)),
            apy: i % 5 === 0 ? null : Number((0.01 + (i % 4) * 0.005).toFixed(2)),
            eligibility: ELIGIBILITY[i % ELIGIBILITY.length],
            holders: 40_000 + ((i * 19_337) % 95_000_000),
        });
        i += 1;
    }
    return out;
}

function buildMockRows(): TreasuryInstrumentTableRow[] {
    return padTreasuryInstrumentRows(buildStaticShowcaseRows());
}

/** Full mock universe (248 rows) for the non-U.S. government debt dashboard. */
export function buildNonUsInstrumentRows(): TreasuryInstrumentTableRow[] {
    return padTreasuryInstrumentRows(buildNonUsStaticShowcaseRows(), "Sovereign Program");
}

function formatMarketValueBillions(n: number): string {
    return `$${n.toFixed(2)}B`;
}

function formatHolders(n: number): string {
    if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
    if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
    return String(n);
}

function TrendPct({ value }: { value: number }) {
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

function ApyCell({ value }: { value: number | null }) {
    if (value == null) return <span className="text-white/45">—</span>;
    const up = value >= 0;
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

export type UsTreasuriesInstrumentsTableProps = {
    title?: string;
    rows?: TreasuryInstrumentTableRow[];
    totalCount?: number;
    pageSize?: number;
    downloadFileName?: string;
};

export function UsTreasuriesInstrumentsTable({
    title = "Recent issuance, redemption, and transfer events across tracked instruments",
    rows: rowsProp,
    totalCount = TOTAL_ASSET_COUNT,
    pageSize = ITEMS_PER_PAGE,
    downloadFileName = "us-treasuries-instruments.csv",
}: UsTreasuriesInstrumentsTableProps) {
    const baseRows = useMemo(() => rowsProp ?? buildMockRows(), [rowsProp]);
    const [sortKey, setSortKey] = useState<SortKey>("fund");
    const [sortDir, setSortDir] = useState<SortDir>("asc");
    const [userHasSorted, setUserHasSorted] = useState(false);
    const [page, setPage] = useState(1);
    const [expanded, setExpanded] = useState<Set<string>>(() => new Set());
    const [isExporting, setIsExporting] = useState(false);
    const tableRef = useRef<HTMLDivElement>(null);

    const sortedParents = useMemo(() => {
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
                case "totalValue":
                    cmp = a.totalValueB - b.totalValueB;
                    break;
                case "yield7d":
                    cmp = a.yield7d - b.yield7d;
                    break;
                case "chg7d":
                    cmp = a.chg7d - b.chg7d;
                    break;
                case "apy": {
                    const av = a.apy ?? -Infinity;
                    const bv = b.apy ?? -Infinity;
                    cmp = av - bv;
                    break;
                }
                case "eligibility":
                    cmp = a.eligibility.localeCompare(b.eligibility);
                    break;
                case "holders":
                    cmp = a.holders - b.holders;
                    break;
                default:
                    cmp = 0;
            }
            return cmp * dir;
        });
        return copy;
    }, [baseRows, sortKey, sortDir, userHasSorted]);

    const rowCount = baseRows.length;
    const effectiveTotal = Math.max(totalCount, rowCount);
    const totalPages = Math.max(1, Math.ceil(effectiveTotal / pageSize));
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
        const start = (safePage - 1) * pageSize;
        return sortedParents.slice(start, start + pageSize);
    }, [sortedParents, safePage, pageSize]);

    const displayRows = useMemo(() => {
        const out: { row: TreasuryInstrumentTableRow; depth: number }[] = [];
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
        // Reset pagination when the user changes sorting.
        setPage(1);
        setUserHasSorted(true);
        if (sortKey === key) {
            setSortDir((d) => (d === "asc" ? "desc" : "asc"));
        } else {
            setSortKey(key);
            setSortDir(
                key === "fund" || key === "manager" || key === "eligibility" ? "asc" : "desc",
            );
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
            const header = ["FundProduct", "SubLabel", "Manager", "TotalValueB", "7DYieldPct", "7DChgPct", "APY", "Eligibility", "Holders"];
            const dataRows: (string | number)[][] = [];
            const addRow = (r: TreasuryInstrumentTableRow) => {
                dataRows.push([
                    r.fundName,
                    r.productSub,
                    r.manager,
                    r.totalValueB,
                    r.yield7d,
                    r.chg7d,
                    r.apy == null ? "" : r.apy,
                    r.eligibility,
                    r.holders,
                ]);
                r.childRows?.forEach(addRow);
            };
            sortedParents.forEach(addRow);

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
        [sortedParents, downloadFileName],
    );

    const rangeStart = (safePage - 1) * pageSize + 1;
    const rangeEnd = Math.min(safePage * pageSize, effectiveTotal);
    const footerStatus = `Showing ${rangeStart}-${rangeEnd} of ${effectiveTotal} assets`;

    return (
        <Card ref={tableRef} className="flex flex-col rounded-[16px] border-border-subtle">
            <div className="flex flex-col gap-4 border-b border-white/5 px-5 pb-4 pt-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <h3 className="max-w-3xl text-[17px] font-bold leading-snug text-white">{title}</h3>
                    <DataExportDropdown onExport={handleExport} loading={isExporting} />
                </div>
            </div>

            <div className="custom-scrollbar overflow-x-auto">
                <Table className="min-w-[1100px]">
                    <TableHeader className="border-none">
                        <TableRow className="border-none hover:bg-transparent">
                            <TableHead className="h-auto px-5 py-4">
                                <SortTableHeader
                                    label="Fund / Product"
                                    active={userHasSorted && sortKey === "fund"}
                                    dir={sortDir}
                                    onClick={() => toggleSort("fund")}
                                />
                            </TableHead>
                            <TableHead className="h-auto px-4 py-4">
                                <SortTableHeader
                                    label="Manager"
                                    active={userHasSorted && sortKey === "manager"}
                                    dir={sortDir}
                                    onClick={() => toggleSort("manager")}
                                />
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
                                        label="7D Yield"
                                        active={userHasSorted && sortKey === "yield7d"}
                                        dir={sortDir}
                                        onClick={() => toggleSort("yield7d")}
                                        className="text-right"
                                    />
                                </div>
                            </TableHead>
                            <TableHead className="h-auto px-4 py-4 text-right">
                                <div className="flex justify-end">
                                    <SortTableHeader
                                        label="7D Chg"
                                        active={userHasSorted && sortKey === "chg7d"}
                                        dir={sortDir}
                                        onClick={() => toggleSort("chg7d")}
                                        className="text-right"
                                    />
                                </div>
                            </TableHead>
                            <TableHead className="h-auto px-4 py-4 text-right">
                                <div className="flex justify-end">
                                    <SortTableHeader
                                        label="APY"
                                        active={userHasSorted && sortKey === "apy"}
                                        dir={sortDir}
                                        onClick={() => toggleSort("apy")}
                                        className="text-right"
                                    />
                                </div>
                            </TableHead>
                            <TableHead className="h-auto px-4 py-4">
                                <SortTableHeader
                                    label="Eligibility"
                                    active={userHasSorted && sortKey === "eligibility"}
                                    dir={sortDir}
                                    onClick={() => toggleSort("eligibility")}
                                />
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
                                    <TableCell className="px-5 py-[18px]">
                                        <div
                                            className={cn(
                                                "flex items-center gap-2",
                                                depth === 1 && "pl-10",
                                            )}
                                        >
                                            {isTop ? (
                                                <button
                                                    type="button"
                                                    onClick={() => hasChildren && toggleExpand(row.id)}
                                                    className={cn(
                                                        "flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-white/10 bg-white/[0.04] text-white/70 transition-colors hover:bg-white/[0.08] hover:text-white",
                                                        !hasChildren && "cursor-default opacity-90",
                                                    )}
                                                    aria-expanded={hasChildren ? isOpen : undefined}
                                                    aria-label={
                                                        hasChildren
                                                            ? isOpen
                                                                ? "Collapse row"
                                                                : "Expand row"
                                                            : "Row"
                                                    }
                                                >
                                                    {hasChildren && isOpen ? (
                                                        <ChevronDown className="h-4 w-4" />
                                                    ) : (
                                                        <ChevronRight className="h-4 w-4" />
                                                    )}
                                                </button>
                                            ) : null}
                                            <div className="min-w-0">
                                                <div className="text-[13.5px] font-semibold text-white">
                                                    {row.fundName}
                                                </div>
                                                <div className="text-[12px] text-white/45">{row.productSub}</div>
                                            </div>
                                        </div>
                                    </TableCell>
                                    <TableCell className="px-4 py-[18px] text-[13.5px] text-white/90">
                                        {row.manager}
                                    </TableCell>
                                    <TableCell className="px-4 py-[18px] text-right text-[13.5px] text-white/90 tabular-nums">
                                        {formatMarketValueBillions(row.totalValueB)}
                                    </TableCell>
                                    <TableCell className="px-4 py-[18px] text-right">
                                        <TrendPct value={row.yield7d} />
                                    </TableCell>
                                    <TableCell className="px-4 py-[18px] text-right">
                                        <TrendPct value={row.chg7d} />
                                    </TableCell>
                                    <TableCell className="px-4 py-[18px] text-right">
                                        <ApyCell value={row.apy} />
                                    </TableCell>
                                    <TableCell className="px-4 py-[18px] text-[13px] text-white/85">
                                        {row.eligibility}
                                    </TableCell>
                                    <TableCell className="px-4 py-[18px] text-right text-[13.5px] text-white/90 tabular-nums">
                                        {formatHolders(row.holders)}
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
