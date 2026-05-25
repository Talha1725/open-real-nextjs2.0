export type AllAssetRow = {
  id: string | number;
  rank: number;
  symbol: string;
  name: string;
  category: string;
  categoryRaw?: string;
  value: string;
  d7: string;
  d7up: boolean;
  d30: string;
  d30up: boolean;
  apy: string;
  type: string;
  network: string;
  networkRaw?: string;
};

export type AllAssetsProps = {
  title?: string;
  items?: AllAssetRow[];
  rows?: AllAssetRow[];
  distributedCount?: number;
  representedCount?: number;
  allCount?: number;
  summary?: {
    distributed: number;
    represented: number;
    all: number;
  };
  showStablecoinsToggle?: boolean;
  includeStablecoins?: boolean;
  onStablecoinsChange?: (checked: boolean) => void;
  onRegionClick?: (region: string) => void;
  onCategoryClick?: (category: string) => void;
};
