"use client";

import { Info } from "lucide-react";
import { Tooltip } from "@heroui/react";
import { Card } from "@/components/ui/card";
import type { NetFlowBarRow } from "./us-treasuries-net-flows-bars";

type Row = {
  label: string;
  value: number;
};

const FALLBACK_ROWS: Row[] = [
    { label: "BUIDL", value: 0 },
    { label: "JOTF", value: 0 },
    { label: "USYC", value: 0 },
    { label: "BENJI", value: 0 },
    { label: "USTB", value: 0 },
    { label: "USDY", value: 0 },
    { label: "TBT", value: 0 },
];

export type NonUsTreasuriesBarsProps = {
    rows?: NetFlowBarRow[];
    title?: string;
    subtitle?: string;
};

export default function NonUsTreasuriesBars({
    rows,
    title = "Net Capital Flows",
    subtitle = "30-day net AUM inflow / outflow per product (USD Billions)",
    
}: NonUsTreasuriesBarsProps) {
    const chartRows: Row[] = Array.isArray(rows) && rows.length > 0 ? rows.map((r) => ({ label: r.label, value: r.valueB })) : FALLBACK_ROWS;

    // Scale bars by the biggest absolute magnitude (so both sides render proportionally).
    // When loading (all zeros), keep axis at 0B and bars at 0 width.
    const maxAbs = Math.max(...chartRows.map((d) => Math.abs(d.value)), 0);

    // 25 / 75 layout
    const NEGATIVE_RATIO = 0.25;
    const POSITIVE_RATIO = 0.75;
    const ZERO = NEGATIVE_RATIO * 100;

    const MAX_WIDTH = 98; // prevent edge overflow

    const toPercent = (val: number) => {
        if (maxAbs === 0) return 0;
        if (val >= 0) {
            return (val / maxAbs) * POSITIVE_RATIO * 100;
        }
        return (Math.abs(val) / maxAbs) * NEGATIVE_RATIO * 100;
    };

    const format = (v: number) => `${v > 0 ? "+" : ""}${v.toFixed(2).replace(/\.?0+$/, "")}B`;

    // Clamp label inside container
    const getLabelLeft = (isPositive: boolean, width: number) => {
        if (isPositive) {
            return `min(calc(${ZERO}% + ${width}% + 6px), calc(100% - 42px))`;
        }
        return `max(calc(${ZERO}% - ${width}% - 6px), 42px)`;
    };

    return (
    <Card className="p-5 rounded-2xl border border-border-subtle overflow-hidden">
      {/* Header */}
      <div className="flex justify-between mb-4">
        <div>
          <h3 className="text-white font-semibold text-lg">{title}</h3>
          {subtitle ? <p className="text-white/50 text-sm">{subtitle}</p> : null}
        </div>

        <Tooltip content="Net flows explanation">
          <button
            type="button"
            aria-label="Net flows explanation"
            className="text-white/60 hover:text-white"
          >
            <Info size={16} />
          </button>
        </Tooltip>
      </div>

      {/* Chart */}
      <div className="flex min-h-[200px] flex-col">
        <div className="space-y-4">
        {chartRows.map((row) => {
          const rawWidth = toPercent(row.value);
          const width = Math.min(rawWidth, MAX_WIDTH); // ✅ safe width
          const isPositive = row.value >= 0;

          return (
            <div key={row.label} className="flex items-center gap-3">
              {/* Label */}
              <div className="text-right text-sm text-white/80">
                {row.label}
              </div>

              {/* Bar Area */}
              <div className="relative flex-1 h-6 px-2">
                {/* ZERO LINE */}
                <div
                  className="absolute top-0 bottom-0 w-px bg-white/10"
                  style={{ left: `${ZERO}%` }}
                />

                {/* Bar */}
                <div
                  className="absolute top-0 h-full rounded-md"
                  style={{
                    width: `${width}%`,
                    left: isPositive
                      ? `${ZERO}%`
                      : `calc(${ZERO}% - ${width}%)`,
                    backgroundColor: isPositive
                      ? "#34D399D9"
                      : "#F87171D9",
                  }}
                />

                {/* Value */}
                <div
                  className="absolute top-[80%] text-xs text-white/80 -translate-y-1/2 whitespace-nowrap"
                  style={{
                    left: getLabelLeft(isPositive, width),
                    transform: isPositive
                      ? "translateY(-50%)"
                      : "translate(-100%, -50%)",
                  }}
                >
                  {format(row.value)}
                </div>
              </div>
            </div>
          );
        })}
        </div>

        {/* Axis */}
        <div className="relative mt-auto h-4 px-2 pt-3 text-xs text-white/40">
          <span className="absolute left-0">-{maxAbs}B</span>

          <span
            className="absolute -translate-x-1/2"
            style={{ left: `${ZERO}%` }}
          >
            0B
          </span>

          <span className="absolute right-0">+{maxAbs}B</span>
        </div>
      </div>
    </Card>
  );
}