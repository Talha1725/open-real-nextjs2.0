"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { DataExportDropdown } from "@/components/dashboard/data-export-dropdown";
import { exportToCsv, exportToExcel, exportElementToImage } from "@/lib/utils/export";
import { TablePagination } from "@/components/common/table-pagination";
import Image from "next/image";
import { Card } from "../ui/card";
import { Select as UiSelect } from "@/components/ui/select";

const SortIcon = () => (
    <svg width="12" height="12" viewBox="0 0 10 10" fill="none" xmlns="http://www.w3.org/2000/svg" className="inline ml-1.5 text-txt-muted/70 align-middle">
        <path d="M3 8V2M3 2L1 4M3 2L5 4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M7 2V8M7 8L5 6M7 8L9 6" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
);

function CoinBadge() {
    return (
        <Image src="/assets/icons/usd.svg" alt="Coin" width={20} height={20} />
    );
}

type NetworkKey = "ethereum" | "tron" | "bsc" | "solana" | "polygon";

const NETWORK_ICON_SRC: Record<NetworkKey, { src: string; alt: string }> = {
    ethereum: { src: "/assets/icons/usd.svg", alt: "Ethereum" },
    tron: { src: "/assets/icons/ether.svg", alt: "Tron" },
    bsc: { src: "/assets/icons/avalan.svg", alt: "BNB Chain" },
    solana: { src: "/assets/icons/bnb.svg", alt: "Solana" },
    polygon: { src: "/assets/icons/polygon.svg", alt: "Polygon" },
};

