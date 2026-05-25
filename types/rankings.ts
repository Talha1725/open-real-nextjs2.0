export const RANKINGS_TABS = ["Networks", "Managers", "Platforms", "Asset Classes"] as const;

export type RankingsTab = (typeof RANKINGS_TABS)[number];

export type LeagueTrendDir = "up" | "down";

export type LeagueRow = {
    id: number;
    network: string;
    count: string;
    value: number;
    trend30D: string;
    trend30DDir: LeagueTrendDir;
    share: number;
    shareDir: LeagueTrendDir;
};

export type LeagueRowComputed = LeagueRow & {
    processedValue: number;
    processedShare: number;
};

export type LeagueRowView = Omit<LeagueRowComputed, "value"> & {
    rank: string;
    value: string;
    share: number;
};

