import { authGet, authRequest } from "@/lib/api/auth-get";
import type { FeatureFlags } from "@/types/tenant";
import type {
    JobStats,
    PlatformHealth,
    PlatformLog,
    QueryPlatformLogsDto,
    SuperAdminDashboardData,
    TenantDetail,
    TenantOverview,
    CreateTenantPayload,
    UpdateTenantPayload,
    CreateTenantAdminPayload,
    TenantAdmin,
    TenantAnalytics,
} from "@/types/super-admin";

export async function fetchSuperAdminDashboard(): Promise<SuperAdminDashboardData> {
    return authGet<SuperAdminDashboardData>("/super-admin/dashboard");
}

export async function fetchTenants(): Promise<TenantOverview[]> {
    return authGet<TenantOverview[]>("/super-admin/tenants");
}

export async function createTenant(payload: CreateTenantPayload): Promise<void> {
    return authRequest("/super-admin/tenants", {
        method: "POST",
        body: payload,
    });
}

export async function fetchTenantDetail(tenantId: string): Promise<TenantDetail> {
    return authGet<TenantDetail>(`/super-admin/tenants/${encodeURIComponent(tenantId)}`);
}

export async function updateTenant(tenantId: string, payload: UpdateTenantPayload): Promise<void> {
    return authRequest(`/super-admin/tenants/${encodeURIComponent(tenantId)}`, {
        method: "PATCH",
        body: payload,
    });
}

export async function updateTenantFeatures(tenantId: string, features: FeatureFlags): Promise<void> {
    return authRequest(`/super-admin/tenants/${encodeURIComponent(tenantId)}/features`, {
        method: "PATCH",
        body: { features },
    });
}

export async function suspendTenant(tenantId: string): Promise<void> {
    return authRequest(`/super-admin/tenants/${encodeURIComponent(tenantId)}/suspend`, {
        method: "POST",
    });
}

export async function reactivateTenant(tenantId: string): Promise<void> {
    return authRequest(`/super-admin/tenants/${encodeURIComponent(tenantId)}/reactivate`, {
        method: "POST",
    });
}

export async function fetchTenantAdmins(tenantId: string): Promise<TenantAdmin[]> {
    return authGet<TenantAdmin[]>(`/super-admin/tenants/${encodeURIComponent(tenantId)}/admins`);
}


export async function createTenantAdmin(
    tenantId: string,
    payload: CreateTenantAdminPayload,
): Promise<void> {
    return authRequest(`/super-admin/tenants/${encodeURIComponent(tenantId)}/admins`, {
        method: "POST",
        body: payload,
    });
}

export async function createUserForTenant(
    tenantId: string,
    payload: { email: string; fullName: string; role: string; password?: string },
): Promise<void> {
    return authRequest(`/super-admin/tenants/${encodeURIComponent(tenantId)}/users`, {
        method: "POST",
        body: payload,
    });
}

export async function fetchPlatformHealth(): Promise<PlatformHealth> {
    return authGet<PlatformHealth>("/health/ready");
}

export async function fetchPlatformJobs(): Promise<JobStats> {
    return authGet<JobStats>("/super-admin/platform/jobs");
}

export async function fetchPlatformLogs(query: QueryPlatformLogsDto): Promise<{ data: PlatformLog[]; total: number }> {
    const params = new URLSearchParams();
    if (query.page) params.set("page", String(query.page));
    if (query.limit) params.set("limit", String(query.limit));
    if (query.action) params.set("action", query.action);
    if (query.tenantId) params.set("tenantId", query.tenantId);
    if (query.userId) params.set("userId", query.userId);
    if (query.startDate) params.set("startDate", query.startDate);
    if (query.endDate) params.set("endDate", query.endDate);

    const suffix = params.toString();
    return authGet<{ data: PlatformLog[]; total: number }>(`/super-admin/platform/logs${suffix ? `?${suffix}` : ""}`);
}

export async function fetchTenantAnalytics(tenantId: string): Promise<TenantAnalytics> {
    return authGet<TenantAnalytics>(`/super-admin/tenants/${encodeURIComponent(tenantId)}/analytics`);
}
