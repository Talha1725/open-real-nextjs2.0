export interface InvestorHomeOpportunity {
    id: string;
    title: string;
    summary?: string;
    assetClass: string;
    region: string;
    currency?: string;
    minimumAmount?: string | number | null;
    heroImageUrl?: string | null;
}

export interface InvestorHomePendingRequest {
    id: string;
    referenceNumber: string;
    amount: string | number;
    currency: string;
    status: string;
    expiresAt: string;
    createdAt?: string;
    opportunityTitle: string;
}

export interface InvestorHomePortfolio {
    totalHoldings: number;
    totalValue: string | number;
    totalDistributions: string | number;
}

export interface InvestorHomeResponse {
    greeting?: string;
    tenantName?: string;
    actions?: {
        label: string;
        action: string;
    }[];
    userStatus?: {
        role?: string;
        emailVerified?: boolean;
        kycStatus?: {
            status?: string;
            eligibilityStatus?: string;
        };
    };
    portfolio?: InvestorHomePortfolio;
    featuredOpportunities?: InvestorHomeOpportunity[];
    pendingRequests?: InvestorHomePendingRequest[];
}

export interface InvestorPortfolioHolding {
    id: string;
    units: string | number;
    acquisitionDate: string;
    status: string;
    opportunity: {
        title: string;
        assetClass: string;
        region: string;
        currency: string;
    };
}

export interface InvestorPortfolioResponse {
    kpis: {
        totalHoldings: number;
        totalValue: string | number;
        totalDistributions: string | number;
        pendingRequests: number;
    };
    holdings: InvestorPortfolioHolding[];
    meta: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    };
}

export interface InvestorRequestsResponse {
    data: InvestorHomePendingRequest[];
    meta: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    };
}

export interface InvestorHoldingDetailResponse {
    id: string;
    units: string | number;
    acquisitionDate: string;
    status: string;
    createdAt: string;
    opportunity: {
        title: string;
        summary: string;
        assetClass: string;
        region: string;
        currency: string;
        heroImageUrl?: string | null;
    };
    investmentRequest?: {
        referenceNumber: string;
        amount: string | number;
        currency: string;
        createdAt: string;
    } | null;
}

export interface InvestorHoldingDistribution {
    id: string;
    type: string;
    amount: string | number;
    currency: string;
    distributionDate: string;
    status: string;
}

export interface InvestorHoldingDocument {
    id: string;
    type: string;
    periodStart?: string | null;
    periodEnd?: string | null;
    url: string | null;
    createdAt: string;
}

export type HoldingRow = {
    id: string;
    asset: string;
    assetClass: string;
    region: string;
    invested: string;
    asOf: string;
    status: string;
};
