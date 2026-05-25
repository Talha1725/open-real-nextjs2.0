import { authGet, authRequest } from "@/lib/api/auth-get";
import { supportSettingsSchema } from "@/lib/validations/admin-settings";
import { formatEnumLabel, toNumber } from "@/lib/utils/format";
import type {
    AdminAuditLogQuery,
    AdminOpportunityQuery,
    AdminInvestmentRequestsQuery,
    AdminKybQueueQuery,
    AdminKycQueueQuery,
    AdminDashboardActivityItem,
    AdminDashboardData,
    BackendAdminOpportunityDetail,
    BackendAdminOpportunityListResponse,
    BackendAdminInvestmentRequestDetail,
    BackendAdminInvestmentRequestsResponse,
    BackendAuditLogResponse,
    BackendKybDetailResponse,
    BackendKybQueueResponse,
    BackendKycDetailResponse,
    BackendKycQueueResponse,
    BackendDashboardResponse,
    TenantConfig,
    UpdateBrandingPayload,
    UpdateLegalPayload,
    UpdateSupportPayload,
    UpdateIntegrationsPayload,
    UpdateWorkflowsPayload,
    AdminUserQuery,
    BackendUserListResponse,
    BackendUserDetailResponse,
    UpdateUserPayload,
} from "@/types/admin";

function mapRecentActivity(
    items: BackendDashboardResponse["recentActivity"],
): AdminDashboardActivityItem[] {
    if (!Array.isArray(items)) return [];

    return items
        .map((item, index) => {
            const rawTitle = item.title || item.action || item.target || "";
            if (!rawTitle) return null;

            // Format enum-like titles (e.g., USER_LOGIN -> User Login)
            const title = rawTitle.includes("_") || rawTitle === rawTitle.toUpperCase()
                ? formatEnumLabel(rawTitle)
                : rawTitle;

            return {
                id: item.id || `activity-${index + 1}`,
                title,
                createdAt: item.createdAt ?? null,
            };
        })
        .filter((item): item is NonNullable<typeof item> => Boolean(item));
}

export async function fetchAdminDashboard(): Promise<AdminDashboardData> {
    const response = await authGet<BackendDashboardResponse>("/admin/dashboard");

    return {
        kpis: {
            pendingKyc: toNumber(response.kpis?.pendingKyc),
            pendingKyb: toNumber(response.kpis?.pendingKyb),
            awaitingReview: toNumber(
                response.kpis?.awaitingReview ?? response.kpis?.pendingOpportunities,
            ),
            activeRequests: toNumber(response.kpis?.activeRequests),
        },
        recentActivity: mapRecentActivity(response.recentActivity),
    };
}

export async function fetchAdminKycQueue(
    query: AdminKycQueueQuery = {},
): Promise<BackendKycQueueResponse> {
    const params = new URLSearchParams();

    if (query.status) params.set("status", query.status);
    if (query.search) {
        // Some backend deployments use `q` rather than `search`.
        params.set("search", query.search);
        params.set("q", query.search);
    }
    if (query.page) params.set("page", String(query.page));
    if (query.limit) params.set("limit", String(query.limit));

    const suffix = params.toString();
    return authGet<BackendKycQueueResponse>(`/admin/kyc${suffix ? `?${suffix}` : ""}`);
}

export async function fetchAdminKycDetail(verificationId: string) {
    return authGet<BackendKycDetailResponse>(`/admin/kyc/${encodeURIComponent(verificationId)}`);
}

export async function approveAdminKyc(verificationId: string) {
    return authRequest(`/admin/kyc/${encodeURIComponent(verificationId)}/approve`, {
        method: "POST",
    });
}

export async function rejectAdminKyc(verificationId: string, reason: string) {
    return authRequest(`/admin/kyc/${encodeURIComponent(verificationId)}/reject`, {
        method: "POST",
        body: { reason },
    });
}

export async function fetchAdminKybQueue(
    query: AdminKybQueueQuery = {},
): Promise<BackendKybQueueResponse> {
    const params = new URLSearchParams();

    if (query.status) params.set("status", query.status);
    if (query.search) {
        params.set("search", query.search);
        params.set("q", query.search);
    }
    if (query.page) params.set("page", String(query.page));
    if (query.limit) params.set("limit", String(query.limit));

    const suffix = params.toString();
    return authGet<BackendKybQueueResponse>(`/admin/kyb${suffix ? `?${suffix}` : ""}`);
}

export async function fetchAdminKybDetail(kybId: string) {
    return authGet<BackendKybDetailResponse>(`/admin/kyb/${encodeURIComponent(kybId)}`);
}

export async function approveAdminKyb(kybId: string) {
    return authRequest(`/admin/kyb/${encodeURIComponent(kybId)}/approve`, {
        method: "POST",
    });
}

export async function rejectAdminKyb(kybId: string, reason: string) {
    return authRequest(`/admin/kyb/${encodeURIComponent(kybId)}/reject`, {
        method: "POST",
        body: { reason },
    });
}

export async function fetchAdminAuditLogs(
    query: AdminAuditLogQuery = {},
): Promise<BackendAuditLogResponse> {
    const params = new URLSearchParams();

    if (query.page) params.set("page", String(query.page));
    if (query.limit) params.set("limit", String(query.limit));
    if (query.search) {
        params.set("search", query.search);
        params.set("q", query.search);
    }
    if (query.startDate) params.set("startDate", query.startDate);
    if (query.endDate) params.set("endDate", query.endDate);
    if (query.category) params.set("category", query.category);
    if (query.outcome) params.set("outcome", query.outcome);

    const suffix = params.toString();
    return authGet<BackendAuditLogResponse>(`/admin/audit-logs${suffix ? `?${suffix}` : ""}`);
}

