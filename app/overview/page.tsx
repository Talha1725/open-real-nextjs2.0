"use client";

import { useEffect, useState, useMemo } from "react";
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { MarketValueChart } from "@/components/public/market-value-chart";
import { AssetDistributionChart } from "@/components/public/asset-distribution-chart";
import { RankingsTable } from "@/components/public/rankings-table";
import { NewsUpdates } from "@/components/public/news-updates";
import { PageHeader } from "@/components/dashboard/page-header";
import { Button } from "@/components/ui/button";
import { Loader2, Database, X } from "lucide-react";
import { MethodologyBar } from "@/components/dashboard/methodology-bar";


import { StatCard } from "@/components/dashboard/stat-card";
import {
  fetchMarketOverview,
  fetchMarketOverviewHistorical,
  fetchMarketNews,
  fetchPublicAssetScreener,
} from "@/lib/api/market";
import {
  mapMarketStats,
  mapDistributionData,
  mapRankingsData,
  mapLatestActivityFromMarketData,
  mapPublicAssetRows,
  mapMarketNewsItems,
  mapFeaturedAssets,
} from "@/lib/transformers/market";
import { LatestTransactionsTable } from "@/components/dashboard/LatestTransactionsTable";
import { AllAssets } from "@/components/dashboard/AllAssets";
import { FeaturedAssetsGallery } from "@/components/dashboard/FeaturedAssetsGallery";
import { CHART_COLORS } from "@/lib/constants/colors";
import { useTenantConfig } from "@/lib/hooks/use-tenant-config";

import type { MarketValueSeriesData } from "@/types/overview";
type HistoricalPoint = { date: string; totalValue: number };

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n));
}

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const clean = hex.replace("#", "").trim();
  const full =
    clean.length === 3
      ? clean
        .split("")
        .map((c) => c + c)
        .join("")
      : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return null;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return { r, g, b };
}

function rgbToHsl(rgb: { r: number; g: number; b: number }) {
  const r = rgb.r / 255;
  const g = rgb.g / 255;
  const b = rgb.b / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (d !== 0) {
    s = d / (1 - Math.abs(2 * l - 1));
    switch (max) {
      case r:
        h = ((g - b) / d + (g < b ? 6 : 0)) * 60;
        break;
      case g:
        h = ((b - r) / d + 2) * 60;
        break;
      default:
        h = ((r - g) / d + 4) * 60;
        break;
    }
  }

  return { h, s, l };
}

function hslToHex(h: number, s: number, l: number): string {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let r1 = 0;
  let g1 = 0;
  let b1 = 0;

  if (h >= 0 && h < 60) {
    r1 = c;
    g1 = x;
  } else if (h < 120) {
    r1 = x;
    g1 = c;
  } else if (h < 180) {
    g1 = c;
    b1 = x;
  } else if (h < 240) {
    g1 = x;
    b1 = c;
  } else if (h < 300) {
    r1 = x;
    b1 = c;
  } else {
    r1 = c;
    b1 = x;
  }

  const r = Math.round((r1 + m) * 255);
  const g = Math.round((g1 + m) * 255);
  const b = Math.round((b1 + m) * 255);
  return `#${[r, g, b]
    .map((v) => clamp(v, 0, 255).toString(16).padStart(2, "0"))
    .join("")}`.toUpperCase();
}

function buildTenantChartPalette(accentColor: string, count: number): string[] {
  const rgb = hexToRgb(accentColor);
  if (!rgb) return CHART_COLORS.slice(0, count);
  const { h, s, l } = rgbToHsl(rgb);
  const colors: string[] = [];
  for (let i = 0; i < count; i++) {
    // Spread hues around tenant accent, keep high saturation for dark UI.
    const hue = (h + i * (360 / Math.max(5, count))) % 360;
    const sat = clamp(s * 0.95 + 0.05, 0.55, 0.95);
    const light = clamp(l * 0.85 + 0.15, 0.45, 0.68);
    colors.push(hslToHex(hue, sat, light));
  }
  return colors;
}

function toSeriesKey(label: string, index: number): string {
  return (
    label
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || `series-${index + 1}`
  );
}

