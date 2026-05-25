import type { StatusTone } from "@/types/status-pill";

export type AdminDashboardKpis = {
    pendingKyc: number;
    pendingKyb: number;
    awaitingReview: number;
    activeRequests: number;
};

export type AdminDashboardActivityItem = {
    id: string;
    title: string;
    createdAt?: string | null;
};

export type AdminDashboardData = {
    kpis: AdminDashboardKpis;
    recentActivity: AdminDashboardActivityItem[];
};

export type BackendDashboardResponse = {
    kpis?: {
        pendingKyc?: number | string;
        pendingKyb?: number | string;
        awaitingReview?: number | string;
        pendingOpportunities?: number | string;
        activeRequests?: number | string;
    };
    recentActivity?: Array<{
        id?: string;
        title?: string;
        action?: string;
        target?: string;
        createdAt?: string | null;
    }>;
};

export type AdminSectionPageProps = {
    title: string;
    description: string;
};

export type ExportColumn<T> = {
    header: string;
    accessor: (row: T) => string;
};

export interface KycQueueRow {
    id: string;
    name: string;
    country: string;
    submitted: string;
    reviewer: string;
    status: BackendKycStatus;
}

export type BackendKycStatus =
    | "NOT_STARTED"
    | "IN_PROGRESS"
    | "PENDING_REVIEW"
    | "APPROVED"
    | "REJECTED";

export type BackendKycQueueItem = {
    id: string;
    status: BackendKycStatus;
    eligibilityStatus: "PENDING" | "ELIGIBLE" | "NOT_ELIGIBLE";
    provider: string;
    createdAt: string;
    updatedAt: string;
    user: {
        id: string;
        email: string;
        fullName: string;
    };
};

export type BackendKycQueueResponse = {
    data: BackendKycQueueItem[];
    meta: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    };
};

export type AdminKycQueueQuery = {
    status?: BackendKycStatus;
    search?: string;
    page?: number;
    limit?: number;
};

export type BackendKycDetailResponse = {
    id: string;
    status: BackendKycStatus;
    eligibilityStatus: "PENDING" | "ELIGIBLE" | "NOT_ELIGIBLE";
    provider: string;
    providerRef?: string | null;
    jurisdiction?: string | null;
    providerData?: unknown;
    rejectionReason?: string | null;
    reviewedBy?: string | null;
    reviewedAt?: string | null;
    createdAt: string;
    updatedAt: string;
    user: {
        id: string;
        email: string;
        fullName: string;
        phone?: string | null;
        createdAt?: string;
    };
};

export interface KybQueueRow {
    id: string;
    entityName: string;
    country: string;
    submitted: string;
    type: string;
    status: BackendKybStatus;
}

export type BackendKybStatus = "SUBMITTED" | "UNDER_REVIEW" | "APPROVED" | "REJECTED";

export type BackendKybQueueItem = {
    id: string;
    status: BackendKybStatus;
    createdAt: string;
    issuerOrg: {
        name: string;
        registrationNumber: string;
        countryOfIncorporation: string;
    };
    representative: {
        id: string;
        email: string;
        fullName: string;
    };
};

export type BackendKybQueueResponse = {
    data: BackendKybQueueItem[];
    meta: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    };
};

export type AdminKybQueueQuery = {
    status?: BackendKybStatus;
    search?: string;
    page?: number;
    limit?: number;
};

export type BackendKybDetailResponse = {
    id: string;
    status: BackendKybStatus;
    documents: Array<{
        fileKey: string;
        url: string | null;
    }>;
    rejectionReason?: string | null;
    reviewedBy?: string | null;
    reviewedAt?: string | null;
    createdAt: string;
    updatedAt: string;
    issuerOrg: {
        id: string;
        name: string;
        registrationNumber: string;
        countryOfIncorporation: string;
        representativeUser: {
            id: string;
            email: string;
            fullName: string;
            phone?: string | null;
        };
    };
};

export type BackendAuditLogItem = {
    id: string;
    actorId?: string | null;
    action: string;
    targetType?: string | null;
    targetId?: string | null;
    ipAddress?: string | null;
    createdAt: string;
    actor?: {
        id?: string;
        email?: string | null;
        fullName?: string | null;
    } | null;
};

export type BackendAuditLogResponse = {
    data: BackendAuditLogItem[];
    meta: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    };
};

