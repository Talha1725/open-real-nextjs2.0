"use client";

import { NetCapitalFlowsBars } from "@/components/dashboard/treasury/us-treasuries-net-flows-bars";

export type NetValueFlowItem = {
    id: string;
    label: string;
    start: number;
    value: number;
};

export type NetValueFlowChartProps = {
    title?: string;
    subtitle?: string;
    rows: NetValueFlowItem[];
};

export function NetValueFlowChart({
    title = "Net Valuetial Flows",
    subtitle = "30-day net AUM inflow / outflow per product (USD Billions)",
    rows,
}: NetValueFlowChartProps) {
    return (
        <NetCapitalFlowsBars
            title={title}
            subtitle={subtitle}
            rows={rows.map((row) => ({
                id: row.id,
                label: row.label,
                startB: row.start,
                valueB: row.value,
            }))}
            axisMaxAbsB={2.55}
            axisTicks={[0, 0.85, 1.7, 2.55]}
        />
    );
}