function NetworkBadges({ networks }: { networks: NetworkKey[] }) {
    const icons = networks.map((n) => NETWORK_ICON_SRC[n]);

    return (
        <div className="flex items-center -space-x-2">
            {icons.map((icon) => (
                <span
                    key={icon.alt}
                    className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-white/10 bg-[#121317] shadow-sm"
                    title={icon.alt}
                    aria-label={icon.alt}
                >
                    <Image
                        src={icon.src}
                        alt={icon.alt}
                        width={22}
                        height={22}
                        className=""
                    />
                </span>
            ))}
        </div>
    );
}

function ChevronCell() {
    return (
        <button
            type="button"
            className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-white/10 bg-white/5 text-white/70 hover:bg-white/10 hover:text-white transition-colors"
            aria-label="Open details"
            title="Open details"
        >
            <svg width="14" height="14" viewBox="0 0 20 20" fill="none" aria-hidden>
                <path
                    d="M8 5l5 5-5 5"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                />
            </svg>
        </button>
    );
}

function FilterSelect({
    label,
    value,
    onChange,
    options,
}: {
    label: string;
    value: string;
    onChange: (value: string) => void;
    options: Array<{ label: string; value: string }>;
}) {
    return (
        <div className="flex items-center gap-2">
            <span className="text-[12px] text-white/60 font-medium whitespace-nowrap">{label}</span>
            <UiSelect
                value={value}
                onChange={onChange}
                options={options}
                placeholder="Any"
                containerClassName="w-[160px]"
                className="h-10 min-h-0 rounded-[10px] px-3 text-[12px] border border-border-subtle bg-card"
            />
        </div>
    );
}

export type StableCoinTableRow = {
    id: number | string;
    stablecoin: string;
    ticker: string;
    issuer: string;
    backing: string;
    marketValue: string;
    chg7d: string;
    chg7dUp: boolean;
    holders: string;
    apy: string;
    networks: NetworkKey[];
};

type StableCoinTableProps = {
    rows?: StableCoinTableRow[];
};

const PAGE_SIZE = 5;

export function StableCoinTable({ rows = [] }: StableCoinTableProps) {
    const [page, setPage] = useState(1);
    const [networkFilter, setNetworkFilter] = useState("any");
    const [peggedFilter, setPeggedFilter] = useState("any");
    const [isExporting, setIsExporting] = useState(false);
    const tableRef = useRef<HTMLDivElement>(null);

    const filteredAssets = useMemo(() => {
        return rows.filter((a) => {
            const networkOk = networkFilter === "any" ? true : a.networks.includes(networkFilter as NetworkKey);
            const peggedOk = peggedFilter === "any" ? true : a.ticker === peggedFilter;
            return networkOk && peggedOk;
        });
    }, [networkFilter, peggedFilter, rows]);

    const totalPages = Math.max(1, Math.ceil(filteredAssets.length / PAGE_SIZE));
    const safePage = Math.min(page, totalPages);
    const startIndex = filteredAssets.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE;
    const pagedAssets = filteredAssets.slice(startIndex, startIndex + PAGE_SIZE);

    const peggedOptions = useMemo(() => {
        const uniqueTickers = Array.from(new Set(rows.map((row) => row.ticker).filter(Boolean))).sort();
        return [
            { label: "Any", value: "any" },
            ...uniqueTickers.map((ticker) => ({ label: ticker, value: ticker })),
        ];
    }, [rows]);

    const handleExport = useCallback(
        async (format: "csv" | "excel" | "png" | "svg") => {
            const header = ["Stablecoin", "Ticker", "Issuer", "Backing", "Market Value", "7D Chg", "Holders", "APY", "Networks"];
            const dataRows = filteredAssets.map((a) => [
                a.stablecoin,
                a.ticker,
                a.issuer,
                a.backing,
                a.marketValue,
                a.chg7d,
                a.holders,
                a.apy,
                a.networks.join(";"),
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
        [filteredAssets],
    );

    return (
        <Card ref={tableRef} className="border border-white/5 rounded-[20px] flex flex-col w-full font-sans pb-5 relative shadow-lg">
            {/* Header */}
            <div className="px-6 pt-5 pb-4 border-b border-white/5">
                <div className="flex md:flex-row flex-col items-center justify-between gap-4">
                    <h2 className="text-[16px] font-semibold text-white tracking-wide">Stablecoin Universe</h2>

                    <div className="flex md:flex-row flex-col items-center gap-3">
                                               <FilterSelect
                            label="Network:"
                            value={networkFilter}
                            onChange={setNetworkFilter}
                            options={[
                                { label: "Any", value: "any" },
                                { label: "Ethereum", value: "ethereum" },
                                { label: "Tron", value: "tron" },
                                { label: "BNB Chain", value: "bsc" },
                                { label: "Solana", value: "solana" },
                                { label: "Polygon", value: "polygon" },
                            ]}
                        />
                        <FilterSelect
                            label="Pegged Asset:"
                            value={peggedFilter}
                            onChange={setPeggedFilter}
                            options={peggedOptions}
                        />
                        <DataExportDropdown onExport={handleExport} loading={isExporting} />
                    </div>
                </div>
            </div>

            {/* Table */}
            <div className="overflow-x-auto">
                <table className="w-full text-left whitespace-nowrap">
                    <thead>
                        <tr className="border-b border-border-subtle">
                            <th className="py-3 px-3 font-medium text-[#7D8087] text-[12px]">Stablecoin <SortIcon /></th>
                            <th className="py-3 px-3 font-medium text-[#7D8087] text-[12px]">Issuer <SortIcon /></th>
                            <th className="py-3 px-3 font-medium text-[#7D8087] text-[12px]">Backing <SortIcon /></th>
                            <th className="py-3 px-3 font-medium text-[#7D8087] text-[12px]">Market Value <SortIcon /></th>
                            <th className="py-3 px-3 font-medium text-[#7D8087] text-[12px]">7D Chg <SortIcon /></th>
                            <th className="py-3 px-3 font-medium text-[#7D8087] text-[12px]">Holders <SortIcon /></th>
                            <th className="py-3 px-3 font-medium text-[#7D8087] text-[12px]">APY <SortIcon /></th>
                            <th className="py-3 px-3 font-medium text-[#7D8087] text-[12px]">Network <SortIcon /></th>
                            <th className="py-3 px-3" />
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-border-subtle/50">
                        {pagedAssets.length > 0 ? (
                            pagedAssets.map((asset) => (
                                <tr key={asset.id} className="hover:bg-white/1.5 transition-colors group">
                                    <td className="py-3.5 px-3">
                                        <div className="flex items-center gap-3">
                                            <CoinBadge />
                                            <div className="flex flex-col leading-[1.2]">
                                                <span className="text-[13px] font-medium text-white/90">{asset.stablecoin}</span>
                                                <span className="text-[11.5px] text-[#7D8087]">{asset.ticker}</span>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="py-3.5 px-3 text-[13px] text-white/85 font-medium">
                                        {asset.issuer}
                                    </td>
                                    <td className="py-3.5 px-3">
                                        <span className="inline-flex items-center rounded-full bg-[#1B1D22] border border-white/6 px-2.5 py-1 text-[11.5px] text-white/75 shadow-sm">
                                            {asset.backing}
                                        </span>
                                    </td>
                                    <td className="py-3.5 px-3 text-[13px] text-white/90 font-medium tracking-wide">
                                        {asset.marketValue}
                                    </td>
                                    <td className="py-3.5 px-3 text-[13px] font-medium tracking-wide">
                                        <span className={asset.chg7dUp ? "text-[#4CAF82]" : "text-[#D66565]"}>
                                            {asset.chg7d}
                                        </span>
                                    </td>
                                    <td className="py-3.5 px-3 text-[13px] text-white/85 font-medium">
                                        {asset.holders}
                                    </td>
                                    <td className="py-3.5 px-3 text-[13px] font-medium tracking-wide">
                                        <span className={asset.apy === "—" ? "text-white/50" : "text-[#4CAF82]"}>
                                            {asset.apy}
                                        </span>
                                    </td>
                                    <td className="py-3.5 px-3">
                                        <NetworkBadges networks={asset.networks} />
                                    </td>
                                    <td className="py-3.5 px-3 text-right">
                                        <ChevronCell />
                                    </td>
                                </tr>
                            ))
                        ) : (
                            <tr>
                                <td colSpan={9} className="py-10 text-center text-[14px] text-white/40">
                                    No stablecoin data available.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            {/* Footer */}
            <TablePagination
                currentPage={safePage}
                totalPages={totalPages}
                totalItems={filteredAssets.length}
                startItem={filteredAssets.length === 0 ? 0 : startIndex + 1}
                endItem={filteredAssets.length === 0 ? 0 : Math.min(startIndex + PAGE_SIZE, filteredAssets.length)}
                onPageChange={setPage}
                className="mt-1 px-5"
            />
        </Card>
    );
}