export type AdminAuditLogQuery = {
    page?: number;
    limit?: number;
    search?: string;
    startDate?: string;
    endDate?: string;
    category?: "success" | "error" | "warning" | "info";
    outcome?: string;
};

export interface KybViewModalProps {
    open: boolean;
    onClose: () => void;
    detailLoading: boolean;
    detailError: string | null;
    kybDetail: BackendKybDetailResponse | null;
    decisionComment: string;
    onDecisionCommentChange: (value: string) => void;
    onReject: () => void;
    onApprove: () => void;
    actionLoading: "approve" | "reject" | null;
}

export interface RejectConfirmModalProps {
    open: boolean;
    onClose: () => void;
    title: string;
    description: string;
    reasonLabel?: string;
    reasonPlaceholder?: string;
    reasonValue: string;
    onReasonChange: (value: string) => void;
    onConfirm: () => void;
    isLoading?: boolean;
    confirmLabel?: string;
    confirmVariant?: "primary" | "destructive" | "outline" | "ghost";
}

export type AuditLogTone = "success" | "error" | "warning" | "info";

export type AuditLogDateFilter = "ALL_TIME" | "LAST_24_HOURS" | "LAST_7_DAYS" | "LAST_30_DAYS";

export interface AuditLogRow {
    id: string;
    timestamp: string;
    actor: string;
    actorRaw?: string;
    action: string;
    tone: AuditLogTone;
    target: string;
    targetRaw?: string;
    ipAddress: string;
}

export type OpportunityReviewStatus =
    | "SUBMITTED"
    | "UNDER_REVIEW"
    | "APPROVED"
    | "LIVE"
    | "REJECTED"
    | "CHANGES_REQUESTED"
    | "CLOSED";

export interface OpportunityReviewRow {
    id: string;
    title: string;
    issuer: string;
    assetClass: string;
    submittedAt: string;
    status: OpportunityReviewStatus;
}

export type OpportunityViewModalProps = {
    open: boolean;
    row: OpportunityReviewRow | null;
    detail?: BackendAdminOpportunityDetail | null;
    detailLoading?: boolean;
    detailError?: string | null;
    decisionComment: string;
    onDecisionCommentChange: (value: string) => void;
    onClose: () => void;
    onApprove: () => void;
    onReject: () => void;
    onRequestChanges: () => void;
};

export type AdminOpportunityQuery = {
    status?: OpportunityReviewStatus;
    search?: string;
    page?: number;
    limit?: number;
};

export type BackendAdminOpportunityListItem = {
    id: string;
    title: string;
    summary?: string | null;
    assetClass: string;
    region?: string | null;
    status: OpportunityReviewStatus;
    issuerOrg?: {
        name?: string | null;
    } | null;
    submittedAt?: string | null;
    createdAt: string;
};

export type BackendAdminOpportunityListResponse = {
    data: BackendAdminOpportunityListItem[];
    meta: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    };
};

export type BackendAdminOpportunityDetail = {
    id: string;
    title: string;
    summary?: string | null;
    investmentThesis?: string | null;
    whatYouAreBuying?: string | null;
    risks?: string | null;
    feesAndConflicts?: string | null;
    faq?: string | null;
    assetClass: string;
    region?: string | null;
    minimumAmount?: number | string | null;
    maximumAmount?: number | string | null;
    currency?: string | null;
    heroImageUrl?: string | null;
    status: OpportunityReviewStatus;
    rejectionReason?: string | null;
    adminFeedback?: string | null;
    submittedAt?: string | null;
    approvedAt?: string | null;
    createdAt: string;
    updatedAt: string;
    issuerOrg?: {
        name?: string | null;
        registrationNumber?: string | null;
        countryOfIncorporation?: string | null;
    } | null;
    documents: Array<{
        id: string;
        fileName: string;
        fileSize?: number | null;
        mimeType?: string | null;
        category?: string | null;
        createdAt: string;
        url: string;
    }>;
    statusTimeline?: Array<{
        label: string;
        timestamp?: string;
        date?: string;
        time?: string;
        tone?: string;
    }>;
};

export type AdminInvestmentRequestsQuery = {
    status?: string;
    opportunityId?: string;
    page?: number;
    limit?: number;
};

export type BackendAdminInvestmentRequestListItem = {
    id: string;
    referenceNumber?: string | null;
    amount: number | string;
    currency?: string | null;
    status: RequestStatus;
    createdAt: string;
    user?: {
        id?: string;
        email?: string | null;
        fullName?: string | null;
    } | null;
    opportunityTitle?: string | null;
};

