import type { ReactNode } from "react";

export type IssuerMarketShareSlice = {
    label: string;
    pct: number;
    color: string;
    /** When set, shown in the legend instead of the default percentage (e.g. "$43.8B"). */
    legendSuffix?: string;
};

export type IssuerMarketShareGroupByOption = { value: string; label: string };

export type IssuerMarketShareDonutProps = {
    rows?: boolean;
    title?: string;
    subtitle?: string;
    /** Overrides default stablecoin slices when no group-by is configured */
    slices?: IssuerMarketShareSlice[];
    groupByLabel?: string;
    groupByOptions?: IssuerMarketShareGroupByOption[];
    groupBy?: string;
    onGroupByChange?: (value: string) => void;
    dataByGroup?: Record<string, IssuerMarketShareSlice[]>;
    showInfoTooltip?: boolean;
    tooltipContent?: ReactNode;
    /** Legend key shape */
    legendSwatch?: "circle" | "square";
};

