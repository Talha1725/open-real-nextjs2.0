"use client";

import { useState, useMemo } from "react";

import { Coins } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Select as UiSelect } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import Image from "next/image";
import Link from "next/link";
import {
    LATEST_TRANSACTIONS_BRACKET_TABS,
    type LatestTransactionsBracketTab,
    type LatestTransactionsTableProps,
} from "@/types/latest-transactions";

const TABS = ["$0 - $100k", "$100k-$1M", "$1M-$10M", "$10M+"];

function formatCurrency(val: number) {
    return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD",
        maximumFractionDigits: 0,
    }).format(val);
}

function formatCompactUsd(val: number): string {
    const abs = Math.abs(val);
    if (abs >= 1_000_000_000) return `$${(val / 1_000_000_000).toFixed(2)}B`;
    if (abs >= 1_000_000) return `$${(val / 1_000_000).toFixed(1)}M`;
    if (abs >= 1_000) return `$${(val / 1_000).toFixed(1)}k`;
    return formatCurrency(val);
}

export function LatestTransactionsTable({
    title = "Latest Transactions",
    subtitle = "Recent market activity",
    showBracketTabs = true,
    showTimeFilter = true,
    instrumentRows,
    transactionRows,
    borderless = false,
    onRegionClick,
    onCategoryClick,
}: LatestTransactionsTableProps) {
    const [activeTab, setActiveTab] = useState<LatestTransactionsBracketTab>("$0 - $100k");
    const [filter, setFilter] = useState("24h");

    const useInstrument = Boolean(instrumentRows?.length);
    const hasTransactionRows = Boolean(transactionRows?.length);

    const displayData = useMemo(() => {
        if (!hasTransactionRows) return [];
        return transactionRows!;
    }, [hasTransactionRows, transactionRows]);

    const effectiveShowTabs = showBracketTabs && !useInstrument;
    const effectiveShowTimeFilter = showTimeFilter && !useInstrument;
    const isEmpty = !useInstrument && !hasTransactionRows;

    return (
        <Card className={cn("flex h-full flex-col overflow-hidden rounded-[16px] border-border-subtle bg-surface")}>
            <div className={cn("border-white/5 py-4", effectiveShowTabs ? "pb-0" : "pb-3", borderless ? "border-none" : "border-b border-white/5")}>
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center pb-4 px-4 border-b border-white/5">
                    <div className="flex flex-col gap-1">
                        <h3 className="text-[17px] font-bold flex items-center gap-2" style={{ color: "var(--tenant-text-primary, #FFFFFF)" }}>
                            {title}
                            <span className="flex h-2 w-2">
                                <span className="animate-ping absolute inline-flex h-2 w-2 rounded-full bg-emerald-400 opacity-75"></span>
                                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                            </span>
                        </h3>
                        <p className="text-[13px]" style={{ color: "var(--tenant-text-muted, rgba(255,255,255,0.50))" }}>
                            {subtitle}
                        </p>
                    </div>

                    {effectiveShowTimeFilter ? (
                        <UiSelect
                            options={[
                                { value: "24h", label: "Last 24h" },
                                { value: "7d", label: "Last 7d" },
                                { value: "30d", label: "Last 30d" },
                            ]}
                            value={filter}
                            onChange={setFilter}
                            containerClassName="w-auto"
                            className={cn("h-[34px] min-w-[110px] rounded-lg border-white/10")}
                        />
                    ) : null}
                </div>

                {effectiveShowTabs ? (
                    <div className="mt-4 flex items-center gap-7 px-4">
                        {LATEST_TRANSACTIONS_BRACKET_TABS.map((tab) => {
                            const isActive = activeTab === tab;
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
                                        <div
                                            className="absolute -bottom-px left-0 right-0 h-[2px] rounded-t-full"
                                            style={{ backgroundColor: "var(--tenant-accent, #4B6BFB)" }}
                                        />
                                    ) : null}
                                </button>
                            );
                        })}
                    </div>
                ) : null}
            </div>

            <div className="custom-scrollbar flex flex-1 flex-col overflow-y-auto ">
                {useInstrument && instrumentRows
                    ? instrumentRows.map((row, index) => (
                          <div
                              key={row.id}
                              className={cn(
                                  "flex flex-col gap-4 py-1 px-4 transition-colors hover:bg-white/2 sm:flex-row sm:items-center sm:justify-between sm:gap-4",
                                  index !== instrumentRows.length - 1 && "border-b border-white/5", borderless ? "border-none" : "border-b border-white/5",
                              )}
                          >
                              <div className="flex min-w-0 flex-1 items-center gap-3">
                                  <div
                                      className={cn(
                                          "flex  shrink-0 items-center justify-center rounded-full",
                                          row.iconClassName ?? "",
                                      )}>
                                      <Image src={'/assets/icons/usd.svg'} alt={row.title} width={24} height={24} className="w-5 h-5 text-white" />
                                  </div>
                                  <div className="min-w-0">
                                      <h4 className="text-[14px] font-medium text-white/95">{row.title}</h4>
                                      {row.subtitle ? (
                                          <p className="text-[12px] text-white/50">{row.subtitle}</p>
                                      ) : null}
                                  </div>
                              </div>

                              <div className="flex w-full flex-row items-center justify-between gap-4 sm:w-auto sm:justify-end sm:gap-6">
                                  <span className="text-[14px] font-semibold tabular-nums tracking-wide text-white/95 sm:w-24 sm:text-center">
                                      {row.amountDisplay ?? formatCompactUsd(row.amount)}
                                  </span>
                                  <div className="min-w-0 text-right text-[12px] text-white/50">
                                      {row.addressShort ? (
                                          <p className="font-mono text-[11px] text-white/65">{row.addressShort}</p>
                                      ) : null}
                                      <p>{row.network}</p>
                                      <p>{row.time}</p>
                                  </div>
                              </div>
                          </div>
                          ))
                    : isEmpty ? (
                        <div className="flex flex-1 items-center justify-center px-4 py-10 text-center text-[13px] text-white/45">
                            No transaction data available from the public market API.
                        </div>
                    ) : displayData.map((item, index) => (
                          <div
                              key={item.id}
                              className={cn(
                                  "flex items-center justify-between p-4 transition-colors hover:bg-white/2",
                                  index !== displayData.length - 1 && "border-b border-white/5",
                              )}
                          >
                              <div className="flex flex-col gap-1.5">
                                  <h4 className="text-[14px] font-medium text-white/95">{item.title}</h4>
                                  <div className="flex items-center gap-2 text-[12px] text-white/50">
                                      <span
                                          role="button"
                                          tabIndex={0}
                                          onClick={(e) => {
                                              e.preventDefault();
                                              if (item.networkRaw !== undefined) {
                                                  onRegionClick?.(item.networkRaw);
                                                  window.open(`/overview?region=${item.networkRaw}`, "_blank");
                                              }
                                          }}
                                          onKeyDown={(e) => {
                                              if (e.key === "Enter" || e.key === " ") {
                                                  if (item.networkRaw) {
                                                      onRegionClick?.(item.networkRaw);
                                                      window.open(`/overview?region=${item.networkRaw}`, "_blank");
                                                  }
                                              }
                                          }}
                                          className="inline-flex items-center rounded-full bg-white/6 px-2 py-0.5 text-white/70 hover:bg-white/10 transition-colors cursor-pointer"
                                      >
                                          {item.network}
                                      </span>
                                      <span>&bull;</span>
                                      <span
                                          role="button"
                                          tabIndex={0}
                                          onClick={(e) => {
                                              e.preventDefault();
                                              if (item.categoryRaw !== undefined) {
                                                  onCategoryClick?.(item.categoryRaw);
                                                  window.open(`/overview?assetClass=${item.categoryRaw}`, "_blank");
                                              }
                                          }}
                                          onKeyDown={(e) => {
                                              if (e.key === "Enter" || e.key === " ") {
                                                  if (item.categoryRaw) {
                                                      onCategoryClick?.(item.categoryRaw);
                                                      window.open(`/overview?assetClass=${item.categoryRaw}`, "_blank");
                                                  }
                                              }
                                          }}
                                          className="hover:text-white transition-colors cursor-pointer"
                                      >
                                          {item.type}
                                      </span>
                                  </div>
                              </div>

                              <div className="flex flex-col items-end gap-1.5">
                                  <span className="text-[14px] font-semibold tracking-wide text-white/95">
                                      {formatCurrency(item.amount)}
                                  </span>
                                  <div className="flex flex-col items-end">
                                      <span className="text-[12px] text-white/50">{item.time}</span>
                                      {item.status && (
                                          <span className="text-[11px] font-medium uppercase tracking-wider text-tenant-accent" style={{ color: "var(--tenant-accent)" }}>
                                              {item.status}
                                          </span>
                                      )}
                                  </div>
                              </div>
                          </div>
                      ))}
            </div>
        </Card>
    );
}