export type BackendAdminInvestmentRequestsResponse = {
    data: BackendAdminInvestmentRequestListItem[];
    meta: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    };
};

export type BackendAdminInvestmentRequestDetail = {
    id: string;
    referenceNumber: string;
    amount: number | string;
    currency: string;
    status: RequestStatus;
    createdAt: string;
    updatedAt: string;
    user?: {
        id?: string;
        email?: string | null;
        fullName?: string | null;
    } | null;
    opportunity?: {
        id?: string;
        title?: string | null;
    } | null;
    statusHistory?: unknown;
};

export type RequestStatus =
    | "REQUEST_CREATED"
    | "PENDING_PAYMENT_CONFIRMATION"
    | "CONFIRMED"
    | "FAILED"
    | "EXPIRED";

export type DateFilter = "ALL_DATE" | "LAST_24_HOURS" | "LAST_7_DAYS" | "LAST_30_DAYS";

export type RequestRow = {
    id: string;
    requestId: string;
    user: string;
    opportunity: string;
    amount: number;
    currency: string;
    status: RequestStatus;
    updatedAt: string;
};

export type TimelineItem = {
    label: string;
    tone: StatusTone;
    timestamp: string;
    note: string;
};

// --- Tenant Settings / Config ---

export interface BrandingConfig {
    bgPrimary?: string;
    bgSecondary?: string;
    bgTertiary?: string;
    accent?: string;
    textPrimary?: string;
    textSecondary?: string;
    border?: string;
    success?: string;
    warning?: string;
    error?: string;
    fontFamily?: string;
    headingFont?: string;
    overrides?: Record<string, unknown>;
    logoPrimary?: string | null;
    logoMonochrome?: string | null;
    logoFavicon?: string | null;
}

export interface LegalConfig {
    copyrightHolder?: string;
    companyAddress?: string;
    regulatoryNotice?: string;
    termsUrl?: string;
    privacyUrl?: string;
}

export interface SupportConfig {
    email?: string;
    phone?: string;
    chatEnabled?: boolean;
}

export interface IntegrationsConfig {
    kycProvider: "sumsub" | "onfido" | "manual";
    paymentConfig?: {
        accountName?: string;
        iban?: string;
        bankName?: string;
        swift?: string;
        note?: string;
    };
}

export interface WorkflowsConfig {
    requestExpiryDays: number;
    requiredAcknowledgements: string[];
    allowedAssetClasses?: string[];
    allowedRegions?: string[];
    maxFileUploadMB: number;
}

export interface TenantConfig {
    branding: BrandingConfig;
    legal: LegalConfig;
    support: SupportConfig;
    integrations: IntegrationsConfig;
    workflows: WorkflowsConfig;
}

export type UpdateBrandingPayload = Partial<Omit<BrandingConfig, "logoPrimary" | "logoMonochrome" | "logoFavicon">>;
export type UpdateLegalPayload = Partial<LegalConfig>;
export type UpdateSupportPayload = Partial<SupportConfig>;
export type UpdateIntegrationsPayload = Partial<IntegrationsConfig>;
export type UpdateWorkflowsPayload = Partial<WorkflowsConfig>;

// --- User Management ---

export type BackendUserStatus = "ACTIVE" | "SUSPENDED" | "DEACTIVATED";

export type AdminUserRole =
    | "VISITOR"
    | "REGISTERED"
    | "VERIFIED"
    | "ISSUER"
    | "ADMIN"
    | "SUPER_ADMIN";

export type BackendUserListItem = {
    id: string;
    email: string;
    fullName: string;
    phone: string | null;
    role: AdminUserRole;
    status: BackendUserStatus;
    emailVerified: boolean;
    mfaEnabled: boolean;
    lastLoginAt?: string | null;
    createdAt: string;
    updatedAt: string;
};

export type BackendUserListResponse = {
    data: BackendUserListItem[];
    meta: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    };
};

export type AdminUserQuery = {
    role?: AdminUserRole;
    status?: BackendUserStatus;
    search?: string;
    page?: number;
    limit?: number;
};

export type UpdateUserPayload = {
    role?: AdminUserRole;
    status?: BackendUserStatus;
    fullName?: string;
    phone?: string;
    emailVerified?: boolean;
};

export type BackendUserDetailResponse = BackendUserListItem & {
    _count?: {
        investmentRequests: number;
        holdings: number;
    };
};
