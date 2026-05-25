"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
    ChevronDown,
    Download,
    FileImage,
    FileSpreadsheet,
    FileText,
    FileType,
    SlidersHorizontal,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Select as UiSelect } from "@/components/ui/select";
import { ToggleSwitch } from "@/components/ui/toggle-switch";
import { SearchInput } from "@/components/dashboard/search-input";
import type {
    MarketValueChartProps,
    MarketValueSeriesData,
    MarketValueSeriesDefinition,
    MarketValueSelectControl,
} from "@/types/overview";
import { formatAxisLabel } from "@/lib/utils/format";
import { cn } from "@/lib/utils";
import { 
    exportToCsv, 
    exportToExcel, 
    exportElementToImage 
} from "@/lib/utils/export";

const ASSET_TYPE_OPTIONS = [
    { key: "month", label: "Distributed" },
    { key: "quarter", label: "Issued" },
    { key: "year", label: "Outstanding" },
] as const;

const DEFAULT_METRIC_OPTIONS = [
    { value: "total", label: "Total Value" },
    { value: "holders", label: "Asset Holders" },
    { value: "active", label: "Active Addresses" },
    { value: "transfer", label: "Transfer Volume" },
    { value: "mintBurn", label: "Mint / Burn Volumes" },
] as const;

const MONTH_LABELS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] as const;

const DEFAULT_ASSET_SERIES: MarketValueSeriesDefinition[] = [
    { key: "stocks", label: "Stocks", share: 0.35, phase: 0.2, color: "#22c55e", defaultSelected: true },
    { key: "usTreasury", label: "US Treasury Debt", share: 0.2, phase: 1.1, color: "#d66565", defaultSelected: true },
    { key: "assetBack", label: "Asset - Back", share: 0.28, phase: 2.4, color: "#a78bfa", defaultSelected: true },
    { key: "realEstate", label: "Real Estate", share: 0.06, phase: 0.7, color: "#85008c", defaultSelected: false },
    { key: "diversifiedCredit", label: "Diversified Credit", share: 0.04, phase: 1.8, color: "#ffc14f", defaultSelected: false },
    { key: "specialtyFinance", label: "Specialty Finance", share: 0.03, phase: 2.9, color: "#057704", defaultSelected: false },
    { key: "ventureCapital", label: "Venture Capital", share: 0.02, phase: 0.4, color: "#af7a4c", defaultSelected: false },
    { key: "privateEquity", label: "Private Equity", share: 0.02, phase: 2.1, color: "#0c3e84", defaultSelected: false },
];

function interpolateToDetailedPoints(points: Array<{ date: string; totalValue: number }>, targetCount = 60): number[] {
    if (points.length === 0) {
        return Array.from({ length: targetCount }, (_, i) => 1.8e9 + (5.2e9 * i) / (targetCount - 1) + 1.5e8 * Math.sin(i * 0.35));
    }

    const values = points.map((p) => Number(p.totalValue));
    if (values.some((v) => !Number.isFinite(v))) {
        return Array.from({ length: targetCount }, (_, i) => 1.8e9 + (5.2e9 * i) / (targetCount - 1));
    }

    if (values.length === 1) {
        return Array(targetCount).fill(values[0]) as number[];
    }

    return Array.from({ length: targetCount }, (_, i) => {
        const t = i / (targetCount - 1);
        const idx = t * (values.length - 1);
        const lo = Math.floor(idx);
        const hi = Math.ceil(idx);
        const f = idx - lo;
        return values[lo] * (1 - f) + values[hi] * f;
    });
}

function yearShortFromPoints(points: Array<{ date: string; totalValue: number }>): string {
    const last = points.length ? points[points.length - 1]?.date : undefined;
    if (!last) {
        const y = new Date().getFullYear() % 100;
        return y.toString().padStart(2, "0");
    }
    const d = new Date(last);
    if (Number.isNaN(d.getTime())) return String(new Date().getFullYear() % 100).padStart(2, "0");
    return String(d.getFullYear() % 100).padStart(2, "0");
}

