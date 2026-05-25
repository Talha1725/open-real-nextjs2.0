export interface ListingsQueryParams {
    search?: string;
    assetClass?: string;
    region?: string;
    status?: "LIVE" | "CLOSED";
    page?: number;
    limit?: number;
}

export interface ListingItem {
    id: string;
    title: string;
    summary: string;
    assetClass: string;
    region: string;
    currency: string;
    minimumAmount: string | number | null;
    status: string;
    heroImageUrl: string | null;
    createdAt: string;
}

export interface ListingsResponse {
    data: ListingItem[];
    meta: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    };
}

export interface ListingDetailResponse {
    id: string;
    title: string;
    summary: string;
    investmentThesis: string;
    whatYouAreBuying?: string | null;
    risks?: string | string[] | null;
    feesAndConflicts?: string | null;
    faq?: Array<{ question: string; answer: string }> | null;
    assetClass: string;
    region: string;
    currency: string;
    minimumAmount: string | number;
    maximumAmount: string | number;
    status: string;
    issuerName?: string;
    heroImageUrl: string | null;
    createdAt: string;
    targetReturn?: string | null;
    targetReturns?: string | null;
    investmentPeriod?: string | null;
    holdPeriod?: string | null;
    distribution?: string | null;
    distributionFrequency?: string | null;
    structure?: string | null;
}

export interface ListingDocumentItem {
    id: string;
    fileName: string;
    fileSize: number;
    mimeType: string;
    category: string;
    url: string;
}
