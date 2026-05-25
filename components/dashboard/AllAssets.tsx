"use client";

import { useMemo, useState } from "react";
import { ExternalLink } from "lucide-react";
import { ToggleSwitch } from "@/components/ui/toggle-switch";
import { TablePagination } from "@/components/common/table-pagination";
import type { AllAssetsProps } from "@/types/all-assets";
import Image from "next/image";
import { Card } from "../ui/card";

const SortIcon = () => (
  <svg
    width="12"
    height="12"
    viewBox="0 0 10 10"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className="inline ml-1.5 text-txt-muted/70 align-middle"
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

type SortKey =
  | "rank"
  | "symbol"
  | "name"
  | "category"
  | "value"
  | "d7"
  | "d30"
  | "apy"
  | "type"
  | "network";
type SortDir = "asc" | "desc";

function parseDisplayNumber(value: string) {
  const cleaned = value.replace(/[^0-9.+-]/g, "");
  const parsed = Number.parseFloat(cleaned);
  return Number.isFinite(parsed) ? parsed : 0;
}

function CoinBadge() {
  return (
    <Image src="/assets/icons/usd.svg" alt="Coin" width={20} height={20} />
  );
}

export function AllAssets({
  title = "All Assets",
  items,
  rows = [],
  distributedCount = 0,
  representedCount = 0,
  allCount = 0,
  summary,
  showStablecoinsToggle = true,
  includeStablecoins = false,
  onStablecoinsChange,
  onRegionClick,
  onCategoryClick,
}: AllAssetsProps) {
  const [page, setPage] = useState(1);
  const [sortKey, setSortKey] = useState<SortKey>("rank");
  const [sortDir, setSortDir] = useState<SortDir>("asc");
  const displayItems = items ?? rows;
  const filteredItems = useMemo(() => {
    return displayItems;
  }, [displayItems]);

  const sortedItems = useMemo(() => {
    const next = [...filteredItems];
    const dir = sortDir === "asc" ? 1 : -1;
    next.sort((a, b) => {
      switch (sortKey) {
        case "rank":
          return ((a.rank ?? 0) - (b.rank ?? 0)) * dir;
        case "symbol":
          return a.symbol.localeCompare(b.symbol) * dir;
        case "name":
          return a.name.localeCompare(b.name) * dir;
        case "category":
          return a.category.localeCompare(b.category) * dir;
        case "value":
          return (
            (parseDisplayNumber(a.value) - parseDisplayNumber(b.value)) * dir
          );
        case "d7":
          return (parseDisplayNumber(a.d7) - parseDisplayNumber(b.d7)) * dir;
        case "d30":
          return (parseDisplayNumber(a.d30) - parseDisplayNumber(b.d30)) * dir;
        case "apy":
          return (parseDisplayNumber(a.apy) - parseDisplayNumber(b.apy)) * dir;
        case "type":
          return a.type.localeCompare(b.type) * dir;
        case "network":
          return a.network.localeCompare(b.network) * dir;
        default:
          return 0;
      }
    });
    return next;
  }, [filteredItems, sortDir, sortKey]);

  const totalPages = Math.max(1, Math.ceil(sortedItems.length / 5));
  const safePage = Math.min(page, totalPages);
  const pagedItems = useMemo(() => {
    const start = (safePage - 1) * 5;
    return sortedItems.slice(start, start + 5);
  }, [safePage, sortedItems]);

  const resolvedSummary =
    summary ??
    (items
      ? {
          distributed: filteredItems.filter((asset) =>
            String(asset.type).includes("LIVE"),
          ).length,
          represented: filteredItems.length,
          all: filteredItems.length,
        }
      : {
          distributed: distributedCount,
          represented: representedCount,
          all: allCount,
        });

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setPage(1);
      setSortDir((current) => (current === "asc" ? "desc" : "asc"));
      return;
    }

    setPage(1);
    setSortKey(key);
    setSortDir(
      key === "rank" || key === "symbol" || key === "name" || key === "category"
        ? "asc"
        : "desc",
    );
  };

  const handleStablecoinsChange = (checked: boolean) => {
    setPage(1);
    onStablecoinsChange?.(checked);
  };

  return (
    <Card className=" border border-white/5 rounded-[20px] flex flex-col px-0 pt-4 w-full pb-4 relative shadow-lg bg-surface">
      <div className="flex flex-col xl:flex-row xl:items-center justify-between px-4 pb-4 gap-4 border-b border-white/5">
        <h2
          className="text-[20px] font-semibold tracking-wide"
          style={{ color: "var(--tenant-text-primary, #FFFFFF)" }}
        >
          {title}
        </h2>

        <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
          <div
            className="flex items-center gap-5 text-[13px] font-medium"
            style={{
              color: "var(--tenant-text-muted, rgba(255,255,255,0.55))",
            }}
          >
            <span className="flex items-center gap-2.5">
              Distributed:{" "}
              <span className="bg-[#1C1E23] text-white/90 px-2 py-px rounded-sm shadow-sm border border-white/5">
                {resolvedSummary.distributed}
              </span>
            </span>
            <span className="flex items-center gap-2.5">
              Represented:{" "}
              <span className="bg-[#1C1E23] text-white/90 px-2 py-px rounded-sm shadow-sm border border-white/5">
                {resolvedSummary.represented}
              </span>
            </span>
            <span className="flex items-center gap-2.5">
              All:{" "}
              <span className="bg-[#1C1E23] text-white/90 px-2 py-px rounded-sm shadow-sm border border-white/5">
                {resolvedSummary.all}
              </span>
            </span>
          </div>
          {showStablecoinsToggle ? (
            <ToggleSwitch
              checked={includeStablecoins}
              onCheckedChange={handleStablecoinsChange}
              className="bg-transparent border-0 p-0 gap-2.5"
              label="Include Stablecoins"
              labelClassName="text-[13px] font-normal text-white/90 tracking-wide"
            />
          ) : null}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left whitespace-nowrap">
          <thead className="bg-card-tertiary px-4 py-4">
            <tr className="border-t border-border-subtle">
              <th className="py-3 px-3 font-medium text-[#7D8087] text-[12px]">
                <button
                  type="button"
                  className="inline-flex items-center gap-1"
                  onClick={() => toggleSort("rank")}
                >
                  Rank <SortIcon />
                </button>
              </th>
              <th className="py-3 px-3 font-medium text-[#7D8087] text-[12px]">
                <button
                  type="button"
                  className="inline-flex items-center gap-1"
                  onClick={() => toggleSort("symbol")}
                >
                  Name <SortIcon />
                </button>
              </th>
              <th className="py-3 px-3 font-medium text-[#7D8087] text-[12px]">
                <button
                  type="button"
                  className="inline-flex items-center gap-1"
                  onClick={() => toggleSort("category")}
                >
                  Asset Class <SortIcon />
                </button>
              </th>
              <th className="py-3 px-3 font-medium text-[#7D8087] text-[12px]">
                <button
                  type="button"
                  className="inline-flex items-center gap-1"
                  onClick={() => toggleSort("value")}
                >
                  Total Value <SortIcon />
                </button>
              </th>
              <th className="py-3 px-3 font-medium text-[#7D8087] text-[12px]">
                <button
                  type="button"
                  className="inline-flex items-center gap-1"
                  onClick={() => toggleSort("d7")}
                >
                  7D <SortIcon />
                </button>
              </th>
              <th className="py-3 px-3 font-medium text-[#7D8087] text-[12px]">
                <button
                  type="button"
                  className="inline-flex items-center gap-1"
                  onClick={() => toggleSort("d30")}
                >
                  30D <SortIcon />
                </button>
              </th>
              <th className="py-3 px-3 font-medium text-[#7D8087] text-[12px]">
                <button
                  type="button"
                  className="inline-flex items-center gap-1"
                  onClick={() => toggleSort("apy")}
                >
                  7D APY <SortIcon />
                </button>
              </th>
              <th className="py-3 px-3 font-medium text-[#7D8087] text-[12px]">
                <button
                  type="button"
                  className="inline-flex items-center gap-1"
                  onClick={() => toggleSort("type")}
                >
                  Type <SortIcon />
                </button>
              </th>
              <th className="py-3 px-3 font-medium text-[#7D8087] text-[12px]">
                <button
                  type="button"
                  className="inline-flex items-center gap-1"
                  onClick={() => toggleSort("network")}
                >
                  Network <SortIcon />
                </button>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-subtle/50 ">
            {pagedItems.length === 0 ? (
              <tr>
                <td
                  colSpan={9}
                  className="py-10 text-center text-[13px] text-white/45"
                >
                  No asset screener data available from the public market API.
                </td>
              </tr>
            ) : (
              pagedItems.map((asset) => (
                <tr
                  key={asset.id}
                  className="hover:bg-white/[0.015] transition-colors group"
                >
                  <td className="py-2.5 px-3 text-xs text-white/80 font-medium">
                    #{asset.rank}
                  </td>
                  <td className="py-2.5 px-3">
                    <div className="flex items-center gap-3">
                      <CoinBadge />
                      <div className="flex flex-col leading-[1.3]">
                        <span className="text-xs font-medium text-white/90">
                          {asset.symbol}
                        </span>
                        <span className="text-[11.5px] text-[#7D8087]">
                          {asset.name}
                        </span>
                      </div>
                    </div>
                  </td>
                  <td className="py-2.5 px-3">
                    <span
                      role="button"
                      tabIndex={0}
                      onClick={(e) => {
                        e.preventDefault();
                        if (asset.categoryRaw) {
                          onCategoryClick?.(asset.categoryRaw);
                          window.open(`/overview?assetClass=${asset.categoryRaw}`, "_blank");
                        }
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          if (asset.categoryRaw) {
                            onCategoryClick?.(asset.categoryRaw);
                            window.open(`/overview?assetClass=${asset.categoryRaw}`, "_blank");
                          }
                        }
                      }}
                      className="text-xs transition-colors underline underline-offset-[3px] font-medium tracking-wide cursor-pointer"
                      style={{
                        color: "var(--tenant-accent, #5b87c7)",
                        textDecorationColor:
                          "color-mix(in srgb, var(--tenant-accent, #5b87c7) 35%, transparent)",
                      }}
                      onMouseEnter={(e) => {
                        (e.currentTarget as HTMLSpanElement).style.opacity =
                          "0.9";
                      }}
                      onMouseLeave={(e) => {
                        (e.currentTarget as HTMLSpanElement).style.opacity =
                          "1";
                      }}
                    >
                      {asset.category}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-xs text-white/90 font-medium tracking-wide">
                    {asset.value}
                  </td>
                  <td className="py-2.5 px-3 text-xs font-medium tracking-wide">
                    <span
                      className={
                        asset.d7up ? "text-[#22C55E]" : "text-[#F04646]"
                      }
                    >
                      {asset.d7}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-xs font-medium tracking-wide">
                    <span
                      className={
                        asset.d30up ? "text-[#22C55E]" : "text-[#F04646]"
                      }
                    >
                      {asset.d30}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-xs font-medium tracking-wide">
                    <span className="text-[#C9F263]">{asset.apy}</span>
                  </td>
                  <td className="py-2.5 px-3">
                    <span className="inline-block bg-card-tertiary shadow-[inset_0_1px_10px_rgba(255,255,255,0.08),0_1px_2px_rgba(0,0,0,0.45)]! border border-white/[0.06] rounded-md px-3 py-1 text-xs text-white tracking-wide">
                      {asset.type}
                    </span>
                  </td>
                  <td className="py-2.5 px-3">
                    <span
                      role="button"
                      tabIndex={0}
                      onClick={(e) => {
                        e.preventDefault();
                        if (asset.networkRaw !== undefined) {
                          onRegionClick?.(asset.networkRaw);
                          window.open(`/overview?region=${asset.networkRaw}`, "_blank");
                        }
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          if (asset.networkRaw) {
                             onRegionClick?.(asset.networkRaw);
                             window.open(`/overview?region=${asset.networkRaw}`, "_blank");
                          }
                        }
                      }}
                      className="inline-flex items-center gap-1.5 px-2 py-1 rounded-[5px] bg-[#1e2434]/80 border text-[12px] font-medium cursor-pointer hover:bg-[#232b3e] transition-colors"
                      style={{
                        borderColor:
                          "color-mix(in srgb, var(--tenant-accent, #2b3a56) 35%, #2b3a56)",
                        color: "var(--tenant-accent, #759cd4)",
                      }}
                    >
                      {asset.network}{" "}
                      <ExternalLink className="w-3.5 h-3.5 opacity-80" />
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <TablePagination
        currentPage={safePage}
        totalPages={totalPages}
        totalItems={sortedItems.length}
        startItem={sortedItems.length === 0 ? 0 : (safePage - 1) * 5 + 1}
        endItem={
          sortedItems.length === 0
            ? 0
            : Math.min(safePage * 5, sortedItems.length)
        }
        onPageChange={setPage}
        className="mt-1"
      />
    </Card>
  );
}
