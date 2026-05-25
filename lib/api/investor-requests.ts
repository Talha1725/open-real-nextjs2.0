import { authGet, authRequest } from "@/lib/api/auth-get";
import type {
    BackendRequestConfigResponse,
    CreateInvestmentRequestPayload,
    CreateInvestmentRequestResponse,
    InvestmentRequestDetail,
    RequestConfigResponse,
} from "@/types/investor-requests";

export async function fetchRequestConfig(
    opportunityId: string,
): Promise<RequestConfigResponse> {
    const response = await authGet<BackendRequestConfigResponse>(
        `/investor/opportunities/${opportunityId}/request-config`,
    );
    return {
        opportunityId: response.opportunityId,
        title: response.title,
        minAmount: Number(response.minimumAmount ?? 0),
        maxAmount: Number(response.maximumAmount ?? 0),
        currency: response.currency,
        acknowledgements: response.acknowledgements ?? [],
        paymentConfig: response.paymentConfig ?? null,
    };
}

export async function createInvestmentRequest(
    payload: CreateInvestmentRequestPayload,
): Promise<CreateInvestmentRequestResponse> {
    return authRequest<CreateInvestmentRequestResponse>("/investor/investment-requests", {
        method: "POST",
        body: payload,
    });
}

export async function fetchInvestmentRequest(
    requestId: string,
): Promise<InvestmentRequestDetail> {
    return authGet<InvestmentRequestDetail>(`/investor/investment-requests/${requestId}`);
}
