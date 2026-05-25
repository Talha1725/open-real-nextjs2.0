export type TokenRealEstateSortKey =
    | "name"
    | "manager"
    | "propertyType"
    | "assetValue"
    | "yield7d"
    | "chg7d"
    | "apy";

export type TokenRealEstateSortDir = "asc" | "desc";

export type TokenRealEstateNetworkIcon = {
    id: string;
    icon: string;
    alt: string;
};

export type TokenRealEstateRow = {
    id: string;
    sortIndex?: number;
    name: string;
    subLabel: string;
    manager: string;
    propertyType: string;
    assetValueB: number;
    yield7d: number;
    change7d: number;
    apy: number;
    networks: TokenRealEstateNetworkIcon[];
    childRows?: TokenRealEstateRow[];
};

