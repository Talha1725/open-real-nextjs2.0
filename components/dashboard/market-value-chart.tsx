"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, Download, FileImage, FileSpreadsheet, FileText, FileType } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Select as UiSelect } from "@/components/ui/select";
import { ToggleSwitch } from "@/components/ui/toggle-switch";
import { MarketValueChartProps } from "@/types/overview";
import { formatAxisLabel } from "@/lib/utils/format";
import { cn } from "@/lib/utils";

const ASSET_TYPE_OPTIONS = [
    { key: "month", label: "Distributed" },
    { key: "quarter", label: "Issued" },
    { key: "year", label: "Outstanding" },
] as const;

const MONTH_LABELS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] as const;

// Backend-driven charts can provide arbitrary series keys.
type SeriesKey = string;

type AssetSeriesDef = {
    key: SeriesKey;
    label: string;
    share: number;
    phase: number;
    color: string;
    defaultSelected: boolean;
};

const ASSET_SERIES: AssetSeriesDef[] = [
    { key: "stocks", label: "Stocks", share: 0.35, phase: 0.2, color: "#22c55e", defaultSelected: true },
    { key: "usTreasury", label: "US Treasury Debt", share: 0.2, phase: 1.1, color: "#d66565", defaultSelected: true },
    { key: "assetBack", label: "Asset - Back", share: 0.28, phase: 2.4, color: "#a78bfa", defaultSelected: true },
    { key: "realEstate", label: "Real Estate", share: 0.06, phase: 0.7, color: "#85008c", defaultSelected: false },
    { key: "diversifiedCredit", label: "Diversified Credit", share: 0.04, phase: 1.8, color: "#ffc14f", defaultSelected: false },
    { key: "specialtyFinance", label: "Specialty Finance", share: 0.03, phase: 2.9, color: "#057704", defaultSelected: false },
    { key: "ventureCapital", label: "Venture Capital", share: 0.02, phase: 0.4, color: "#af7a4c", defaultSelected: false },
    { key: "privateEquity", label: "Private Equity", share: 0.02, phase: 2.1, color: "#0c3e84", defaultSelected: false },
];

function interpolateTo12Months(points: Array<{ date: string; totalValue: number }>): number[] {
    if (points.length === 0) {
        return Array.from({ length: 12 }, (_, i) => 1.8e9 + (5.2e9 * i) / 11 + 1.5e8 * Math.sin(i * 0.35));
    }

    const values = points.map((p) => Number(p.totalValue));
    if (values.some((v) => !Number.isFinite(v))) {
        return Array.from({ length: 12 }, (_, i) => 1.8e9 + (5.2e9 * i) / 11);
    }

    if (values.length === 1) {
        return Array(12).fill(values[0]) as number[];
    }

    return Array.from({ length: 12 }, (_, i) => {
        const t = i / 11;
        const idx = t * (values.length - 1);
        const lo = Math.floor(idx);
        const hi = Math.ceil(idx);
        const f = idx - lo;
        return values[lo] * (1 - f) + values[hi] * f;
    });
}

function interpolateValuesTo12Months(values: number[]): number[] {
    if (values.length === 0) {
        return Array.from({ length: 12 }, () => 0);
    }

    const clean = values.map((v) => Number(v)).map((v) => (Number.isFinite(v) && v >= 0 ? v : 0));
    if (clean.length === 1) return Array(12).fill(clean[0]) as number[];

    return Array.from({ length: 12 }, (_, i) => {
        const t = i / 11;
        const idx = t * (clean.length - 1);
        const lo = Math.floor(idx);
        const hi = Math.ceil(idx);
        const f = idx - lo;
        return clean[lo] * (1 - f) + clean[hi] * f;
    });
}

function niceCeil(value: number): number {
    if (!Number.isFinite(value) || value <= 0) return 1;
    const exp = Math.floor(Math.log10(value));
    const base = 10 ** exp;
    const frac = value / base;
    const nice = frac <= 1 ? 1 : frac <= 2 ? 2 : frac <= 5 ? 5 : 10;
    return nice * base;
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
    yMin: number,
    yMax: number,
): string {
    if (values.length === 0) return "";
    const range = yMax - yMin;
    if (!Number.isFinite(range) || range <= 0) return "";
    return values
        .map((v, i) => {
            const x = (i / 11) * chartWidth;
            const clamped = Math.min(yMax, Math.max(yMin, v));
            const y = paddingTop + chartHeight - ((clamped - yMin) / range) * chartHeight;
            return `${i === 0 ? "M" : "L"} ${x.toFixed(2)} ${y.toFixed(2)}`;
        })
        .join(" ");
}

