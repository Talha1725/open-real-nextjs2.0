"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { MethodologyBar } from "@/components/dashboard/methodology-bar";
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatCard } from "@/components/dashboard/stat-card";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/utils/format";
import { fetchPublicAssetScreener } from "@/lib/api/market";
import {
  TokenizedAssetsUniverseTable,
  type TokenizedAssetRow,
} from "./tokenized-assets-universe-table";
import type { PublicAssetScreenerItem } from "@/types/market";

function plainSummaryFromApi(text: string | undefined): string | undefined {
  if (!text?.trim()) return undefined;
  const t = text.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  return t || undefined;
}

function toTableRows(items: PublicAssetScreenerItem[]): TokenizedAssetRow[] {
  return items.map((item) => {
    const min = Number(item.minimumAmount ?? 0);
    const max = Number(item.maximumAmount ?? 0);
    const representative =
      Number.isFinite(min) && min > 0 ? min : Number.isFinite(max) ? max : 0;
    const assetName = item.title ?? "Untitled";
    return {
      id: item.id,
      assetClassKey: String(item.assetClass ?? ""),
      listingStatus: String(item.status ?? ""),
      assetSymbol: assetName,
      assetName,
      assetSubtitle:
        item.drawerIssuerManager ??
        item.issuerLabel ??
        item.summary ??
        item.regionLabel ??
        item.region?.replace(/_/g, " ") ??
        "Global",
      marketValueB: representative > 0 ? representative / 1_000_000_000 : 0,
      yieldApyPct: Number(item.yieldApyPct ?? 0),
      holders: Number(item.holders ?? 0),
      change7dPct: Number(item.change7dPct ?? 0),
      change7dApyPct: Number(item.change7dApyPct ?? 0),
      type: item.displayType
        ? `#${item.displayType}`
        : item.assetClass
          ? `#${String(item.assetClass).replace(/_/g, " ")}`
          : item.status
            ? `#${item.status}`
            : "#LIVE",
      externalHref: "#",
      assetIconSrc: "/assets/icons/usd.svg",
      drawerStatus: item.drawerStatus,
      drawerAbout:
        item.drawerAbout?.trim() || plainSummaryFromApi(item.summary),
      drawerIssuerManager: item.drawerIssuerManager ?? item.issuerLabel,
      drawerJurisdiction: item.drawerJurisdiction,
      drawerMinInvestment: item.drawerMinInvestment,
      drawerMaturity: item.drawerMaturity,
      drawerCreditRating: item.drawerCreditRating,
      drawerLastUpdated: item.drawerLastUpdated,
      drawerTags: item.drawerTags,
      drawerPriceTrend: item.drawerPriceTrend,
    };
  });
}

function formatBillions(value: number): string {
  if (value >= 1_000_000_000) return `$${(value / 1_000_000_000).toFixed(2)}B`;
  if (value >= 1_000_000) return `$${(value / 1_000_000).toFixed(1)}M`;
  return `$${value.toFixed(0)}`;
}