export async function fetchAdminInvestmentRequests(
    query: AdminInvestmentRequestsQuery = {},
): Promise<BackendAdminInvestmentRequestsResponse> {
    const params = new URLSearchParams();

    if (query.status) params.set("status", query.status);
    if (query.opportunityId) params.set("opportunityId", query.opportunityId);
    if (query.page) params.set("page", String(query.page));
    if (query.limit) params.set("limit", String(query.limit));

    const suffix = params.toString();
    return authGet<BackendAdminInvestmentRequestsResponse>(`/admin/investment-requests${suffix ? `?${suffix}` : ""}`);
}

export async function fetchAdminInvestmentRequestDetail(requestId: string) {
    return authGet<BackendAdminInvestmentRequestDetail>(`/admin/investment-requests/${encodeURIComponent(requestId)}`);
}

export async function confirmAdminInvestmentRequest(requestId: string) {
    return authRequest(`/admin/investment-requests/${encodeURIComponent(requestId)}/confirm`, {
        method: "POST",
    });
}

export async function failAdminInvestmentRequest(requestId: string, reason: string) {
    return authRequest(`/admin/investment-requests/${encodeURIComponent(requestId)}/fail`, {
        method: "POST",
        body: { reason },
    });
}

export async function fetchAdminOpportunities(
    query: AdminOpportunityQuery = {},
): Promise<BackendAdminOpportunityListResponse> {
    const params = new URLSearchParams();

    if (query.status) params.set("status", query.status);
    if (query.search) {
        params.set("search", query.search);
        params.set("q", query.search);
    }
    if (query.page) params.set("page", String(query.page));
    if (query.limit) params.set("limit", String(query.limit));

    const suffix = params.toString();
    return authGet<BackendAdminOpportunityListResponse>(`/admin/opportunities${suffix ? `?${suffix}` : ""}`);
}

export async function fetchAdminOpportunityDetail(opportunityId: string) {
    return authGet<BackendAdminOpportunityDetail>(`/admin/opportunities/${encodeURIComponent(opportunityId)}`);
}

export async function approveAdminOpportunity(opportunityId: string) {
    return authRequest(`/admin/opportunities/${encodeURIComponent(opportunityId)}/approve`, {
        method: "POST",
    });
}

export async function rejectAdminOpportunity(opportunityId: string, feedback: string) {
    return authRequest(`/admin/opportunities/${encodeURIComponent(opportunityId)}/reject`, {
        method: "POST",
        body: { feedback },
    });
}

export async function requestChangesAdminOpportunity(opportunityId: string, feedback: string) {
    return authRequest(`/admin/opportunities/${encodeURIComponent(opportunityId)}/request-changes`, {
        method: "POST",
        body: { feedback },
    });
}

// --- Tenant Settings ---

export async function fetchAdminSettings(): Promise<TenantConfig> {
    return authGet<TenantConfig>("/admin/settings");
}

export async function updateAdminBranding(payload: UpdateBrandingPayload): Promise<void> {
    return authRequest("/admin/settings/branding", {
        method: "PATCH",
        body: payload,
    });
}

export async function updateAdminLegal(payload: UpdateLegalPayload): Promise<void> {
    return authRequest("/admin/settings/legal", {
        method: "PATCH",
        body: payload,
    });
}

export async function updateAdminSupport(payload: UpdateSupportPayload): Promise<void> {
    supportSettingsSchema.parse({
        email: payload.email ?? "",
        phone: payload.phone ?? "",
        chatEnabled: payload.chatEnabled,
    });

    return authRequest("/admin/settings/support", {
        method: "PATCH",
        body: payload,
    });
}

export async function updateAdminIntegrations(payload: UpdateIntegrationsPayload): Promise<void> {
    return authRequest("/admin/settings/integrations", {
        method: "PATCH",
        body: payload,
    });
}

export async function updateAdminWorkflows(payload: UpdateWorkflowsPayload): Promise<void> {
    return authRequest("/admin/settings/workflows", {
        method: "PATCH",
        body: payload,
    });
}

export async function uploadAdminLogo(file: File, type: "primary" | "monochrome" | "favicon"): Promise<void> {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("type", type);

    // Note: authRequest currently expects JSON body if not specified otherwise.
    // However, our authRequest uses 'fetch' internally.
    // If we pass FormData, we must ensure Content-Type is NOT set to application/json.

    return authRequest("/admin/settings/branding/logo", {
        method: "POST",
        body: formData,
        // The fetch API will automatically set the correct Boundary header for FormData
    });
}

export async function fetchAdminUsers(
    query: AdminUserQuery = {},
): Promise<BackendUserListResponse> {
    const params = new URLSearchParams();

    if (query.role) params.set("role", query.role);
    if (query.status) params.set("status", query.status);
    if (query.search) {
        params.set("search", query.search);
        params.set("q", query.search);
    }
    if (query.page) params.set("page", String(query.page));
    if (query.limit) params.set("limit", String(query.limit));

    const suffix = params.toString();
    return authGet<BackendUserListResponse>(`/admin/users${suffix ? `?${suffix}` : ""}`);
}

export async function fetchAdminUserDetail(userId: string): Promise<BackendUserDetailResponse> {
    return authGet<BackendUserDetailResponse>(`/admin/users/${encodeURIComponent(userId)}`);
}

export async function updateAdminUser(
    userId: string,
    payload: UpdateUserPayload,
): Promise<BackendUserDetailResponse> {
    return authRequest<BackendUserDetailResponse>(`/admin/users/${encodeURIComponent(userId)}`, {
        method: "PATCH",
        body: payload,
    });
}
