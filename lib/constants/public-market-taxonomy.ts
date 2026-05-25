export const PUBLIC_MARKET_ASSET_CLASSES = [
    { slug: "stablecoins", label: "Stablecoins", dbAssetClass: undefined },
    { slug: "us-treasuries", label: "U.S. Treasuries", dbAssetClass: undefined },
    {
        slug: "non-us-govt-debt",
        label: "Non-U.S. Government Debt",
        dbAssetClass: "INFRASTRUCTURE",
    },
    { slug: "credit", label: "Credit", dbAssetClass: "PRIVATE_CREDIT" },
    { slug: "commodities", label: "Commodities", dbAssetClass: "COMMODITIES" },
    {
        slug: "institutional-funds",
        label: "Institutional Funds",
        dbAssetClass: "INSTITUTIONAL_FUNDS",
    },
    { slug: "stocks", label: "Stocks", dbAssetClass: "STOCKS" },
    { slug: "real-estate", label: "Real Estate", dbAssetClass: "REAL_ESTATE" },
] as const;

export function mapCategorySlugToDbAssetClass(slug: string): string | undefined {
    return PUBLIC_MARKET_ASSET_CLASSES.find((item) => item.slug === slug)?.dbAssetClass;
}
