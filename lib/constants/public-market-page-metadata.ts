export type PublicMarketPageKey =
    | "overview"
    | "news"
    | "asset-screener"
    | "stablecoins"
    | "us-treasuries"
    | "non-us-govt-debt"
    | "credit"
    | "commodities"
    | "institutional-funds"
    | "stocks"
    | "real-estate";

export const PUBLIC_MARKET_PAGE_METADATA: Record<
    PublicMarketPageKey,
    { title: string; description: string }
> = {
    overview: {
        title: "Market Overview | OpenReal",
        description: "Track the OpenReal public market dashboard with live summaries, rankings, and category performance.",
    },
    news: {
        title: "News | OpenReal",
        description: "Browse the latest OpenReal market news, education, and FAQ updates.",
    },
    "asset-screener": {
        title: "Asset Screener | OpenReal",
        description: "Search and compare tokenized assets across issuers, regions, and asset classes.",
    },
    stablecoins: {
        title: "Stablecoins | OpenReal",
        description: "Explore tokenized stablecoins, issuer concentration, and network distribution.",
    },
    "us-treasuries": {
        title: "U.S. Treasuries | OpenReal",
        description: "Review tokenized U.S. Treasury exposure, rankings, and market structure.",
    },
    "non-us-govt-debt": {
        title: "Non-U.S. Government Debt | OpenReal",
        description: "Inspect tokenized non-U.S. sovereign debt, regional concentration, and issuer mix.",
    },
    credit: {
        title: "Credit | OpenReal",
        description: "Explore tokenized private credit, managers, issuers, and live market activity.",
    },
    commodities: {
        title: "Commodities | OpenReal",
        description: "Browse tokenized commodities, market value trends, and issuer distribution.",
    },
    "institutional-funds": {
        title: "Institutional Funds | OpenReal",
        description: "Analyze tokenized institutional funds across strategies, managers, and jurisdictions.",
    },
    stocks: {
        title: "Stocks | OpenReal",
        description: "View tokenized stocks, fund managers, and equity market activity.",
    },
    "real-estate": {
        title: "Real Estate | OpenReal",
        description: "Track tokenized real estate exposure across countries, property types, and issuers.",
    },
};

export function getPublicMarketPageMetadata(key: PublicMarketPageKey) {
    return PUBLIC_MARKET_PAGE_METADATA[key];
}
