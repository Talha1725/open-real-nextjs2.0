import type { FeatureFlags } from "@/types/tenant";

export interface SuperAdminDashboardKpis {
    tenants: {
        total: number;
        active: number;
        suspended: number;
    };
    users: {
        total: number;
    };
    opportunities: {
        total: number;
    };
    investmentRequests: {
        total: number;
    };
}

export interface PlatformAlert {
    id: string;
    title: string;
    severity: "INFO" | "WARNING" | "CRITICAL";
    createdAt: string;
}

export interface SuperAdminDashboardData extends SuperAdminDashboardKpis {
    recentAlerts?: PlatformAlert[];
}

export interface TenantOverview {
    id: string;
    name: string;
    domain: string;
    status: "ACTIVE" | "SUSPENDED" | "DEACTIVATED";
    featureTier: "STARTER" | "PROFESSIONAL" | "ENTERPRISE";
    userCount: number;
    createdAt: string;
}

export interface TenantDetail extends TenantOverview {
    features: FeatureFlags;
}

export interface PlatformHealthServiceStatus {
    healthy: boolean;
    responseMs: number;
    error?: string;
    lastChecked?: string;
}

export interface PlatformHealth {
    status: string;
    timestamp: string;
    checks: {
        database: PlatformHealthServiceStatus;
        redis: PlatformHealthServiceStatus;
        s3: PlatformHealthServiceStatus;
        email?: PlatformHealthServiceStatus;
    };
    activeJobs?: number;
    failedJobs?: number;
    uptimeSeconds?: number;
}

export interface CreateTenantPayload {
    name: string;
    slug: string;
    domain: string;
    adminEmail: string;
    adminName: string;
    adminPassword: string;
    featureTier: "STARTER" | "PROFESSIONAL" | "ENTERPRISE";
}

export interface UpdateTenantPayload {
    name?: string;
    domain?: string;
    featureTier?: "STARTER" | "PROFESSIONAL" | "ENTERPRISE";
}

export interface CreateTenantAdminPayload {
    email: string;
    fullName: string;
    password?: string;
}

export interface TenantAdmin {
    id: string;
    email: string;
    fullName: string;
    status: "ACTIVE" | "PENDING" | "DEACTIVATED";
    createdAt: string;
}

export interface PlatformLog {
    id: string;
    action: string;
    tenantId: string | null;
    tenantName: string | null;
    tenantSlug: string | null;
    actorId: string;
    actorEmail: string;
    actorName: string;
    targetType: string | null;
    targetId: string | null;
    details: any;
    ipAddress: string | null;
    createdAt: string;
}

export interface QueryPlatformLogsDto {
    page?: number;
    limit?: number;
    action?: string;
    tenantId?: string;
    userId?: string;
    startDate?: string;
    endDate?: string;
}

export interface RepeatableJob {
    name: string;
    every: string;
    next: string;
}

export interface JobStats {
    queue: string;
    stats: {
        waiting: number;
        active: number;
        completed: number;
        failed: number;
        delayed: number;
    };
    repeatableJobs: RepeatableJob[];
}

export interface TenantAnalytics {
    tenantId: string;
    tenantName: string;
    users: Record<string, number>;
    opportunities: Record<string, number>;
    investmentRequests: Record<string, number>;
    holdings: number;
}