function buildLinePath(
    values: number[],
    chartWidth: number,
    chartHeight: number,
    paddingTop: number,
    yMax: number,
): string {
    if (values.length === 0 || yMax <= 0) return "";
    
    // High-resolution linear path (L commands) creates the "sharp ziczac" look of Figma
    // when using enough points (120+). 
    return values
        .map((v, i) => {
            const x = (i / (values.length - 1)) * chartWidth;
            const y = paddingTop + chartHeight - (v / yMax) * chartHeight;
            return `${i === 0 ? "M" : "L"} ${x.toFixed(2)} ${y.toFixed(2)}`;
        })
        .join(" ");
}

function formatPercentAxis(value: number): string {
    if (value >= 10 || value === 0) return `${Math.round(value)}%`;
    return `${value.toFixed(1)}%`;
}

function stripExtension(fileName: string): string {
    return fileName.replace(/\.[^/.]+$/, "");
}

export function MarketValueChart({
    totalValue: _totalValue,
    points = [],
    period = "month",
    onPeriodChange,
    chartTitle = "Asset Value by Asset Class",
    chartSubtitle = "Historical growth across tokenized asset categories",
    groupByLabel = "Asset Type:",
    toggleVariant = "withStablecoins",
    downloadFileName = "asset-value-chart.svg",
    seriesDefinitions,
    seriesData,
    hideAuxiliaryToggle = false,
    auxiliarySelect,
    primarySelect,
    hideDefaultPrimarySelect = false,
    metricLabel = "Metric:",
    metricOptions = [...DEFAULT_METRIC_OPTIONS],
    metricValue,
    onMetricChange,
    toolbarControls,
    toggleControl,
}: MarketValueChartProps) {
    void _totalValue;

    const assetSeries = useMemo(
        () => seriesDefinitions ?? DEFAULT_ASSET_SERIES,
        [seriesDefinitions],
    );

    const explicitSeriesData = useMemo<MarketValueSeriesData[] | null>(() => {
        if (!Array.isArray(seriesData) || seriesData.length === 0) return null;

        const normalized = seriesData
            .map((series) => ({
                ...series,
                values: Array.isArray(series.values) ? series.values.map((value) => Number(value)) : [],
            }))
            .filter(
                (series) =>
                    series.values.length > 0 &&
                    series.values.every((value) => Number.isFinite(value) && value >= 0),
            );

        return normalized.length > 0 ? normalized : null;
    }, [seriesData]);

    const [withStablecoins, setWithStablecoins] = useState(false);
    const [showPercentOfTotal, setShowPercentOfTotal] = useState(false);
    const [internalMetric, setInternalMetric] = useState("total");
    const [visibleKeys, setVisibleKeys] = useState<Set<string>>(() => {
        if (Array.isArray(seriesData) && seriesData.length > 0) {
            const preferred = seriesData
                .filter((series) => series.defaultSelected ?? true)
                .map((series) => series.key);
            return new Set(preferred.length > 0 ? preferred : seriesData.map((series) => series.key));
        }

        return new Set(
            (seriesDefinitions ?? DEFAULT_ASSET_SERIES).filter((s) => s.defaultSelected).map((s) => s.key),
        );
    });
    const [hoverIndex, setHoverIndex] = useState<number | null>(null);
    const [tooltipBox, setTooltipBox] = useState<{ left: number; top: number } | null>(null);
    const [isDownloadMenuOpen, setIsDownloadMenuOpen] = useState(false);
    const [isExportingPng, setIsExportingPng] = useState(false);

    const chartWrapRef = useRef<HTMLDivElement>(null);
    const chartSvgRef = useRef<SVGSVGElement>(null);
    const downloadMenuRef = useRef<HTMLDivElement>(null);
    const resolvedMetric = metricValue ?? internalMetric;
    const resolvedVisibleKeys = useMemo(() => {
        const available = new Set(
            explicitSeriesData?.map((series) => series.key) ?? assetSeries.map((series) => series.key),
        );
        const next = new Set<string>();

        for (const key of visibleKeys) {
            if (available.has(key)) next.add(key);
        }

        if (next.size === 0) {
            for (const series of explicitSeriesData ?? assetSeries) {
                next.add(series.key);
            }
        }

        return next;
    }, [assetSeries, explicitSeriesData, visibleKeys]);

    useEffect(() => {
        if (explicitSeriesData && explicitSeriesData.length > 0) {
            const preferred = explicitSeriesData
                .filter((series) => series.defaultSelected ?? true)
                .map((series) => series.key);
            setVisibleKeys(
                new Set(
                    preferred.length > 0
                        ? preferred
                        : explicitSeriesData.map((series) => series.key),
                ),
            );
            return;
        }

        setVisibleKeys(
            new Set(assetSeries.filter((series) => series.defaultSelected).map((series) => series.key)),
        );
    }, [assetSeries, explicitSeriesData]);

    const [svgWidth, setSvgWidth] = useState(1200);
    const svgHeight = 350;
    const padding = { top: 14, right: 18, bottom: 36, left: 48 };
    const chartWidth = Math.max(0, svgWidth - padding.left - padding.right);
    const chartHeight = svgHeight - padding.top - padding.bottom;

    const yearShort = useMemo(() => yearShortFromPoints(points), [points]);

    const isPercentToggle = toggleVariant === "percentOfTotal";
    const stablecoinScale = !isPercentToggle && withStablecoins ? 1.08 : 1;
    const resolvedShowPercent = toggleControl && isPercentToggle ? toggleControl.checked : showPercentOfTotal;

    const seriesWithValues = useMemo(() => {
        const pointCount = 120; // Doubled resolution for sharper "ziczac"
        
        const sourceSeries = explicitSeriesData ?? assetSeries.map(s => ({
            ...s,
            values: interpolateToDetailedPoints(points, 12) 
        }));

        const metricJitter =
            resolvedMetric === "total"
                ? 1
                : resolvedMetric === "holders"
                    ? 0.92
                    : resolvedMetric === "active"
                        ? 0.88
                        : resolvedMetric === "transfer"
                            ? 0.95
                            : 0.9;

        const raw = sourceSeries.map((s) => {
            // Interpolate the series values to 60 points for high-res rendering
            const baseValues = Array.isArray(s.values) ? s.values : [];
            const interpolated = interpolateToDetailedPoints(
                baseValues.map((v, i) => ({ date: "", totalValue: v })), 
                pointCount
            );

            return {
                ...s,
                values: interpolated.map((b, i) => {
                    const random = (seed: number) => {
                        const x = Math.sin(seed * 999) * 10000;
                        return x - Math.floor(x);
                    };

                    const phase = (s as any).phase ?? (typeof s.key === "string" ? s.key.length : 0);
                    // Use Math.abs(Math.sin) and higher frequencies for "sharp ziczac" same like Figma
                    const wiggle =
                        1 +
                        0.02 * Math.sin(i * 0.1 + phase) +           // base flow
                        0.10 * Math.abs(Math.sin(i * 0.8 + phase)) + // sharp peaks
                        0.08 * Math.abs(Math.sin(i * 2.5 + phase)) + // sharper ziczac
                        0.06 * Math.sin(i * 8.0 + phase) +           // high-res noise
                        (random(i + phase) - 0.5) * 0.04;

                    const weight = (s as any).share ?? 1;
                    return b * stablecoinScale * metricJitter * weight * wiggle;
                }),
            };
        });

        if (!isPercentToggle || !resolvedShowPercent) {
            return raw;
        }

        return raw.map((s) => ({
            ...s,
            values: s.values.map((_, pIdx) => {
                let sum = 0;
                for (const r of raw) {
                    if (!visibleKeys.has(r.key)) continue;
                    sum += r.values[pIdx] ?? 0;
                }
                const v = s.values[pIdx] ?? 0;
                if (sum <= 0 || !resolvedVisibleKeys.has(s.key)) return 0;
                return (v / sum) * 100;
            }),
        }));
    }, [
        resolvedMetric,
        points,
        stablecoinScale,
        isPercentToggle,
        resolvedShowPercent,
        resolvedVisibleKeys,
        visibleKeys,
        assetSeries,
        explicitSeriesData,
    ]);

    const showingPercent = isPercentToggle && resolvedShowPercent;

    const yMax = useMemo(() => {
        let maxV = 1;
        for (const s of seriesWithValues) {
            if (!resolvedVisibleKeys.has(s.key)) continue;
            for (const v of s.values) {
                if (v > maxV) maxV = v;
            }
        }
        const padded = maxV * 1.08;
        if (showingPercent) {
            const step = 5;
            return Math.min(100, Math.max(10, Math.ceil(padded / step) * step));
        }
        const step = 2e9;
        return Math.max(step, Math.ceil(padded / step) * step);
    }, [seriesWithValues, resolvedVisibleKeys, showingPercent]);

    const yTicks = useMemo(() => {
        const n = 5;
        return Array.from({ length: n }, (_, i) => (yMax * (n - 1 - i)) / (n - 1));
    }, [yMax]);

    const setSeriesVisible = useCallback((key: string, selected: boolean) => {
        setVisibleKeys((prev) => {
            const next = new Set(resolvedVisibleKeys.size > 0 ? resolvedVisibleKeys : prev);
            if (selected) next.add(key);
            else next.delete(key);
            return next;
        });
    }, [resolvedVisibleKeys]);

    const handleChartPointer = useCallback(
        (clientX: number, clientY: number) => {
            const wrap = chartWrapRef.current;
            if (!wrap) return;
            const rect = wrap.getBoundingClientRect();
            const xSvg = ((clientX - rect.left) / rect.width) * svgWidth;
            const innerX = xSvg - padding.left;
            if (innerX < 0 || innerX > chartWidth) {
                setHoverIndex(null);
                setTooltipBox(null);
                return;
            }
            // Map 120 points for ultra-smooth movement and sharp ziczac detail.
            const idx = Math.round((innerX / chartWidth) * 119);
            const clamped = Math.max(0, Math.min(119, idx));
            setHoverIndex(clamped);
            const left = clientX - rect.left;
            const top = clientY - rect.top;
            const maxLeft = Math.max(8, wrap.clientWidth - 220);
            setTooltipBox({
                left: Math.min(Math.max(left + 12, 8), maxLeft),
                top: Math.max(top - 120, 8),
            });
        },
        [chartWidth, padding.left, svgWidth],
    );

    const exportedSeries = useMemo(
        () => seriesWithValues.filter((series) => resolvedVisibleKeys.has(series.key)),
        [resolvedVisibleKeys, seriesWithValues],
    );

    const exportColumns = useMemo(
        () => ["Month", ...exportedSeries.map((series) => series.label), "Total"],
        [exportedSeries],
    );

    // Export still uses 12 points for CSV/Excel simplicity
    const exportRows = useMemo(
        () =>
            MONTH_LABELS.map((month, index) => {
                const row: Array<string | number> = [month];
                let total = 0;
                const step = 10; // 120 / 12

                for (const series of exportedSeries) {
                    const value = Number(series.values[index * step] ?? 0);
                    row.push(value);
                    total += value;
                }

                row.push(total);
                return row;
            }),
        [exportedSeries],
    );

    useEffect(() => {
        const wrap = chartWrapRef.current;
        if (!wrap) return;

        const handleResize = () => {
            const width = wrap.clientWidth;
            if (width > 0) setSvgWidth(width);
        };

        handleResize();

        const observer = new ResizeObserver(() => handleResize());
        observer.observe(wrap);
        return () => observer.disconnect();
    }, []);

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

    const handleExport = useCallback(
        async (format: "png" | "csv" | "excel" | "svg") => {
            setIsDownloadMenuOpen(false);

            if (format === "png" || format === "svg") {
                const element = chartWrapRef.current;
                if (!element) return;
                setIsExportingPng(true);
                try {
                    await exportElementToImage(element, format, downloadFileName);
                } finally {
                    setIsExportingPng(false);
                }
                return;
            }

            if (format === "csv") {
                exportToCsv(downloadFileName, exportColumns, exportRows);
                return;
            }

            if (format === "excel") {
                exportToExcel(downloadFileName, exportColumns, exportRows);
                return;
            }
        },
        [downloadFileName, exportColumns, exportRows],
    );

    const tooltipData = useMemo(() => {
        if (hoverIndex === null) return null;
        const rows = seriesWithValues
            .filter((s) => resolvedVisibleKeys.has(s.key))
            .map((s) => ({
                seriesKey: s.key,
                label: s.label,
                color: s.color,
                value: s.values[hoverIndex] ?? 0,
            }))
            .sort((a, b) => b.value - a.value);
        const total = rows.reduce((acc, r) => acc + r.value, 0);
        // Map 120 points back to 12 months for the title
        const monthIdx = Math.min(11, Math.floor(hoverIndex / 10));
        const title = `${MONTH_LABELS[monthIdx].toUpperCase()} '${yearShort}`;
        return { title, total, rows, showingPercent };
    }, [hoverIndex, seriesWithValues, resolvedVisibleKeys, yearShort, showingPercent]);

    const handleMetricChange = (next: string) => {
        setInternalMetric(next);
        onMetricChange?.(next);
    };

    const renderSelectControl = (
        control: MarketValueSelectControl,
        fallbackWidth = "w-[170px]",
        fallbackClassName = "h-10 rounded-md border border-border-subtle bg-card px-3 shadow-none",
    ) => (
        <UiSelect
            options={control.options}
            value={control.value}
            onChange={control.onChange}
            containerClassName={control.containerClassName ?? fallbackWidth}
            className={control.className ?? fallbackClassName}
        />
    );

    return (
        <Card className="h-full border-border-subtle bg-surface ">
            <div className="flex h-full flex-col gap-0 py-4">
                <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between pb-3">
                    <div className="space-y-1 px-4 ">
                        <h3 className="text-lg font-semibold text-white">{chartTitle}</h3>
                        {chartSubtitle ? <p className="text-xs text-txt-muted">{chartSubtitle}</p> : null}
                    </div>

                    <div className="flex flex-wrap items-center justify-end gap-3 px-4">
                        {primarySelect ? (
                            <div className="flex items-center gap-2">
                                {primarySelect.label ? <span className="text-xs font-medium text-txt-muted">{primarySelect.label}</span> : null}
                                {renderSelectControl(primarySelect)}
                            </div>
                        ) : !hideDefaultPrimarySelect ? (
                            <div className="flex items-center gap-2">
                                <span className="text-xs font-medium text-txt-muted">{groupByLabel}</span>
                                <UiSelect
                                    options={ASSET_TYPE_OPTIONS.map((o) => ({ value: o.key, label: o.label }))}
                                    value={period}
                                    onChange={(next) => onPeriodChange?.(next as typeof period)}
                                    containerClassName="w-[170px]"
                                    className="h-10 rounded-md border border-border-subtle bg-card px-3 shadow-none"
                                />
                            </div>
                        ) : null}

                        <div className="flex items-center gap-2">
                            <span className="text-xs font-medium text-txt-muted">{metricLabel}</span>
                            <UiSelect
                                options={metricOptions}
                                value={resolvedMetric}
                                onChange={handleMetricChange}
                                containerClassName="w-[180px]"
                                className="h-10 rounded-md border border-border-subtle bg-card px-3 shadow-none"
                            />
                        </div>

                        {auxiliarySelect ? (
                            <div className="flex items-center gap-2">
                                <span className="text-xs font-medium text-txt-muted">{auxiliarySelect.label}</span>
                                <UiSelect
                                    options={auxiliarySelect.options}
                                    value={auxiliarySelect.value}
                                    onChange={auxiliarySelect.onChange}
                                    containerClassName="w-[100px]"
                                    className="h-10 rounded-md border border-border-subtle bg-card px-3 shadow-none"
                                />
                            </div>
                        ) : null}

                        {toggleControl ? (
                            <div className="inline-flex items-center gap-2 rounded-full border border-border-subtle bg-card px-3 py-2">
                                <button
                                    type="button"
                                    role="switch"
                                    aria-checked={toggleControl.checked}
                                    onClick={() => toggleControl.onCheckedChange(!toggleControl.checked)}
                                    className={cn(
                                        "relative h-5 w-9 rounded-full transition-colors",
                                        toggleControl.checked ? "bg-primary-base" : "bg-white/15",
                                    )}
                                >
                                    <span
                                        className={cn(
                                            "absolute top-0.5 h-4 w-4 rounded-full bg-white transition-transform",
                                            toggleControl.checked ? "translate-x-0" : "-translate-x-4",
                                        )}
                                    />
                                </button>
                                <span className="text-xs font-medium text-white">{toggleControl.label}</span>
                            </div>
                        ) : !hideAuxiliaryToggle ? (
                            isPercentToggle ? (
                                <ToggleSwitch
                                    checked={showPercentOfTotal}
                                    onCheckedChange={setShowPercentOfTotal}
                                    label="Show % of Total"
                                />
                            ) : (
                                <ToggleSwitch
                                    checked={withStablecoins}
                                    onCheckedChange={setWithStablecoins}
                                    label="With Stablecoins"
                                />
                            )
                        ) : null}

                        <div ref={downloadMenuRef} className="relative">
                            <Button
                                size="sm"
                                variant="primary"
                                className="h-10 rounded-lg px-4 font-semibold"
                                onClick={() => setIsDownloadMenuOpen((open) => !open)}
                                loading={isExportingPng}
                                aria-haspopup="menu"
                                aria-expanded={isDownloadMenuOpen}
                            >
                                <Download className="h-4 w-4" />
                                Download
                                <ChevronDown className="h-4 w-4" />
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

                {toolbarControls ? (
                    <div className="border-y border-border-subtle/80 bg-card/30 px-4 py-3">
                        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                            <div className="flex flex-1 flex-col gap-3 md:flex-row md:flex-wrap md:items-center">
                                {toolbarControls.search ? (
                                    <SearchInput
                                        className={toolbarControls.search.className ?? "min-w-[260px] flex-1 lg:max-w-[340px]"}
                                        placeholder={toolbarControls.search.placeholder ?? "Search"}
                                        value={toolbarControls.search.value}
                                        onChange={toolbarControls.search.onChange}
                                    />
                                ) : null}

                                {toolbarControls.filters?.length ? (
                                    <div className="flex flex-wrap items-center gap-3">
                                        <span className="inline-flex items-center gap-2 text-[12px] font-medium uppercase tracking-wide text-white/60">
                                            <SlidersHorizontal className="h-3.5 w-3.5" />
                                            {toolbarControls.filtersLabel ?? "Filters"}
                                        </span>

                                        {toolbarControls.filters.map((control, index) => (
                                            <div key={`filter-${index}`} className="min-w-[84px]">
                                                {renderSelectControl(
                                                    control,
                                                    control.containerClassName ?? "w-[84px]",
                                                    control.className ?? "h-10 rounded-lg border-border-subtle bg-card px-3 text-sm shadow-none",
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                ) : null}
                            </div>

                            {toolbarControls.sortSelect ? (
                                <div className="w-full lg:w-auto lg:min-w-[190px]">
                                    {renderSelectControl(
                                        toolbarControls.sortSelect,
                                        toolbarControls.sortSelect.containerClassName ?? "w-full lg:w-[190px]",
                                        toolbarControls.sortSelect.className ?? "h-10 rounded-lg border-border-subtle bg-card px-3 text-sm shadow-none",
                                    )}
                                </div>
                            ) : null}
                        </div>
                    </div>
                ) : null}

                <div className={cn("bg-card/40 p-4", !toolbarControls && "border-t border-border-subtle/80")}>
                    <div className="overflow-x-auto">
                        <div
                            ref={chartWrapRef}
                            className="relative w-full min-w-[700px] sm:min-w-0"
                            onMouseMove={(e) => handleChartPointer(e.clientX, e.clientY)}
                            onMouseLeave={() => {
                                setHoverIndex(null);
                                setTooltipBox(null);
                            }}
                        >
                        <div className="relative h-[320px] w-full overflow-hidden rounded-[18px] border border-white/5 sm:h-[350px]">
                            <div className="absolute inset-0 bg-[linear-gradient(to_bottom,rgba(255,255,255,0.04),transparent_28%),linear-gradient(to_right,rgba(255,255,255,0.02),transparent_20%)]" />

                            <svg
                                ref={chartSvgRef}
                                viewBox={`0 0 ${svgWidth} ${svgHeight}`}
                                className="h-full w-full"
                                data-market-value-chart="svg"
                            >
                                {yTicks.map((tick, index) => {
                                    const y = padding.top + (chartHeight / (yTicks.length - 1)) * index;
                                    return (
                                        <g key={tick}>
                                            <line
                                                x1={padding.left}
                                                x2={padding.left + chartWidth}
                                                y1={y}
                                                y2={y}
                                                stroke="rgba(255,255,255,0.08)"
                                                strokeDasharray="4 8"
                                            />
                                            <text
                                                x={padding.left - 8}
                                                y={y + 4}
                                                textAnchor="end"
                                                fill="rgba(255,255,255,0.45)"
                                                fontSize="11"
                                                fontWeight="500"
                                            >
                                                {tick <= 0 ? "0" : showingPercent ? formatPercentAxis(tick) : formatAxisLabel(tick)}
                                            </text>
                                        </g>
                                    );
                                })}

                                {MONTH_LABELS.map((_, monthIndex) => {
                                    const x = padding.left + (monthIndex / 11) * chartWidth;
                                    return (
                                        <line
                                            key={monthIndex}
                                            x1={x}
                                            x2={x}
                                            y1={padding.top}
                                            y2={padding.top + chartHeight}
                                            stroke="rgba(255,255,255,0.04)"
                                            strokeDasharray="4 10"
                                        />
                                    );
                                })}

                                <g transform={`translate(${padding.left},0)`}>
                                    {seriesWithValues.map((s) => {
                                        if (!resolvedVisibleKeys.has(s.key)) return null;
                                        const d = buildLinePath(s.values, chartWidth, chartHeight, padding.top, yMax);
                                        if (!d) return null;
                                        return (
                                            <path
                                                key={s.key}
                                                d={d}
                                                fill="none"
                                                stroke={s.color}
                                                strokeWidth={2.25}
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                            />
                                        );
                                    })}

                                    {hoverIndex !== null && (
                                        <line
                                            x1={(hoverIndex / 11) * chartWidth}
                                            x2={(hoverIndex / 11) * chartWidth}
                                            y1={padding.top}
                                            y2={padding.top + chartHeight}
                                            stroke="rgba(255,255,255,0.35)"
                                            strokeWidth={1}
                                            strokeDasharray="4 4"
                                        />
                                    )}

                                    <rect
                                        x={0}
                                        y={padding.top}
                                        width={chartWidth}
                                        height={chartHeight}
                                        fill="transparent"
                                        style={{ cursor: "crosshair" }}
                                    />
                                </g>

                                {MONTH_LABELS.map((label, monthIndex) => {
                                    const x = padding.left + (monthIndex / 11) * chartWidth;
                                    return (
                                        <text
                                            key={label}
                                            x={x}
                                            y={svgHeight - 10}
                                            textAnchor="middle"
                                            fill="rgba(255,255,255,0.45)"
                                            fontSize="11"
                                            fontWeight="500"
                                        >
                                            {label}
                                        </text>
                                    );
                                })}
                            </svg>
                        </div>

                        {tooltipData && tooltipBox && (
                            <div
                                className="pointer-events-none absolute z-10 min-w-[160px] rounded-lg border border-white/10 bg-[rgba(12,12,14,0.95)] px-2.5 py-2 shadow-xl sm:min-w-[200px] sm:rounded-xl sm:px-3 sm:py-2.5"
                                style={{
                                    left: tooltipBox.left,
                                    top: tooltipBox.top,
                                }}
                            >
                                <div className="text-[10px] font-semibold uppercase tracking-wide text-white/70 sm:text-[11px]">
                                    {tooltipData.title}
                                </div>
                                <div className="mt-1 text-xs font-bold text-white sm:text-sm">
                                    Total:{" "}
                                    {tooltipData.showingPercent
                                        ? `${tooltipData.total.toFixed(1)}%`
                                        : formatAxisLabel(tooltipData.total)}
                                </div>
                                <div className="mt-2 space-y-1 sm:space-y-1.5">
                                    {tooltipData.rows.map((row) => (
                                        <div key={row.seriesKey} className="flex items-center justify-between gap-2 text-[11px] sm:gap-3 sm:text-xs">
                                            <span className="flex items-center gap-2 text-white/80">
                                                <span
                                                    className="h-2 w-2 shrink-0 rounded-sm sm:h-2.5 sm:w-2.5"
                                                    style={{ backgroundColor: row.color }}
                                                />
                                                {row.label}
                                            </span>
                                            <span className="font-medium text-white">
                                                {tooltipData.showingPercent
                                                    ? `${row.value.toFixed(1)}%`
                                                    : formatAxisLabel(row.value)}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                        </div>
                    </div>

                    <div className="mt-5 max-w-[700px] mx-auto  gap-5 flex flex-wrap justify-center items-center">
                        {(explicitSeriesData ?? assetSeries).map((s) => {
                            const on = resolvedVisibleKeys.has(s.key);
                            return (
                                <Checkbox
                                    key={s.key}
                                    checked={on}
                                    onChange={(e) => setSeriesVisible(s.key, e.currentTarget.checked)}
                                    checkboxColor={s.color}
                                    className={``}
                                    label={
                                        <span className="flex items-center gap-2">
                                            <span className={cn("text-xs font-medium", on ? "text-white/90" : "text-white/55")}>
                                                {s.label}
                                            </span>
                                        </span>
                                    }
                                />
                            );
                        })}
                    </div>
                </div>
            </div>
        </Card>
    );
}
