import { authGet } from "@/lib/api/auth-get";
import type {
    InvestorHoldingDetailResponse,
    InvestorHoldingDistribution,
    InvestorHoldingDocument,
    InvestorHomeResponse,
    InvestorPortfolioResponse,
    InvestorRequestsResponse,
} from "@/types/investor-home";

export async function fetchInvestorHome(): Promise<InvestorHomeResponse> {
    return authGet<InvestorHomeResponse>("/investor/home");
}

export async function fetchInvestorPortfolio(
    params?: { status?: string; page?: number; limit?: number },
): Promise<InvestorPortfolioResponse> {
    const search = new URLSearchParams();
    if (params?.status) search.set("status", params.status);
    if (params?.page) search.set("page", String(params.page));
    if (params?.limit) search.set("limit", String(params.limit));

    const query = search.toString();
    return authGet<InvestorPortfolioResponse>(
        `/investor/portfolio${query ? `?${query}` : ""}`,
    );
}

export async function fetchInvestorRequests(
    params?: { status?: string; page?: number; limit?: number },
): Promise<InvestorRequestsResponse> {
    const search = new URLSearchParams();
    if (params?.status) search.set("status", params.status);
    if (params?.page) search.set("page", String(params.page));
    if (params?.limit) search.set("limit", String(params.limit));

    const query = search.toString();
    return authGet<InvestorRequestsResponse>(
        `/investor/investment-requests${query ? `?${query}` : ""}`,
    );
}

export async function fetchInvestorHoldingDetail(
    holdingId: string,
): Promise<InvestorHoldingDetailResponse> {
    return authGet<InvestorHoldingDetailResponse>(`/investor/holdings/${holdingId}`);
}

export async function fetchInvestorHoldingDistributions(
    holdingId: string,
): Promise<InvestorHoldingDistribution[]> {
    return authGet<InvestorHoldingDistribution[]>(
        `/investor/holdings/${holdingId}/distributions`,
    );
}

export async function fetchInvestorHoldingDocuments(
    holdingId: string,
): Promise<InvestorHoldingDocument[]> {
    return authGet<InvestorHoldingDocument[]>(
        `/investor/holdings/${holdingId}/documents`,
    );
}
