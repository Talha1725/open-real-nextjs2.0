import { LucideIcon } from "lucide-react";
import { ReactNode } from "react";
import { ComponentType } from "react";

export interface StatCardProps {
    title: string;
    value: string;
    icon?: LucideIcon | string;
    /** When set, picks dummy trend line by position (wraps). Overrides title-based lookup. */
    trendIndex?: number;
    subtitle?: string;
    /** When `subtitle` matches the +N% / -N% prefix pattern, overrides auto green/red for the delta. */
    subtitleTrend?: "positive" | "negative";
    tooltip?: string;
    showInfoIcon?: boolean;
    hideTrend?: boolean;
    cardClassName?: string;
    valueClassName?: string;
    titleClassName?: string;
    contentClassName?: string;
    hideIcon?: boolean;
    action?: ReactNode;
}

export type StatItem = StatCardProps;

export interface RankingItem {
    rank: string;
    category: string;
    region?: string;
    value: string;
    change: string;
    assets: string;
}

export interface NewsItem {
    id: string;
    title: string;
    description: string;
    icon: LucideIcon;
    date?: string;
}

export interface DistributionItem {
    label: string;
    value: number;
    color: string;
    valueDisplay?: string;
}

export interface ChartDataPoint {
    label: string;
    value: number;
}

export interface PageHeaderProps {
    title: string;
    description: string;
    action?: ReactNode;
}

export interface InfoBannerProps {
    title?: string | ReactNode;
    message?: string | ReactNode;
    className?: string;
    icon?: ReactNode;
}

import { UserRole } from "./auth";

export interface NavItem {
    icon: string | LucideIcon | ComponentType<Record<string, unknown>>;
    href: string;
    label: string;
    requiredRole?: UserRole | UserRole[];
    requiredFeature?: string;
}

export interface AssetDistributionChartProps {
    data?: DistributionItem[];
    title?: string;
    subtitle?: string;
    totalValue?: string;
}

export interface LegalInfoCardProps {
    icon?: string;
    title: string;
    subtitle?: string;
    children: ReactNode;
    className?: string;
    contentClassName?: string;
}

export type MarketValueSeriesDefinition = {
    key: string;
    label: string;
    share: number;
    phase: number;
    color: string;
    defaultSelected: boolean;
};

export type MarketValueSeriesData = {
    key: string;
    label: string;
    color: string;
    values: number[];
    defaultSelected?: boolean;
};

export type MarketValueSelectControl = {
    label?: string;
    options: { value: string; label: string }[];
    value: string;
    onChange: (value: string) => void;
    containerClassName?: string;
    className?: string;
};

export type MarketValueSearchControl = {
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    className?: string;
};

export type MarketValueToolbarControls = {
    search?: MarketValueSearchControl;
    filtersLabel?: string;
    filters?: MarketValueSelectControl[];
    sortSelect?: MarketValueSelectControl;
};

export type MarketValueToggleControl = {
    label: string;
    checked: boolean;
    onCheckedChange: (checked: boolean) => void;
};

export interface MarketValueChartProps {
    totalValue?: string;
    points?: Array<{ date: string; totalValue: number }>;
    period?: "month" | "quarter" | "year";
    onPeriodChange?: (period: "month" | "quarter" | "year") => void;
    /** Defaults: "Asset Value by Asset Class" */
    chartTitle?: string;
    /** Defaults: historical subtitle copy */
    chartSubtitle?: string;
    /** Defaults: "Asset Type:" — use "Group By:" for stablecoins */
    groupByLabel?: string;
    /**
     * `withStablecoins`: legacy toggle scales series when enabled.
     * `percentOfTotal`: toggle label "Show % of Total" and normalizes visible series per month.
     */
    toggleVariant?: "withStablecoins" | "percentOfTotal";
    downloadFileName?: string;
    /** When set, replaces the default multi-line asset-class series (e.g. non-U.S. debt issuers). */
    seriesDefinitions?: MarketValueSeriesDefinition[];
    /** Explicit backend-driven chart values per series (12 points expected). */
    seriesData?: MarketValueSeriesData[];
    /** Hide the "With Stablecoins" / "Show % of Total" control. */
    hideAuxiliaryToggle?: boolean;
    /** Extra control shown after Metric (e.g. Group By: Asset). */
    auxiliarySelect?: {
        label: string;
        options: { value: string; label: string }[];
        value: string;
        onChange: (value: string) => void;
    };
    /** Replaces the default left-most period/group select when present. */
    primarySelect?: MarketValueSelectControl;
    hideDefaultPrimarySelect?: boolean;
    metricLabel?: string;
    metricOptions?: { value: string; label: string }[];
    metricValue?: string;
    onMetricChange?: (value: string) => void;
    toolbarControls?: MarketValueToolbarControls;
    toggleControl?: MarketValueToggleControl;
}

export interface RankingsTableProps {
    data?: RankingItem[] | Record<string, RankingItem[]>;
    leaguesData?: Record<string, any[]>;
}

export interface NewsUpdatesProps {
    items?: NewsItem[];
}

export interface OpportunityCardProps {
    id?: string;
    title: string;
    category: string;
    region: string;
    image?: string;
    isLocked?: boolean;
    price?: string;
    description?: string;
    variant?: 'compact' | 'listing' | 'registry';
}

export type EligibilityStatus = 'not_eligible' | 'eligible' | 'pending';

export interface ListingDetailSidebarProps {
    eligibilityStatus?: EligibilityStatus;
    similarOpportunities: OpportunityCardProps[];
    onRequestInformation?: () => void;
    onSubmitInvestmentRequest?: () => void;
}

export interface TagBadgeProps {
    label: string;
    className?: string;
}

export interface TagListProps {
    tags: string[];
    className?: string;
}

export interface SectionCardProps {
    title?: string;
    children: ReactNode;
    className?: string;
}

export interface ListingFAQItem {
    question: string;
    answer: string;
}

export interface ListingDetail {
    id: string;
    title: string;
    category: string;
    region: string;
    image: string;
    thumbnails: string[];
    isLocked: boolean;
    price?: string;
    summary: string;
    investmentThesis: string;
    risks: string[];
    documentsLocked: boolean;
    faq: ListingFAQItem[];
}
