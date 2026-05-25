"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, ChevronRight, Download, FileImage, FileSpreadsheet, FileText, FileType } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { SortTableHeader, type SortDir } from "@/components/dashboard/sort-table-header";
import { cn } from "@/lib/utils";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import Image from "next/image";

const ITEMS_PER_PAGE = 25;
const TOTAL_RESULTS = 2083;

type SortKey = "asset" | "issuer" | "totalValue" | "holders" | "ch24" | "sectors" | "liquidity" | "domicile" | "structure";

export type TokenizedCommodityRow = {
    id: string;
    sortIndex?: number;
    assetName: string;
    assetSub: string;
    assetIconSrc?: string;
    issuer: string;
    networks: { id: string; icon: string; alt: string }[];
    totalValueB: number;
    sectors: string[];
    holders: number;
    change24h: number;
    strategy?: string;
    liquidity?: string;
    domicile?: { code: string; label: string; flag: string };
    structure?: string;
    childRows?: TokenizedCommodityRow[];
};

export type TokenizedCommoditiesUniverseTableProps = {
    title?: string;
    subtitle?: string;
    rows?: TokenizedCommodityRow[];
    downloadFileName?: string;
    totalResults?: number;
    itemsPerPage?: number;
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

function getAssetMonogram(assetName: string): string {
    const words = assetName.trim().split(/\s+/).filter(Boolean);
    if (words.length === 0) return "--";
    if (words.length === 1) return words[0]!.slice(0, 2).toUpperCase();
    return `${words[0]![0]}${words[1]![0]}`.toUpperCase();
}
void getAssetMonogram;

function isInstitutionalMode(rows: TokenizedCommodityRow[]): boolean {
    return rows.some((row) => Boolean(row.liquidity || row.domicile || row.structure || row.strategy));
}

function padInstitutionalRows(staticRows: TokenizedCommodityRow[], total = TOTAL_RESULTS): TokenizedCommodityRow[] {
    const strategies = ["Precious Metals", "Silver", "Gold"];
    const liquidityOptions = ["Daily", "Quarterly", "Weekly", "Annual", "Fortnightly", "Monthly", "Bimonthly", "Biannual", "Triennial", "Semi-Annual"];
    const domicileOptions = [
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

    const out = [...staticRows];
    let i = out.length;
    while (out.length < total) {
        const n = i + 1;
        const template = staticRows[n % staticRows.length] ?? staticRows[0];
        const domicile = domicileOptions[n % domicileOptions.length]!;
        out.push({
            ...template,
            id: String(n),
            sortIndex: n,
            assetName: `Institutional Fund ${n}`,
            assetSub: template?.assetSub ?? `Program ${((n % 30) + 1).toString().padStart(2, "0")}`,
            issuer: template?.issuer ?? "Institutional Manager",
            strategy: strategies[n % strategies.length]!,
            liquidity: liquidityOptions[n % liquidityOptions.length]!,
            domicile,
            structure: structures[n % structures.length]!,
            totalValueB: Number((40 + (n % 180) * 1.45 + (n % 13) * 0.22).toFixed(2)),
            sectors: [strategies[n % strategies.length]!],
            holders: 1_000 + ((n * 1_117) % 125_000),
            change24h: Number((((n % 13) - 6) * 0.07).toFixed(2)),
        });
        i += 1;
    }
    return out;
}

function buildStaticRows(): TokenizedCommodityRow[] {
    const eth = { id: "eth", icon: "/assets/icons/ether.svg", alt: "Ethereum" };
    const poly = { id: "poly", icon: "/assets/icons/ether.svg", alt: "Polygon" };
    const bnb = { id: "bnb", icon: "/assets/icons/usd.svg", alt: "BNB Chain" };
    const xrp = { id: "xrp", icon: "/assets/icons/usd.svg", alt: "XRP Ledger" };
    const arb = { id: "arb", icon: "/assets/icons/ether.svg", alt: "Arbitrum" };
    const sol = { id: "sol", icon: "/assets/icons/usd.svg", alt: "Solana" };
    const iconGold = "/assets/icons/usd.svg";

    return [
        {
            id: "1",
            sortIndex: 1,
            assetName: "Tether Gold",
            assetSub: "XAUT · Tether International",
            assetIconSrc: iconGold,
            issuer: "Tether Holdings Limited",
            networks: [eth, poly, bnb],
            totalValueB: 142.8,
            sectors: ["Precious Metals", "Gold"],
            holders: 105_000_000,
            change24h: 0.38,
        },
        {
            id: "2",
            sortIndex: 2,
            assetName: "Paxos Gold",
            assetSub: "PAXG · Paxos Trust",
            assetIconSrc: iconGold,
            issuer: "Paxos",
            networks: [eth],
            totalValueB: 98.4,
            sectors: ["Precious Metals", "Gold"],
            holders: 42_200_000,
            change24h: -0.12,
        },
        {
            id: "3",
            sortIndex: 3,
            assetName: "Silver Link Token",
            assetSub: "SLVR · Tokeny",
            assetIconSrc: iconGold,
            issuer: "Tokeny Solutions",
            networks: [eth, arb],
            totalValueB: 56.2,
            sectors: ["Precious Metals", "Silver"],
            holders: 18_900_000,
            change24h: 0.22,
        },
        {
            id: "4",
            sortIndex: 4,
            assetName: "WTI Crude Basket",
            assetSub: "JSOV_OIL · Backed Finance",
            assetIconSrc: iconGold,
            issuer: "Backed Assets GmbH",
            networks: [eth, poly],
            totalValueB: 44.7,
            sectors: ["Energy", "Crude Oil"],
            holders: 12_400_000,
            change24h: -0.41,
        },
        {
            id: "5",
            sortIndex: 5,
            assetName: "Perth Mint Gold",
            assetSub: "PMGT · InfiniGold",
            assetIconSrc: iconGold,
            issuer: "Perth Mint",
            networks: [eth, xrp],
            totalValueB: 38.1,
            sectors: ["Precious Metals", "Gold"],
            holders: 9_800_000,
            change24h: 0.09,
        },
        {
            id: "6",
            sortIndex: 6,
            assetName: "Copper Refined Token",
            assetSub: "COPR · Industrial Commodities Ltd",
            assetIconSrc: iconGold,
            issuer: "Industrial Commodities Ltd",
            networks: [bnb, poly],
            totalValueB: 31.5,
            sectors: ["Industrial Metals", "Copper"],
            holders: 7_200_000,
            change24h: 0.55,
        },
        {
            id: "7",
            sortIndex: 7,
            assetName: "Natural Gas Forward",
            assetSub: "NGAS · Etherfuse",
            assetIconSrc: iconGold,
            issuer: "Etherfuse",
            networks: [poly],
            totalValueB: 26.9,
            sectors: ["Energy", "Natural Gas"],
            holders: 5_100_000,
            change24h: -0.18,
        },
        {
            id: "8",
            sortIndex: 8,
            assetName: "Platinum Vault Receipt",
            assetSub: "JMWH · JM Bullion",
            assetIconSrc: iconGold,
            issuer: "JM Bullion",
            networks: [eth],
            totalValueB: 22.3,
            sectors: ["Precious Metals", "Platinum"],
            holders: 4_400_000,
            change24h: 0.14,
        },
        {
            id: "9",
            sortIndex: 9,
            assetName: "Corn Futures Index",
            assetSub: "CORN · AgriChain",
            assetIconSrc: iconGold,
            issuer: "AgriChain Digital",
            networks: [eth, arb],
            totalValueB: 19.6,
            sectors: ["Agriculture", "Grains"],
            holders: 3_900_000,
            change24h: -0.07,
        },
        {
            id: "10",
            sortIndex: 10,
            assetName: "Lithium Carbonate Spot",
            assetSub: "LITH · Battery Materials SPV",
            assetIconSrc: iconGold,
            issuer: "Battery Materials SPV",
            networks: [sol],
            totalValueB: 16.8,
            sectors: ["Battery Metals", "Lithium"],
            holders: 3_200_000,
            change24h: 0.63,
        },
        {
            id: "11",
            sortIndex: 11,
            assetName: "Brent Blend Note",
            assetSub: "BRNT · Securitize",
            assetIconSrc: iconGold,
            issuer: "Securitize",
            networks: [eth, poly],
            totalValueB: 15.2,
            sectors: ["Energy", "Crude Oil"],
            holders: 2_900_000,
            change24h: -0.29,
        },
        {
            id: "12",
            sortIndex: 12,
            assetName: "Carbon Credit Vintage",
            assetSub: "CRBN · Climate Ledger",
            assetIconSrc: iconGold,
            issuer: "Climate Ledger AG",
            networks: [poly, xrp],
            totalValueB: 12.4,
            sectors: ["Environmental", "Carbon"],
            holders: 2_100_000,
            change24h: 0.11,
        },
    ];
}

function padRows(staticRows: TokenizedCommodityRow[]): TokenizedCommodityRow[] {
    const issuers = ["Tether Holdings Limited", "Paxos", "Backed Assets GmbH", "Etherfuse", "Tokeny Solutions"];
    const sectorPairs = [
        ["Precious Metals", "Gold"],
        ["Energy", "Crude Oil"],
        ["Industrial Metals", "Copper"],
        ["Agriculture", "Softs"],
    ] as const;
    const out = [...staticRows];
    let i = out.length;
    while (out.length < TOTAL_RESULTS) {
        const n = i + 1;
        const pair = sectorPairs[n % sectorPairs.length]!;
        out.push({
            id: String(n),
            sortIndex: n,
            assetName: `Synthetic Commodity ${n}`,
            assetSub: `Program SPV ${(n % 30) + 1}`,
            assetIconSrc: "/assets/icons/usd.svg",
            issuer: issuers[n % issuers.length]!,
            networks: [
                { id: "eth", icon: "/assets/icons/ether.svg", alt: "Ethereum" },
                ...(n % 4 === 0 ? [{ id: "poly", icon: "/assets/icons/ether.svg", alt: "Polygon" }] : []),
            ],
            totalValueB: Number((0.55 + (n % 180) * 0.07 + (n % 13) * 0.012).toFixed(2)),
            sectors: [...pair],
            holders: 800_000 + ((n * 5_017) % 40_000_000),
            change24h: Number((((n % 13) - 6) * 0.05).toFixed(2)),
        });
        i += 1;
    }
    return out;
}

export function buildTokenizedCommodityRows(): TokenizedCommodityRow[] {
    return padRows(buildStaticRows());
}

export function TokenizedCommoditiesUniverseTable({
    title = "Tokenized Commodities",
    subtitle = "On-chain commodity wrappers by issuer, network, and sector",
    rows,
    downloadFileName = "tokenized-commodities-universe.csv",
    totalResults,
    itemsPerPage = ITEMS_PER_PAGE,
}: TokenizedCommoditiesUniverseTableProps = {}) {
    const rawRows = useMemo(() => rows ?? [], [rows]);
    const institutionalMode = useMemo(() => isInstitutionalMode(rawRows), [rawRows]);
    const desiredTotalResults = totalResults ?? rawRows.length;
    const baseRows = useMemo(() => {
        if (institutionalMode && desiredTotalResults > rawRows.length) {
            return padInstitutionalRows(rawRows, desiredTotalResults);
        }
        return rawRows;
    }, [desiredTotalResults, institutionalMode, rawRows]);
    const [sortKey, setSortKey] = useState<SortKey>("asset");
    const [sortDir, setSortDir] = useState<SortDir>("asc");
    const [userHasSorted, setUserHasSorted] = useState(false);
    const [page, setPage] = useState(1);
    const [expanded, setExpanded] = useState<Set<string>>(() => new Set());
    const [isDownloadMenuOpen, setIsDownloadMenuOpen] = useState(false);
    const downloadMenuRef = useRef<HTMLDivElement>(null);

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
                case "sectors":
                    cmp = a.sectors.join(",").localeCompare(b.sectors.join(","));
                    break;
                case "liquidity":
                    cmp = (a.liquidity ?? "").localeCompare(b.liquidity ?? "");
                    break;
                case "domicile":
                    cmp = (a.domicile?.label ?? "").localeCompare(b.domicile?.label ?? "");
                    break;
                case "structure":
                    cmp = (a.structure ?? "").localeCompare(b.structure ?? "");
                    break;
                default:
                    cmp = 0;
            }
            return cmp * dir;
        });
        return copy;
    }, [baseRows, sortKey, sortDir, userHasSorted]);

    const totalResultCount = desiredTotalResults;
    const totalPages = Math.max(1, Math.ceil(totalResultCount / itemsPerPage));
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
        const start = (safePage - 1) * itemsPerPage;
        return sortedRows.slice(start, start + itemsPerPage);
    }, [sortedRows, safePage, itemsPerPage]);

    const displayRows = useMemo(() => {
        const out: { row: TokenizedCommodityRow; depth: number }[] = [];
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
            setSortDir(key === "asset" || key === "issuer" || key === "sectors" ? "asc" : "desc");
        }
        setPage(1);
    };

    const toggleExpand = (id: string) => {
        setExpanded((prev) => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });
    };

    useEffect(() => {
        if (!isDownloadMenuOpen) return;
        const handleClickOutside = (event: MouseEvent) => {
            if (!downloadMenuRef.current?.contains(event.target as Node)) {
                setIsDownloadMenuOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, [isDownloadMenuOpen]);

    const escapeCsvCell = (value: string | number) => {
        const normalized = String(value ?? "");
        return `"${normalized.replace(/"/g, '""')}"`;
    };

    const escapeHtml = (value: string | number) => {
        return String(value ?? "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");
    };

    const exportCsv = useCallback(() => {
        const header = institutionalMode
            ? ["Fund", "Manager", "Strategy", "TotalValueB", "Liquidity", "Domicile", "Structure"]
            : ["Asset", "SubLabel", "Issuer", "Networks", "TotalValueB", "Sectors", "Holders", "Chg24h"];
        const lines = sortedRows.map((r) => {
            const cells = institutionalMode
                ? [
                      r.assetName,
                      r.issuer,
                      r.strategy ?? r.sectors[0] ?? "",
                      String(r.totalValueB),
                      r.liquidity ?? "",
                      r.domicile?.label ?? "",
                      r.structure ?? "",
                  ]
                : [
                      r.assetName,
                      r.assetSub,
                      r.issuer,
                      r.networks.map((n) => n.alt).join(";"),
                      String(r.totalValueB),
                      r.sectors.join(";"),
                      String(r.holders),
                      String(r.change24h),
                  ];
            return cells.map(escapeCsvCell).join(",");
        });
        const blob = new Blob([[header.join(","), ...lines].join("\n")], { type: "text/csv;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = downloadFileName.endsWith(".csv") ? downloadFileName : `${downloadFileName.split(".")[0]}.csv`;
        a.click();
        URL.revokeObjectURL(url);
    }, [downloadFileName, institutionalMode, sortedRows]);

    const exportExcel = useCallback(() => {
        const header = institutionalMode
            ? ["Fund", "Manager", "Strategy", "TotalValueB", "Liquidity", "Domicile", "Structure"]
            : ["Asset", "SubLabel", "Issuer", "Networks", "TotalValueB", "Sectors", "Holders", "Chg24h"];
        const lines = sortedRows.map((r) => {
            const cells = institutionalMode
                ? [
                      escapeHtml(r.assetName),
                      escapeHtml(r.issuer),
                      escapeHtml(r.strategy ?? r.sectors[0] ?? ""),
                      String(r.totalValueB),
                      escapeHtml(r.liquidity ?? ""),
                      escapeHtml(r.domicile?.label ?? ""),
                      escapeHtml(r.structure ?? ""),
                  ]
                : [
                      escapeHtml(r.assetName),
                      escapeHtml(r.assetSub),
                      escapeHtml(r.issuer),
                      escapeHtml(r.networks.map((n) => n.alt).join(";")),
                      String(r.totalValueB),
                      escapeHtml(r.sectors.join(";")),
                      String(r.holders),
                      String(r.change24h),
                  ];
            return `<tr>${cells.map((cell) => `<td>${cell}</td>`).join("")}</tr>`;
        });
        const html = `
            <html>
                <head><meta charset="utf-8" /></head>
                <body>
                    <table>
                        <thead>
                            <tr>${header.map((h) => `<th>${escapeHtml(h)}</th>`).join("")}</tr>
                        </thead>
                        <tbody>
                            ${lines.join("")}
                        </tbody>
                    </table>
                </body>
            </html>
        `.trim();
        const blob = new Blob([html], { type: "application/vnd.ms-excel;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `${downloadFileName.split(".")[0]}.xls`;
        a.click();
        URL.revokeObjectURL(url);
    }, [downloadFileName, institutionalMode, sortedRows]);

    const handleExport = useCallback(
        async (format: "png" | "csv" | "excel" | "svg") => {
            setIsDownloadMenuOpen(false);
            if (format === "csv") exportCsv();
            else if (format === "excel") exportExcel();
            else {
                console.warn(`${format.toUpperCase()} export not implemented for tables.`);
                exportCsv();
            }
        },
        [exportCsv, exportExcel],
    );

    const rangeStart = (safePage - 1) * itemsPerPage + 1;
    const rangeEnd = Math.min(safePage * itemsPerPage, totalResultCount);
    const footerStatus = `Showing ${rangeStart} to ${rangeEnd} of ${totalResultCount.toLocaleString("en-US")} results`;

    return (
        <Card className="flex flex-col rounded-[16px] border-border-subtle">
            <div className="flex flex-col gap-4 border-b border-white/5 px-5 pb-4 pt-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                        <h3 className="text-[17px] font-bold text-white">{title}</h3>
                        <p className="text-[13px] text-white/50">{subtitle}</p>
                    </div>
                    <div ref={downloadMenuRef} className="relative">
                        <Button
                            type="button"
                            size="sm"
                            className="h-[34px] gap-2 rounded-lg px-4 text-[12px]"
                            onClick={() => setIsDownloadMenuOpen((open) => !open)}
                            aria-haspopup="menu"
                            aria-expanded={isDownloadMenuOpen}
                        >
                            <Download className="h-3.5 w-3.5" />
                            Download
                            <ChevronDown className="h-3.5 w-3.5 opacity-50" />
                        </Button>

                        {isDownloadMenuOpen ? (
                            <div className="absolute right-0 top-full z-20 mt-2 min-w-[180px] rounded-xl border border-white/10 bg-[#17181c] p-1 shadow-xl">
                                {[
                                    { key: "png" as const, label: "PNG image", icon: FileImage },
                                    { key: "csv" as const, label: "CSV spreadsheet", icon: FileText },
                                    { key: "excel" as const, label: "Excel file", icon: FileSpreadsheet },
                                    { key: "svg" as const, label: "SVG image", icon: FileType },
                                ].map((option) => {
                                    const Icon = option.icon;
                                    return (
                                        <button
                                            key={option.key}
                                            type="button"
                                            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-white/85 transition hover:bg-white/5"
                                            onClick={() => {
                                                void handleExport(option.key);
                                            }}
                                        >
                                            <Icon className="h-4 w-4 text-white/65" />
                                            {option.label}
                                        </button>
                                    );
                                })}
                            </div>
                        ) : null}
                    </div>
                </div>
            </div>

            <div className="custom-scrollbar overflow-x-auto">
                <Table className="min-w-[1120px]">
                    <TableHeader className="border-none bg-card-tertiary">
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
                            <TableHead className="h-auto px-4 py-4">
                                <SortTableHeader
                                    label="Sectors"
                                    active={userHasSorted && sortKey === "sectors"}
                                    dir={sortDir}
                                    onClick={() => toggleSort("sectors")}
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
                            <TableHead className="h-auto px-5 py-4 text-right">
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
                                        "border-b border-white/5 transition-colors hover:bg-white/2",
                                        depth === 1 && "bg-white/2",
                                    )}
                                >
                                    <TableCell className="px-4 py-[18px]">
                                        {isTop ? (
                                            <button
                                                type="button"
                                                onClick={() => hasChildren && toggleExpand(row.id)}
                                                className={cn(
                                                    "flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-white/10 bg-white/4 text-white/70 transition-colors hover:bg-white/8 hover:text-white",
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
                                        <div className="flex min-w-0 items-center gap-3">
                                            {row.assetIconSrc ? (
                                                <div className="">
                                                    <>
                                                    </>
                                                </div>
                                            ) : (
                                                <div className="">
                                                <>
                                                </>
                                            </div>
                                            )}
                                            <div className="min-w-0">
                                                <div className="text-[13.5px] font-semibold text-white">{row.assetName}</div>
                                                <div className="text-[12px] text-white/45">{row.assetSub}</div>
                                            </div>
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
                                                    <Image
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
                                    <TableCell className="px-4 py-[18px]">
                                        <div className="flex flex-wrap gap-1.5">
                                            {row.sectors.map((s) => (
                                                <span
                                                    key={`${row.id}-${s}`}
                                                    className="inline-flex  rounded-md shadow-[inset_0_1px_10px_rgba(255,255,255,0.08),0_1px_2px_rgba(0,0,0,0.45)]! bg-card-tertiary px-3 py-2 text-[11px] text-white/85"
                                                >
                                                    {s}
                                                </span>
                                            ))}
                                        </div>
                                    </TableCell>
                                    <TableCell className="px-4 py-[18px] text-right text-[13.5px] text-white/90 tabular-nums">
                                        {formatHolders(row.holders)}
                                    </TableCell>
                                    <TableCell className="px-5 py-[18px] text-right">
                                        <PctCell value={row.change24h} />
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