export function AssetScreenerOverview() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [rows, setRows] = useState<TokenizedAssetRow[]>([]);
  const [totalResults, setTotalResults] = useState(0);
  const [updatedLabel, setUpdatedLabel] = useState(() =>
    formatDate(new Date().toISOString()),
  );
  const [summary, setSummary] = useState({
    totalAssets: 0,
    filteredAssets: 0,
    totalAssetValue: 0,
    leadingAssetClass: "N/A",
    leadingAssetClassCount: 0,
    avgYield: 0,
  });
  const [assetClassFilterOptions, setAssetClassFilterOptions] = useState<
    Array<{ key: string; label: string }>
  >([]);

  const onFilteredRowCountChange = useCallback((visible: number) => {
    setSummary((s) => ({ ...s, filteredAssets: visible }));
  }, []);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const screener = await fetchPublicAssetScreener({
          page: 1,
          limit: 100,
          section: "asset-screener",
          includeStablecoins: true,
        });
        if (!mounted) return;

        // Request already passes section=asset-screener; do not re-filter by
        // publicMarketSection (omitting it would incorrectly drop valid rows).
        const sourceItems = screener.data ?? [];
        const universeTotal = screener.meta?.total ?? sourceItems.length;
        const mappedRows = toTableRows(sourceItems);
        const totalAssetValue = sourceItems.reduce((sum, item) => {
          const minimum = Number(item.minimumAmount ?? 0);
          const maximum = Number(item.maximumAmount ?? 0);
          const representative =
            Number.isFinite(minimum) && minimum > 0
              ? minimum
              : Number.isFinite(maximum)
                ? maximum
                : 0;
          return sum + representative;
        }, 0);
        const avgYield =
          sourceItems.length > 0
            ? sourceItems.reduce(
                (sum, item) => sum + Number(item.yieldApyPct ?? 0),
                0,
              ) / sourceItems.length
            : 0;
        const classCounts = sourceItems.reduce((map, item) => {
          const label = String(item.assetClass ?? "Unknown").replace(/_/g, " ");
          map.set(label, (map.get(label) ?? 0) + 1);
          return map;
        }, new Map<string, number>());
        const leading = Array.from(classCounts.entries())
          .map(([label, count]) => ({ label, count }))
          .sort((a, b) => b.count - a.count)[0];
        const lastUpdated =
          sourceItems[0]?.approvedAt ?? new Date().toISOString();

        setRows(mappedRows);
        setTotalResults(mappedRows.length);
        setUpdatedLabel(formatDate(lastUpdated));
        setSummary({
          totalAssets: universeTotal,
          filteredAssets: universeTotal,
          totalAssetValue: totalAssetValue / 1_000_000_000,
          leadingAssetClass: leading?.label ?? "N/A",
          leadingAssetClassCount: leading?.count ?? 0,
          avgYield,
        });
        setAssetClassFilterOptions(
          (screener.filters?.assetClasses ?? []).map((x) => ({
            key: x.key,
            label: x.label,
          })),
        );
      } catch (err) {
        console.error("Failed to load asset screener:", err);
        if (mounted) setError("Failed to load asset screener data.");
      } finally {
        if (mounted) setLoading(false);
      }
    };
    load();
    return () => {
      mounted = false;
    };
  }, []);

  const statGrid = (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
      <StatCard
        title="Total Assets"
        value={String(summary.totalAssets)}
        subtitle="in universe"
        tooltip="Aggregate market cap of major fiat-pegged stablecoins."
      />
      <StatCard
        title="Filtered Assets"
        value={String(summary.filteredAssets)}
        subtitle={`of ${summary.totalAssets} total`}
        tooltip="Approximate on-chain transfer volume over the trailing 30 days."
      />
      <StatCard
        title="Total Asset Value"
        value={formatBillions(summary.totalAssetValue)}
        subtitle="in universe"
        tooltip="Net change in circulating units over the trailing 30 days."
      />
      <StatCard
        title="Leading Asset Class"
        value={summary.leadingAssetClass}
        subtitle={`${summary.leadingAssetClassCount} instruments`}
        tooltip="Unique addresses with a non-zero balance across tracked networks."
      />
      <StatCard
        title="Avg. Yield"
        value={`${summary.avgYield.toFixed(2)}%`}
        subtitle="universe average"
        tooltip="Average yield across the current screener universe."
      />
    </div>
  );

  return (
    <DashboardLayout>
      <div className="flex min-h-[calc(100vh-64px)] w-full flex-col px-4 pt-4 md:px-8 md:pt-12">
        <div className="flex flex-1 flex-col gap-6 pb-12 md:pb-20">
          <PageHeader
            title="Asset Screener"
            description="Search, filter, and compare tokenized assets across asset classes, issuers, and structures."
            action={<></>}
          />

          <MethodologyBar updatedAt={updatedLabel} />

          {loading ? (
            <div className="py-20 flex flex-col items-center justify-center gap-4 text-txt-muted">
              <Loader2 size={32} className="animate-spin opacity-50" />
              <span>Loading asset screener...</span>
            </div>
          ) : error ? (
            <div className="py-10 flex flex-col items-center gap-4 text-center text-txt-muted">
              <p>{error}</p>
              <Button
                variant="outline"
                onClick={() => window.location.reload()}
              >
                Try Again
              </Button>
            </div>
          ) : (
            <>
              {statGrid}
              <TokenizedAssetsUniverseTable
                title="All Tokenized Assets"
                rows={rows}
                downloadFileName="all-tokenized-assets.csv"
                totalResults={totalResults}
                itemsPerPage={10}
                assetClassFilterOptions={assetClassFilterOptions}
                onFilteredRowCountChange={onFilteredRowCountChange}
              />
            </>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