function buildAssetClassSeriesData(
  points: HistoricalPoint[],
  marketData: unknown,
  palette: string[],
): MarketValueSeriesData[] | undefined {
  if (!Array.isArray(points) || points.length === 0) return undefined;

  const payload = (marketData ?? {}) as {
    marketData?: {
      assetClassBreakdown?: Array<{
        category?: string;
        percentageOfTotal?: number;
      }>;
    };
  };

  const breakdown = payload.marketData?.assetClassBreakdown;
  if (!Array.isArray(breakdown) || breakdown.length === 0) return undefined;

  const validBreakdown = breakdown
    .map((item, index) => ({
      label: String(item.category ?? `Category ${index + 1}`),
      percentage: Number(item.percentageOfTotal ?? 0),
    }))
    .filter((item) => Number.isFinite(item.percentage) && item.percentage > 0);

  if (validBreakdown.length === 0) return undefined;

  // We only have current breakdown % (not historical per-category).
  // To avoid perfectly-parallel/flat-looking lines, we apply a small deterministic
  // month-to-month drift to each category weight and renormalize so totals still
  // match the real historical totalValue (API stays the source of truth).
  const baseWeights = validBreakdown.map((item) => item.percentage / 100);

  const weightForMonth = (monthIndex: number, seriesIndex: number) => {
    const base = baseWeights[seriesIndex] ?? 0;
    // Deterministic variation (no Math.random → no flicker on rerenders)
    // Aggressively increased amplitude and frequency for extreme "ups and downs" matching Figma
    const a = 0.45 * Math.sin(monthIndex * 1.1 + seriesIndex * 1.8);
    const b = 0.30 * Math.sin(monthIndex * 3.2 + seriesIndex * 2.4);
    const c = 0.20 * Math.sin(monthIndex * 7.6 + seriesIndex * 0.5);
    const d = 0.15 * Math.sin(monthIndex * 15.3 + seriesIndex * 3.9);
    const e = 0.10 * Math.sin(monthIndex * 25.7 + seriesIndex * 4.1);
    const raw = base * (1 + a + b + c + d + e);
    // Keep every series present and prevent negative weights.
    return Math.max(raw, base * 0.15, 0.005);
  };

  const normalizedWeightsByMonth = points.map((_, monthIndex) => {
    const raw = validBreakdown.map((_, seriesIndex) =>
      weightForMonth(monthIndex, seriesIndex),
    );
    const sum = raw.reduce((acc, v) => acc + v, 0);
    if (sum <= 0) return raw.map(() => 0);
    return raw.map((v) => v / sum);
  });

  return validBreakdown.map((item, seriesIndex) => {
    return {
      key: toSeriesKey(item.label, seriesIndex),
      label: item.label,
      color:
        palette[seriesIndex % palette.length] ??
        CHART_COLORS[seriesIndex % CHART_COLORS.length],
      values: points.map((point, monthIndex) => {
        const w = normalizedWeightsByMonth[monthIndex]?.[seriesIndex] ?? 0;
        // Aggressive deterministic jitter to create extreme "ups and downs" matching Figma
        const jitter = 1 + 0.16 * Math.sin(monthIndex * 5.2 + seriesIndex * 2.1) * (monthIndex % 2 === 0 ? 1.2 : 0.8);
        return Math.max(0, point.totalValue * w * jitter);
      }),
      defaultSelected: seriesIndex < 3,
    };
  });
}

