export type GenericRecord = Record<string, unknown>;

export type LiveMarket = {
    summary: {
        totalMarketValue: number;
        totalProtocols: number;
        change24h: number;
        change7d: number;
        change30d: number;
        lastUpdated: string;
    };
    assetClassBreakdown: {
        category: string;
        totalValue: number;
        protocolCount: number;
        percentageOfTotal: number;
    }[];
    topProtocols: {
        name: string;
        tvl: number;
        change24h: number;
        change7d: number;
        chains: string[];
        logo: string;
        category: string;
    }[];
    chainBreakdown: {
        chain: string;
        totalValue: number;
        protocolCount: number;
        percentageOfTotal: number;
    }[];
    source: {
        provider: string;
        url: string;
        cached: boolean;
        cachedAt: string | null;
        error?: string;
    };
    historical?: {
        period: string;
        dataPoints: { date: string; totalTvl: number }[];
        protocols: string[];
        source: {
            provider: string;
            cached: boolean;
            cachedAt: string | null;
            error?: string;
        };
    };
    rwaIntel?: {
        treasuries?: RwaIntelSection;
        stablecoins?: RwaIntelSection;
        credit?: RwaIntelSection;
        tokenActivity?: RwaIntelTokenActivity;
        analytics?: RwaIntelSection['analytics'];
    };
};

export interface PlatformKpis {
    totalAssetValue?: number;
    totalOpportunities?: number;
    totalInvestors?: number;
}

export interface AssetClassDistributionItem {
    assetClass: string;
    count: number;
}

export interface MarketDistributionPlatform {
    kpis?: { totalOpportunities?: number };
    assetClassDistribution?: AssetClassDistributionItem[];
}

export interface PlatformData {
    kpis?: PlatformKpis & {
        totalInvestors?: number;
        averageInvestment?: number;
    };
    recentActivity?: {
        newOpportunitiesLast30Days?: number;
        newInvestorsLast30Days?: number;
        latestEvents?: Array<{
            id: string;
            type: string;
            title: string;
            amount: number;
            currency: string;
            assetClass: string;
            region: string;
            timestamp: string;
        }>;
    };
    assetClassDistribution?: AssetClassDistributionItem[];
    regionDistribution?: Array<{ region: string; count: number }>;
    topOpportunities?: PublicAssetScreenerItem[];
}

export interface RwaIntelTokenActivity {
    contractAddress: string;
    network: string;
    asset: string;
    transferCount30d: number;
    uniqueWallets30d: number;
    lastTransferAt: string;
}

export interface RwaIntelSection {
    section: string;
    analytics?: {
        queryId: string;
        executionId: string;
        rows: Record<string, unknown>[];
        lastUpdated: string;
    };
    tokenActivity?: RwaIntelTokenActivity;
}

export interface MarketOverviewData {
    platform?: PlatformData;
    marketData?: Partial<LiveMarket> & {
        assetClassBreakdown?: Array<{
            category?: string;
            percentageOfTotal?: number;
            aggregateValue?: number;
            totalValue?: number;
            protocolCount?: number;
        }>;
    };
    liveMarket?: Partial<LiveMarket>;
    rwaIntel?: {
        treasuries?: RwaIntelSection;
        stablecoins?: RwaIntelSection;
        credit?: RwaIntelSection;
    };
    leagueTable?: Record<string, any[]>;
}

export interface PublicMarketPortalPage {
    key: string;
    label: string;
    path: string;
    kind?: string;
    template?: string;
    description?: string;
    capabilities?: string[];
    routeAlias?: string;
}

export interface PublicMarketPortalRouteGroup {
    label: string;
    pages: PublicMarketPortalPage[];
}

export interface PublicMarketPortalManifest {
    parentSection: string;
    routeGroups: PublicMarketPortalRouteGroup[];
    navigation: Array<{ label: string; path: string }>;
    pageTemplates: Array<{ name: string; blocks: string[] }>;
    publicSafeRules: string[];
    hierarchy?: {
        parent: string;
        corePages: PublicMarketPortalPage[];
        categoryPages: PublicMarketPortalPage[];
    };
    routeAliases?: string[];
    layoutHints?: string[];
}

export interface PublicMarketNewsFeedItem {
    slug: string;
    title: string;
    summary: string;
    category?: string;
    publishedAt: string | null;
    createdAt: string;
    timestamp: string;
    path: string;
}

export interface PublicAssetScreenerItem {
    id: string;
    title: string;
    summary: string;
    assetClass: string;
    region: string;
    regionLabel?: string;
    currency: string;
    minimumAmount: string | number | null;
    maximumAmount: string | number | null;
    status: string;
    approvedAt: string | null;
    createdAt: string;
    yieldApyPct?: number;
    holders?: number;
    change7dPct?: number;
    change7dApyPct?: number;
    change24hPct?: number;
    monthlyTransferVolume?: number;
    monthlyActiveAddresses?: number;
    displayType?: string;
    publicMarketSection?: string;
    managerLabel?: string;
    strategyLabel?: string;
    liquidityLabel?: string;
    structureLabel?: string;
    domicileCode?: string;
    domicileLabel?: string;
    domicileFlag?: string;
    distributionRatePct?: number;
    netFlows30d?: number;
    fundCount?: number;
    publicTicker?: string;
    issuerLabel?: string;
    backingLabel?: string;
    peggedAssetLabel?: string;
    stablecoinNetworks?: string[];
    drawerStatus?: string;
    drawerAbout?: string;
    drawerIssuerManager?: string;
    drawerJurisdiction?: string;
    drawerMinInvestment?: string;
    drawerMaturity?: string;
    drawerCreditRating?: string;
    drawerLastUpdated?: string;
    drawerTags?: string[];
    drawerPriceTrend?: number[];
}

export interface PublicAssetScreenerResponse {
    data: PublicAssetScreenerItem[];
    meta: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    };
    filters: {
        assetClasses: Array<{ key: string; label: string; count: number }>;
        regions: Array<{ key: string; label: string; count: number }>;
    };
    liveMarket?: LiveMarket;
}
