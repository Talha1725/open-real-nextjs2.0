import type { AllAssetRow } from "@/types/all-assets";

export type StablecoinUniverseNetwork = { id: string; icon: string; alt: string };

export type UniverseRow = {
    id: string;
    name: string;
    ticker: string;
    issuer: string;
    backing: string;
    peggedAsset: string;
    marketValue: number;
    change7d: number;
    holders: number;
    apy: number | null;
    networks: StablecoinUniverseNetwork[];
};

export type StablecoinUniverseTableProps = {
    mode?: "stablecoins" | "assets";
    rows?: UniverseRow[];
    title?: string;
    showFilters?: boolean;
    showDownload?: boolean;

    // Assets-mode props
    assetRows?: AllAssetRow[];
    distributedCount?: number;
    representedCount?: number;
    allCount?: number;
    showStablecoinsToggle?: boolean;
    includeStablecoins?: boolean;
    onIncludeStablecoinsChange?: (next: boolean) => void;
};