function stripExtension(fileName: string): string {
    return fileName.replace(/\.[^/.]+$/, "");
}

function downloadBlob(blob: Blob, fileName: string) {
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = fileName;
    anchor.click();
    URL.revokeObjectURL(url);
}

function escapeCsvCell(value: string | number): string {
    const normalized = String(value ?? "");
    return `"${normalized.replace(/"/g, '""')}"`;
}

function escapeHtml(value: string | number): string {
    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

async function svgToPngBlob(svg: SVGSVGElement, width: number, height: number): Promise<Blob> {
    const clonedSvg = svg.cloneNode(true) as SVGSVGElement;
    clonedSvg.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    clonedSvg.setAttribute("width", String(width));
    clonedSvg.setAttribute("height", String(height));

    const background = document.createElementNS("http://www.w3.org/2000/svg", "rect");
    background.setAttribute("x", "0");
    background.setAttribute("y", "0");
    background.setAttribute("width", "100%");
    background.setAttribute("height", "100%");
    background.setAttribute("fill", "#141518");
    clonedSvg.insertBefore(background, clonedSvg.firstChild);

    const serialized = new XMLSerializer().serializeToString(clonedSvg);
    const encoded = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(serialized)}`;

    const image = new Image();
    image.decoding = "sync";

    await new Promise<void>((resolve, reject) => {
        image.onload = () => resolve();
        image.onerror = () => reject(new Error("Failed to render chart image"));
        image.src = encoded;
    });

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;

    const context = canvas.getContext("2d");
    if (!context) {
        throw new Error("Canvas export is unavailable");
    }

    context.fillStyle = "#141518";
    context.fillRect(0, 0, width, height);
    context.drawImage(image, 0, 0, width, height);

    const blob = await new Promise<Blob | null>((resolve) => {
        canvas.toBlob(resolve, "image/png");
    });
    if (!blob) {
        throw new Error("Failed to encode chart image");
    }

    return blob;
}

export function MarketValueChart({
    totalValue: _totalValue,
    points = [],
    period = "month",
    onPeriodChange,
    chartTitle = "Asset Value by Asset Class",
    chartSubtitle = "Historical growth across tokenized asset categories",
    groupByLabel = "Asset Type:",
    downloadFileName = "asset-value-chart.svg",
    seriesData,
}: MarketValueChartProps) {
    void _totalValue;

    const [withStablecoins, setWithStablecoins] = useState(false);
    const [metric, setMetric] = useState<"total" | "holders" | "active" | "transfer" | "mintBurn">("total");

    const explicitSeriesData = useMemo(() => {
        if (!Array.isArray(seriesData) || seriesData.length === 0) return null;
        return seriesData.map((s) => ({
            key: String(s.key ?? ""),
            label: String(s.label ?? ""),
            color: String(s.color ?? "#ffffff"),
            defaultSelected: s.defaultSelected ?? true,
            // Keep length stable so interpolation indexes match `points`.
            values: Array.isArray(s.values)
                ? s.values.map((v) => {
                      const n = Number(v);
                      return Number.isFinite(n) && n >= 0 ? n : 0;
                  })
                : [],
        }));
    }, [seriesData]);

    const [visibleKeys, setVisibleKeys] = useState<Set<SeriesKey>>(() => {
        return new Set(ASSET_SERIES.filter((s) => s.defaultSelected).map((s) => s.key));
    });
    const [hoverIndex, setHoverIndex] = useState<number | null>(null);
    const [tooltipBox, setTooltipBox] = useState<{ left: number; top: number } | null>(null);
    const [isDownloadMenuOpen, setIsDownloadMenuOpen] = useState(false);
    const [isExportingPng, setIsExportingPng] = useState(false);

    const chartWrapRef = useRef<HTMLDivElement>(null);
    const chartSvgRef = useRef<SVGSVGElement>(null);
    const downloadMenuRef = useRef<HTMLDivElement>(null);

    const [svgWidth, setSvgWidth] = useState(1200);
    const svgHeight = 350;
    const padding = { top: 14, right: 18, bottom: 36, left: 48 };
    const chartWidth = Math.max(0, svgWidth - padding.left - padding.right);
    const chartHeight = svgHeight - padding.top - padding.bottom;

    const yearShort = useMemo(() => yearShortFromPoints(points), [points]);

    const resolvedVisibleKeys = useMemo(() => {
        const available = new Set((explicitSeriesData ?? ASSET_SERIES).map((s) => s.key));
        const next = new Set<SeriesKey>();

        for (const key of visibleKeys) {
            if (available.has(key)) next.add(key);
        }

        // If we have backend series and nothing is selected (or selection is stale),
        // fall back to backend defaults.
        if (next.size === 0 && explicitSeriesData && explicitSeriesData.length > 0) {
            const preferred = explicitSeriesData
                .filter((s) => s.defaultSelected ?? true)
                .map((s) => s.key);
            return new Set(preferred.length > 0 ? preferred : explicitSeriesData.map((s) => s.key));
        }

        if (next.size === 0) {
            for (const s of ASSET_SERIES) next.add(s.key);
        }

        return next;
    }, [explicitSeriesData, visibleKeys]);

    const seriesWithValues = useMemo(() => {
        const mult = withStablecoins ? 1.08 : 1;
        const metricJitter =
            metric === "total"
                ? 1
                : metric === "holders"
                    ? 0.92
                    : metric === "active"
                        ? 0.88
                        : metric === "transfer"
                            ? 0.95
                            : 0.9;

        const random = (seed: number) => {
            const x = Math.sin(seed * 999) * 10000;
            return x - Math.floor(x);
        };

        // If backend series are provided, use them as the base so the line shape matches real API fluctuations.
        if (explicitSeriesData) {
            return explicitSeriesData.map((s) => {
                const base12 = interpolateValuesTo12Months(s.values);
                return {
                    key: s.key,
                    label: s.label,
                    color: s.color,
                    values: base12.map((b, i) => {
                        // IMPORTANT: when API provides series values, do not distort them.
                        // We only apply the existing UI multipliers (stablecoins + metric).
                        void i;
                        return Math.max(0, b * mult * metricJitter);
                    }),
                };
            });
        }

        // Fallback to the synthetic multi-series design when backend series are not available.
        const base = interpolateTo12Months(points);
        return ASSET_SERIES.map((s) => ({
            ...s,
            values: base.map((b, i) => {
                const wiggle =
                    1 +
                    0.18 * Math.sin(i * 1.4 + s.phase) + // medium wave
                    0.12 * Math.sin(i * 3.2 + s.phase * 2) + // sharper wave
                    0.09 * Math.sin(i * 6.5 + s.phase * 3) + // high frequency
                    (random(i + s.phase) - 0.5) * 0.35 + // random spikes
                    (i > 5 ? (random(i * 2 + s.phase) - 0.5) * 0.2 : 0); // later volatility

                let value = b * mult * metricJitter * s.share * wiggle;

                if (i === 4 || i === 8) {
                    const shockRand = random(i * 13 + s.phase * 7);
                    value *= 1 + (shockRand - 0.5) * 0.5;
                }

                const noise = (Math.sin(i * 2.7) + Math.sin(i * 5.1)) * 0.08;
                value *= 1 + noise;

                const jag = (random(i * 7 + s.phase * 101) - 0.5) * 0.12;
                value *= 1 + jag;

                return Math.max(0, value);
            }),
        }));
    }, [explicitSeriesData, metric, points, withStablecoins]);

    const yDomain = useMemo(() => {
        let maxV = 0;
        for (const s of seriesWithValues) {
            if (!resolvedVisibleKeys.has(s.key)) continue;
            for (const v of s.values) {
                if (!Number.isFinite(v)) continue;
                if (v > maxV) maxV = v;
            }
        }
        // Full-scale chart (0 → max). Keeps values visually "proper" and not zoomed-in small.
        const paddedMax = maxV > 0 ? maxV * 1.08 : 1;
        return { yMin: 0, yMax: niceCeil(paddedMax) };
    }, [resolvedVisibleKeys, seriesWithValues]);

    const yTicks = useMemo(() => {
        const n = 5;
        return Array.from({ length: n }, (_, i) => {
            const t = (n - 1 - i) / (n - 1);
            return yDomain.yMin + (yDomain.yMax - yDomain.yMin) * t;
        });
    }, [yDomain]);

    const setSeriesVisible = useCallback((key: SeriesKey, selected: boolean) => {
        setVisibleKeys((prev) => {
            const next = new Set(prev.size > 0 ? prev : resolvedVisibleKeys);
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
            const idx = Math.round((innerX / chartWidth) * 11);
            const clamped = Math.max(0, Math.min(11, idx));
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

    const tooltipData = useMemo(() => {
        if (hoverIndex === null) return null;
        const rows = seriesWithValues
            .filter((s) => resolvedVisibleKeys.has(s.key))
            .map((s) => ({
                label: s.label,
                color: s.color,
                value: s.values[hoverIndex] ?? 0,
            }))
            .sort((a, b) => b.value - a.value);
        const total = rows.reduce((acc, r) => acc + r.value, 0);
        const title = `${MONTH_LABELS[hoverIndex].toUpperCase()} '${yearShort}`;
        return { title, total, rows };
    }, [hoverIndex, resolvedVisibleKeys, seriesWithValues, yearShort]);

    const exportedSeries = useMemo(
        () => seriesWithValues.filter((series) => resolvedVisibleKeys.has(series.key)),
        [resolvedVisibleKeys, seriesWithValues],
    );

    const exportColumns = useMemo(
        () => ["Month", ...exportedSeries.map((series) => series.label), "Total"],
        [exportedSeries],
    );

    const exportRows = useMemo(
        () =>
            MONTH_LABELS.map((month, index) => {
                const row: Array<string | number> = [month];
                let total = 0;

                for (const series of exportedSeries) {
                    const value = Number(series.values[index] ?? 0);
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

        handleResize(); // Initial measurement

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

    const exportSvg = useCallback(() => {
        const svg = chartSvgRef.current;
        if (!svg) return;

        const serialized = new XMLSerializer().serializeToString(svg);
        const blob = new Blob([serialized], { type: "image/svg+xml;charset=utf-8" });
        downloadBlob(blob, `${stripExtension(downloadFileName)}.svg`);
    }, [downloadFileName]);

    const exportPng = useCallback(async () => {
        const svg = chartSvgRef.current;
        if (!svg) return;

        setIsExportingPng(true);
        try {
            const blob = await svgToPngBlob(svg, svgWidth, svgHeight);
            downloadBlob(blob, `${stripExtension(downloadFileName)}.png`);
        } finally {
            setIsExportingPng(false);
        }
    }, [downloadFileName, svgHeight, svgWidth]);

    const exportCsv = useCallback(() => {
        const csv = [exportColumns, ...exportRows]
            .map((row) => row.map((cell) => escapeCsvCell(cell)).join(","))
            .join("\n");
        const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
        downloadBlob(blob, `${stripExtension(downloadFileName)}.csv`);
    }, [downloadFileName, exportColumns, exportRows]);

    const exportExcel = useCallback(() => {
        const html = `
            <html>
                <head>
                    <meta charset="utf-8" />
                </head>
                <body>
                    <table>
                        <thead>
                            <tr>${exportColumns.map((column) => `<th>${escapeHtml(column)}</th>`).join("")}</tr>
                        </thead>
                        <tbody>
                            ${exportRows
                                .map(
                                    (row) =>
                                        `<tr>${row.map((cell) => `<td>${escapeHtml(cell)}</td>`).join("")}</tr>`,
                                )
                                .join("")}
                        </tbody>
                    </table>
                </body>
            </html>
        `.trim();
        const blob = new Blob([html], { type: "application/vnd.ms-excel;charset=utf-8" });
        downloadBlob(blob, `${stripExtension(downloadFileName)}.xls`);
    }, [downloadFileName, exportColumns, exportRows]);

    const handleExport = useCallback(
        async (format: "png" | "csv" | "excel" | "svg") => {
            setIsDownloadMenuOpen(false);

            if (format === "png") {
                await exportPng();
                return;
            }

            if (format === "csv") {
                exportCsv();
                return;
            }

            if (format === "excel") {
                exportExcel();
                return;
            }

            exportSvg();
        },
        [exportCsv, exportExcel, exportPng, exportSvg],
    );

    return (
        <Card className="h-full border-border-subtle bg-card">
            <div className="flex h-full flex-col gap-6 py-6">
                <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
                    <div className="space-y-1 px-6">
                        <h3 className="text-lg font-semibold text-white">{chartTitle}</h3>
                        {chartSubtitle ? <p className="text-xs text-txt-muted">{chartSubtitle}</p> : null}
                    </div>

                    <div className="flex flex-wrap items-center justify-end gap-3 px-6">
                        <div className="flex items-center gap-2">
                            <span className="text-xs font-medium text-txt-muted">{groupByLabel}</span>
                            <UiSelect
                                options={ASSET_TYPE_OPTIONS.map((o) => ({ value: o.key, label: o.label }))}
                                value={period}
                                onChange={(next) => onPeriodChange?.(next as typeof period)}
                                containerClassName="w-[170px]"
                                className="h-10 rounded-full border border-border-subtle bg-card px-3 shadow-none"
                            />
                        </div>

                        <div className="flex items-center gap-2">
                            <span className="text-xs font-medium text-txt-muted">Metric:</span>
                            <UiSelect
                                options={[
                                    { value: "total", label: "Total Value" },
                                    { value: "holders", label: "Asset Holders" },
                                    { value: "active", label: "Active Addresses" },
                                    { value: "transfer", label: "Transfer Volume" },
                                    { value: "mintBurn", label: "Mint / Burn Volumes" },
                                ]}
                                value={metric}
                                onChange={(next) => setMetric(next as typeof metric)}
                                containerClassName="w-[180px]"
                                className="h-10 rounded-full border border-border-subtle bg-card px-3 shadow-none"
                            />
                        </div>

                        <ToggleSwitch
                            checked={withStablecoins}
                            onCheckedChange={setWithStablecoins}
                            label="With Stablecoins"
                        />

                        <div ref={downloadMenuRef} className="relative">
                            <Button
                                size="sm"
                                variant="primary"
                                className="h-10 rounded-full px-4 font-semibold"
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

                <div className=" border-t border-border-subtle/80 bg-card/40 px-6 py-4">
                    <div
                        ref={chartWrapRef}
                        className="relative w-full"
                        onMouseMove={(e) => handleChartPointer(e.clientX, e.clientY)}
                        onMouseLeave={() => {
                            setHoverIndex(null);
                            setTooltipBox(null);
                        }}
                    >
                        <div className="relative h-[350px] w-full overflow-hidden rounded-[18px] border border-white/5">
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
                                                {tick <= 0 ? "0" : formatAxisLabel(tick)}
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
                                        const d = buildLinePath(
                                            s.values,
                                            chartWidth,
                                            chartHeight,
                                            padding.top,
                                            yDomain.yMin,
                                            yDomain.yMax,
                                        );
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
                                className="pointer-events-none absolute z-10 min-w-[200px] rounded-xl border border-white/10 bg-[rgba(12,12,14,0.95)] px-3 py-2.5 shadow-xl"
                                style={{
                                    left: tooltipBox.left,
                                    top: tooltipBox.top,
                                }}
                            >
                                <div className="text-[11px] font-semibold uppercase tracking-wide text-white/70">
                                    {tooltipData.title}
                                </div>
                                <div className="mt-1 text-sm font-bold text-white">
                                    Total: {formatAxisLabel(tooltipData.total)}
                                </div>
                                <div className="mt-2 space-y-1.5">
                                    {tooltipData.rows.map((row) => (
                                        <div key={row.label} className="flex items-center justify-between gap-3 text-xs">
                                            <span className="flex items-center gap-2 text-white/80">
                                                <span
                                                    className="h-2.5 w-2.5 shrink-0 rounded-sm"
                                                    style={{ backgroundColor: row.color }}
                                                />
                                                {row.label}
                                            </span>
                                            <span className="font-medium text-white">{formatAxisLabel(row.value)}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>

                    <div className="mt-5 max-w-[700px] mx-auto  gap-5 flex flex-wrap justify-center items-center">
                        {(explicitSeriesData ?? ASSET_SERIES).map((s) => {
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
