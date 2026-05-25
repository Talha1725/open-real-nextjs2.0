import type { ReactNode } from "react";
import type { BackendTransferStatus } from "@/types/transfer-hub";
import type { IssuerTransferChecklistItem } from "@/types/transfer-hub";
export type { BackendTransferStatus };


export type AdminTransferListItem = {
    id: string;
    reference: string;
    status: BackendTransferStatus;
    quantity: number | string;
    proposedPrice: number | string | null;
    currency: string;
    createdAt: string;
    /** Present when API returns it — used for last activity & KPIs */
    updatedAt?: string;
    opportunityTitle: string;
    seller: { email: string; fullName: string } | null;
    buyer: { email: string; fullName: string } | null;
    /** Shown in Exception Queue when API provides escalation context */
    escalatedReason?: string | null;
};

export type AdminTransfersListResponse = {
    data: AdminTransferListItem[];
    meta: { page: number; limit: number; total: number; totalPages: number };
};

export type AdminTransferPriorityNotice = {
    id: string;
    status: string;
    expiresAt: string;
    respondedAt: string | null;
    holder: { email: string; fullName: string };
};

export type AdminTransferRegistryEntry = {
    id: string;
    eventType: string;
    fromUserId: string | null;
    toUserId: string;
    quantity: number | string;
    sealedAt: string;
};

export type AdminTransferDetail = {
    id: string;
    reference: string;
    status: BackendTransferStatus;
    quantity: number | string;
    proposedPrice: number | string | null;
    currency: string;
    paymentReference: string | null;
    paymentConfirmedAt: string | null;
    registryMutatedAt: string | null;
    adminNotes: string | null;
    cancelledReason: string | null;
    escalatedReason: string | null;
    createdAt: string;
    updatedAt: string;
    opportunity: {
        title: string;
        assetClass: string;
        region: string;
        currency: string;
    };
    seller: { id: string; email: string; fullName: string };
    buyer: { id: string; email: string; fullName: string } | null;
    holding: {
        units: number | string;
        acquisitionDate: string;
        status: string;
    } | null;
    statusHistory: Array<{
        id?: string;
        fromStatus: BackendTransferStatus | null;
        toStatus: BackendTransferStatus;
        actorId?: string | null;
        notes?: string | null;
        createdAt: string;
    }>;
    priorityNotices: AdminTransferPriorityNotice[];
    registryEntries: AdminTransferRegistryEntry[];
    /** Dynamic compliance checklist items for admin UI. */
    checklistItems?: IssuerTransferChecklistItem[];
    paymentEvidence?: {
        amount: number;
        date: string;
        reference: string;
        payerBank: string;
        fileKey: string;
        fileName: string;
        status?: "SUBMITTED" | "REJECTED";
        submittedAt?: string;
        submittedBy?: string;
        rejectedAt?: string;
        rejectedBy?: string;
        rejectionReason?: string;
    } | null;
    rejectedReason?: string | null;
};

export type AdminUserListItem = {
    id: string;
    email: string;
    fullName: string;
    role: string;
    status: string;
};

export type AdminUsersListResponse = {
    data: AdminUserListItem[];
    meta: { page: number; limit: number; total: number; totalPages: number };
};

/** UI Component Types for Transfer Details */

export type AdminTransferCaseSummaryProps = {
    caseId: string;
    spv: string;
    asset: string;
    seller: string;
    quantity: string;
    price: string;
    totalAmount: string;
    submitted: string;
    dueDate: string;
    nextAction: string;
    className?: string;
};


export type AdminTransferPriorityNoticeItem = {
    id: string;
    status: string;
    deadline: string;
    party: string;
    units: string;
};

export type AdminTransferStatusBannerProps = {
    title: string;
    statusLabel: string;
    isCompleted: boolean;
    className?: string;
    /** Optional primary actions (e.g. admin workflow buttons). */
    actions?: ReactNode;
};


export type AdminTransferPriorityNoticesProps = {
    notices: AdminTransferPriorityNoticeItem[];
    className?: string;
};


