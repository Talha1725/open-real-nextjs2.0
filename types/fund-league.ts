export const FUND_LEAGUE_TABS = ["Platform", "Managers", "Network", "Jurisdiction Country"] as const;

export type FundLeagueTab = (typeof FUND_LEAGUE_TABS)[number];

export type FundLeagueTrendDir = "up" | "down";

export type FundLeagueRow = {
    id: number;
    label: string;
    count: string;
    value: number;
    trend30D: string;
    trend30DDir: FundLeagueTrendDir;
    share: number;
    shareDir: FundLeagueTrendDir;
};

export type FundLeagueTableProps = {
    title?: string;
    subtitle?: string;
    /** When set, replaces the default Platform / Managers / … tabs (e.g. tokenized stocks). */
    tabs?: readonly string[];
    /** Row data per tab key; keys must match `tabs` when `tabs` is provided. */
    tabData?: Record<string, FundLeagueRow[]>;
};
