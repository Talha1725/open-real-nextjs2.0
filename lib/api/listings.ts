import { authGet } from "@/lib/api/auth-get";
import type {
    ListingDetailResponse,
    ListingDocumentItem,
    ListingItem,
    ListingsQueryParams,
    ListingsResponse,
} from "@/types/listings";

export async function fetchInvestorListings(
    params: ListingsQueryParams = {},
): Promise<ListingsResponse> {
    const search = new URLSearchParams();
    if (params.search) search.set("search", params.search);
    if (params.assetClass) search.set("assetClass", params.assetClass);
    if (params.region) search.set("region", params.region);
    if (params.status) search.set("status", params.status);
    if (params.page) search.set("page", String(params.page));
    if (params.limit) search.set("limit", String(params.limit));

    const query = search.toString();
    return authGet<ListingsResponse>(
        `/investor/listings${query ? `?${query}` : ""}`,
    );
}

export async function fetchInvestorListingDetail(
    opportunityId: string,
): Promise<ListingDetailResponse> {
    return authGet<ListingDetailResponse>(`/investor/opportunities/${opportunityId}`);
}

export async function fetchInvestorListingDocuments(
    opportunityId: string,
): Promise<ListingDocumentItem[]> {
    return authGet<ListingDocumentItem[]>(
        `/investor/opportunities/${opportunityId}/documents`,
    );
}

export async function fetchInvestorSimilarListings(
    opportunityId: string,
): Promise<ListingItem[]> {
    return authGet<ListingItem[]>(`/investor/opportunities/${opportunityId}/similar`);
}
