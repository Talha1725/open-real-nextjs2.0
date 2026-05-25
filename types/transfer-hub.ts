export type TransferTab = "requests" | "notices" | "history";

export type TransferStatus =
    | "SUBMITTED"
    | "PRIORITY_WINDOW"
    | "UNDER_REVIEW"
    | "PENDING_VERIFICATION"
    | "APPROVED"
    | "REGISTER_UPDATE"
    | "COMPLETED"
    | "CANCELLED";

export type StatusFilter = "ALL" | TransferStatus;

export type SortFilter = "LATEST_ACTIVITY" | "DUE_DATE";

export type BackendTransferStatus =
    | "DRAFT"
    // Submit / review
    | "SUBMITTED"
    | "RULES_CHECK"
    | "MANAGER_REVIEW"
    // Priority
    | "PRIORITY_WINDOW"
    // Buyer selection + verification
    | "KYC_READY"
    | "BUYER_SELECTED"
    | "BUYER_VERIFICATION_PENDING"
    | "COMPLIANCE_REVIEW"
    // Docs / payment / registry
    | "DOCS_PENDING"
    | "PAYMENT_PENDING"
    | "PAYMENT_CONFIRMED"
    | "REGISTER_UPDATE_IN_PROGRESS"
    /** Legacy alias kept for backwards compatibility with older APIs */
    | "FINALIZING"
    | "COMPLETED"
    // Exceptions
    | "REJECTED"
    | "EXPIRED"
    | "CANCELLED"
    | "ESCALATED";

export type TransferInitiationType = "KNOWN_BUYER" | "ISSUER_MANAGED";
export type PriorityState = "NONE" | "OPEN" | "CLOSED";
export type BuyerVerificationState = "NONE" | "PENDING" | "VERIFIED";

export interface TransferStatusEntry {
    id: string;
    fromStatus: BackendTransferStatus | null;
    toStatus: BackendTransferStatus;
    actorId: string;
    notes: string;
    createdAt: string;
}

export interface BackendTransferCase {
    id: string;
    reference: string;
    status: BackendTransferStatus;
    /** Optional display name for the SPV / legal entity when distinct from opportunity title */
    spvName?: string | null;
    initiationType?: TransferInitiationType;
    quantity: number | string;
    proposedPrice: number | string | null;
    currency: string;
    createdAt: string;
    updatedAt: string;
    /** Set when the register update completes (may be derived from status history). */
    completedAt?: string | null;
    opportunityTitle: string;
    dueAt?: string | null;
    assignedToUserId?: string | null;
    buyerVerificationState?: BuyerVerificationState;
    priorityState?: PriorityState;
    opportunity?: {
        title: string;
        assetClass: string;
        region: string;
        currency: string;
        rofrEnabled?: boolean;
        rofrWindowDays?: number;
    };
    seller?: {
        id: string;
        email: string;
        fullName: string;
    };
    buyer?: {
        id: string;
        email: string;
        fullName: string;
    };
    holding?: {
        units: number | string;
        acquisitionDate: string;
    };
    statusHistory?: TransferStatusEntry[];
    checklistItems?: IssuerTransferChecklistItem[];
    documents?: BuyerInvitationDocument[];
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
}

export interface BackendPriorityNotice {
    id: string;
    status: "PENDING" | "EXERCISED" | "WAIVED" | "EXPIRED";
    expiresAt: string;
    createdAt: string;
    respondedAt?: string | null;
    quantity?: number | string | null;
    holder?: {
        id: string;
        email: string;
        fullName: string;
    } | null;
    transferCase: {
        id: string;
        reference: string;
        quantity: number;
        proposedPrice: number;
        currency: string;
    };
}

export type FetchTransfersResponse = {
    data: BackendTransferCase[];
    meta: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    };
};

export type TransferRow = {
    id: string;
    tab: TransferTab;
    transferCaseId: string;
    holding: string;
    quantity: number | string;
    status: TransferStatus;
    dueDate: string;
    nextAction: string;
    lastActivity: string;
};

export type TransferActionItemProps = {
    title: string;
    type: string;
    status: string;
    isCompleted: boolean;
};

export type TransferDocumentCardProps = {
    title: string;
    type: string;
    status: string;
};

/** Shape returned by POST /transfers/request — a subset of BackendTransferCase */
export type CreateTransferResponse = {
    id: string;
    reference: string;
    status: BackendTransferStatus;
    quantity: number;
    proposedPrice: number | null;
    currency: string;
    createdAt: string;
};

export type BuyerTab = "known" | "managed";

export type ConfirmationsState = {
    legalResident: boolean;
    providedAccurateInfo: boolean;
    subjectToApprovals: boolean;
    requestDoesNotCompleteTransfer: boolean;
};

export type ChecklistItemStatus = "PENDING" | "APPROVED" | "REJECTED";

export type IssuerTransferChecklistItem = {
    id: string;
    itemKey: string;
    title: string;
    required: boolean;
    status: ChecklistItemStatus;
    updatedAt?: string;
};

export type IssuerTransferInvitation = {
    id: string;
    email: string;
    invitedUserId?: string | null;
    status: "PENDING" | "ACCEPTED" | "DECLINED" | "EXPIRED";
    sentAt: string;
    expiresAt: string;
};

export type BuyerInvitationListItem = {
    id: string;
    transferCaseId: string;
    reference: string;
    opportunityTitle: string;
    units: number | string;
    sentAt: string;
    expiresAt: string;
    status: "PENDING" | "ACCEPTED" | "DECLINED" | "EXPIRED";
};

export type BuyerInvitationDocument = {
    id: string;
    title: string;
    category?: string | null;
    createdAt?: string | null;
    /** Backend endpoint that returns a signed URL payload */
    downloadUrl?: string | null;
    status?: string | null;
};

export type BuyerInvitationDetail = BuyerInvitationListItem & {
    message?: string | null;
    issuerName?: string | null;
    sellerMasked?: string | null;
    documents?: BuyerInvitationDocument[] | null;
    transferCase?: {
        id: string;
        reference: string;
        status: BackendTransferStatus;
        initiationType?: TransferInitiationType;
        quantity: number | string;
        currency: string;
        proposedPrice: number | string | null;
    } | null;
};