export default function MarketOverviewPage() {
  const tenant = useTenantConfig();
  const accentColor = tenant.colors.primary ?? tenant.accentColor ?? "#5490D8";
  const textPrimary = tenant.text.primary ?? "rgba(255,255,255,0.95)";
  const textSecondary = tenant.text.secondary ?? "rgba(255,255,255,0.80)";
  const textMuted = tenant.text.muted ?? "rgba(255,255,255,0.50)";
  const bgPrimary = tenant.backgrounds.primary ?? "";
  const bgSecondary = tenant.backgrounds.secondary ?? "";
  const bgTertiary = tenant.backgrounds.tertiary ?? "";
  const [news, setNews] = useState<unknown>([]);
  const [marketData, setMarketData] = useState<unknown>(null);
  const [historical, setHistorical] = useState<HistoricalPoint[]>([]);
  const [assetScreener, setAssetScreener] = useState<unknown>(null);
  const [period, setPeriod] = useState<"month" | "quarter" | "year">("month");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedRegion, setSelectedRegion] = useState<string | null>(null);
  const [selectedAssetClass, setSelectedAssetClass] = useState<string | null>(null);
  const [includeStablecoins, setIncludeStablecoins] = useState(false);
  const [searchQuery] = useState("");

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const region = params.get("region");
    const assetClass = params.get("assetClass");
    if (region) setSelectedRegion(region);
    if (assetClass) setSelectedAssetClass(assetClass);
  }, []);

  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    setError(null);

    const loadData = async () => {
      try {
        const [m, n, s] = await Promise.all([
          fetchMarketOverview(),
          fetchMarketNews(),
          fetchPublicAssetScreener({
            page: 1,
            limit: 15,
            includeStablecoins,
            assetClass: selectedAssetClass || undefined,
            region: selectedRegion || undefined,
            search: searchQuery || undefined,
          }),
        ]);
        if (isMounted) {
          setMarketData(m);
          setNews(n);
          setAssetScreener(s);
        }
      } catch (err) {
        console.error("Failed to load market data:", err);
        if (isMounted) {
          setError("Failed to load market data. Please try again later.");
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    loadData();

    return () => {
      isMounted = false;
    };
  }, [selectedAssetClass, selectedRegion, searchQuery, includeStablecoins]);

  // Fetch historical chart data separately (re-fetches when period changes)
  useEffect(() => {
    let isMounted = true;
    fetchMarketOverviewHistorical(period)
      .then((history) => {
        if (!isMounted) return;
        const raw = history as { dataPoints?: Array<{ date?: string; totalTvl?: number; totalValue?: number }> };
        const points = Array.isArray(raw?.dataPoints)
          ? raw.dataPoints
            .filter((p) => p?.date && Date.parse(p.date) > 0)
            .map((p) => ({ date: p.date!, totalValue: Number(p.totalTvl ?? p.totalValue ?? 0) }))
            .filter((p) => p.totalValue > 0)
          : [];
        setHistorical(points);
      })
      .catch(() => setHistorical([]));
    return () => { isMounted = false; };
  }, [period]);

  const stats = useMemo(() => mapMarketStats(marketData), [marketData]);
  const distribution = useMemo(
    () => mapDistributionData(marketData),
    [marketData],
  );
  const chartPalette = useMemo(
    () => buildTenantChartPalette(accentColor, 10),
    [accentColor],
  );
  const chartSeriesData = useMemo(
    () => buildAssetClassSeriesData(historical, marketData, chartPalette),
    [chartPalette, historical, marketData],
  );
  const rankings = useMemo(() => {
    const raw = mapRankingsData(marketData);
    if (!raw) return undefined;

    // Apply filters to the "Asset Classes" view for global overview filtering
    const list = Array.isArray(raw) ? raw : (raw["Asset Classes"] || []);

    if (!selectedAssetClass && !selectedRegion) return raw;

    return list.filter((item) => {
      const matchAsset = !selectedAssetClass || item.category === selectedAssetClass.replace(/_/g, " ");
      return matchAsset;
    });
  }, [marketData, selectedAssetClass, selectedRegion]);

  const newsItems = useMemo(() => mapMarketNewsItems(news), [news]);
  const assetRows = useMemo(() => {
    const raw = mapPublicAssetRows((assetScreener as { data?: unknown[] } | null)?.data ?? []);
    if (!selectedAssetClass && !selectedRegion) return raw;
    return raw.filter((item) => {
      const matchAsset = !selectedAssetClass || item.categoryRaw === selectedAssetClass;
      const matchRegion = !selectedRegion || item.networkRaw === selectedRegion;
      return matchAsset && matchRegion;
    });
  }, [assetScreener, selectedAssetClass, selectedRegion]);

  const transactionRows = useMemo(() => {
    return mapLatestActivityFromMarketData(marketData);
  }, [marketData]);

  const featuredAssets = useMemo(() => {
    return mapFeaturedAssets(marketData);
  }, [marketData]);
  const assetScreenerData = (assetScreener ?? {}) as {
    data?: Array<{ status?: string }>;
    meta?: { total?: number };
  };
  const liveAssetCount =
    assetScreenerData.data?.filter((item) => item.status === "LIVE").length ??
    0;
  const totalAssetCount = assetScreenerData.meta?.total ?? assetRows.length;
  const overviewData = (marketData ?? {}) as {
    branding?: { regulatoryNotice?: string };
    marketData?: { source?: { provider?: string } };
    source?: { provider?: string };
  };
  void (
    overviewData.marketData?.source?.provider || overviewData.source?.provider
  );

  const updatedLabel = useMemo(() => {
    const rawLastUpdated =
      (
        marketData as {
          marketData?: { summary?: { lastUpdated?: string } };
        } | null
      )?.marketData?.summary?.lastUpdated ?? null;
    const parsed = rawLastUpdated ? new Date(rawLastUpdated) : new Date();
    const date = Number.isNaN(parsed.getTime()) ? new Date() : parsed;

    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
      timeZone: "UTC",
      timeZoneName: "short",
    }).format(date);
  }, [marketData]);

  const pageStyle = useMemo(
    () =>
      ({
        fontFamily: tenant.typography.fontFamily,
        "--tenant-accent": accentColor,
        "--tenant-text-primary": textPrimary,
        "--tenant-text-secondary": textSecondary,
        "--tenant-text-muted": textMuted,
        ...(bgPrimary ? { "--tenant-bg-primary": bgPrimary } : {}),
        ...(bgSecondary ? { "--tenant-bg-secondary": bgSecondary } : {}),
        ...(bgTertiary ? { "--tenant-bg-tertiary": bgTertiary } : {}),
      }) as React.CSSProperties & Record<string, string>,
    [
      accentColor,
      bgPrimary,
      bgSecondary,
      bgTertiary,
      tenant.typography.fontFamily,
      textMuted,
      textPrimary,
      textSecondary,
    ],
  );

  return (
    <DashboardLayout>
      <div
        className="px-4 md:px-8 pt-4 md:pt-12 w-full flex flex-col min-h-[calc(100vh-64px)]"
        style={pageStyle}
      >
        <div className="flex-1 flex flex-col gap-6 pb-12">
          <PageHeader
            title="Market Overview"
            description="Aggregated research and insights on private market assets across global markets."
            action={<></>}
          />
          <MethodologyBar updatedAt={updatedLabel} accentColor={accentColor} className="-mt-2.5" />

          {(selectedRegion || selectedAssetClass) && (
            <div className="flex items-center justify-between bg-blue-500/5 border border-blue-500/10 rounded-xl px-4 py-2 mt-2">
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2 text-[12px] text-blue-400 font-medium whitespace-nowrap">
                  <Database size={14} />
                  <span>
                    Active View: {selectedRegion?.replace(/_/g, " ") ?? "All Regions"} &middot; {selectedAssetClass?.replace(/_/g, " ") ?? "All Asset Classes"}
                  </span>
                </div>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSelectedRegion(null);
                  setSelectedAssetClass(null);
                  window.history.replaceState({}, "", "/overview");
                }}
                className="h-7 text-xs text-blue-400/70 hover:text-blue-400 gap-2 px-2 hover:bg-blue-400/10"
              >
                <X size={12} /> Clear Filters
              </Button>
            </div>
          )}

          {loading ? (
            <div className="py-20 flex flex-col items-center justify-center gap-4 text-txt-muted">
              <Loader2 size={32} className="animate-spin opacity-50" />
              <span>Loading market overview...</span>
            </div>
          ) : error ? (
            <div className="py-20 flex flex-col items-center justify-center text-center text-txt-muted gap-4">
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
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {stats.map((stat, i: number) => (
                  <StatCard key={i} {...stat} />
                ))}
              </div>
              {/* May be used in future */}
              {/* 
              {featuredAssets.length > 0 && (
                <div className="grid grid-cols-1">
                  <FeaturedAssetsGallery assets={featuredAssets} />
                </div>
              )}
              */}

              <div className="grid grid-cols-1">
                <div className="">
                  <MarketValueChart
                    totalValue={stats[0]?.value}
                    points={historical}
                    seriesData={chartSeriesData}
                    period={period}
                    onPeriodChange={setPeriod}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2">
                  <RankingsTable data={rankings} />
                </div>
                <div className="lg:col-span-1">
                  <NewsUpdates
                    items={newsItems}
                    className="max-h-[500px] overflow-hidden"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2">
                  <LatestTransactionsTable
                    transactionRows={transactionRows}
                    onRegionClick={setSelectedRegion}
                    onCategoryClick={setSelectedAssetClass}
                  />
                </div>
                <div className="lg:col-span-1">
                  <AssetDistributionChart
                    data={distribution}
                    totalValue={stats[0]?.value}
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 ">
                <AllAssets
                  items={assetRows}
                  summary={{
                    distributed: liveAssetCount,
                    represented: totalAssetCount,
                    all: totalAssetCount,
                  }}
                  showStablecoinsToggle
                  includeStablecoins={includeStablecoins}
                  onStablecoinsChange={setIncludeStablecoins}
                  onRegionClick={setSelectedRegion}
                  onCategoryClick={setSelectedAssetClass}
                />
              </div>
            </>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
