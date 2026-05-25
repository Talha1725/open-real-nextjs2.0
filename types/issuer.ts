import { StatusTone } from "@/types/status-pill";

export interface KYBStatus {
    title: string;
    description: string;
    statusLabel: string;
    statusTone: StatusTone;
}

export interface Opportunity {
    id: string;
    title: string;
    assetClass: string;
    country: string;
    structure: string;
    status: "Live" | "Submitted" | "Draft" | string;
    updated: string;
}
export interface DashboardOpportunity {
    id: string;
    title: string;
    summary?: string;
    assetClass: string;
    region?: string;
    status: string;
    currency?: string;
    minimumAmount?: string;
    createdAt: string;
    updatedAt: string;
}

export interface IssuerDashboardData {
    organisation: {
        id: string;
        name: string;
        status: string;
    };
    opportunityCounts: {
        [key: string]: number | undefined;
    };
    recentOpportunities: DashboardOpportunity[];
}

export interface PaginatedOpportunityList {
    data: DashboardOpportunity[];
    meta: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    };
}

export type DocumentCategory = "PROSPECTUS" | "FACT_SHEET" | "LEGAL" | "FINANCIAL" | "OTHER";

export interface OpportunityFaqItem {
    question: string;
    answer: string;
}

export interface CreateOpportunityPayload {
    title: string;
    summary: string;
    investmentThesis: string;
    whatYouAreBuying: string;
    risks: string;
    feesAndConflicts: string;
    faq: OpportunityFaqItem[];
    assetClass: string;
    region: string;
    minimumAmount: number;
    maximumAmount: number;
    currency: string;
}

export interface CreateOpportunityResponse {
    id: string;
    [key: string]: unknown;
}

export interface IssuerOpportunityDocumentApi {
    id: string;
    fileName: string;
    fileSize: number;
    mimeType: string;
    category: DocumentCategory | string;
    createdAt: string;
}

export interface IssuerOpportunityStatusTimelineApi {
    label: string;
    date: string;
    time: string;
    tone: "success" | "warning" | "info" | "error";
}

export interface IssuerOpportunityApi {
    id: string;
    title: string;
    summary: string;
    investmentThesis: string;
    whatYouAreBuying: string;
    risks: string;
    feesAndConflicts: string;
    faq: OpportunityFaqItem[];
    assetClass: string;
    region: string;
    minimumAmount: number | string;
    maximumAmount: number | string;
    currency: string;
    heroImageUrl: string | null;
    status: string;
    rejectionReason: string | null;
    adminFeedback: string | null;
    submittedAt: string | null;
    createdAt: string;
    updatedAt: string;
    documents: IssuerOpportunityDocumentApi[];
    statusTimeline?: IssuerOpportunityStatusTimelineApi[] | null;
}

export interface OpportunityDocumentUrlResponse {
    url: string;
    fileName: string;
}

export interface IssuerProfileApi {
    id: string;
    name: string;
    registrationNumber: string;
    countryOfIncorporation: string;
    status: string;
    createdAt: string;
    updatedAt: string;
}

export interface UpdateIssuerProfilePayload {
    name: string;
    registrationNumber: string;
    countryOfIncorporation: string;
}
