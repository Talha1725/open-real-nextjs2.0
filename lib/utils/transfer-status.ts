import { BackendTransferStatus } from "@/types/transfer-hub";
import { StatusTone } from "@/types/status-pill";

export const TRANSFER_STATUS_UI: Record<BackendTransferStatus, { label: string; tone: StatusTone }> = {
    DRAFT: { label: "Draft", tone: "warning" },
    SUBMITTED: { label: "Submitted", tone: "info" },
    RULES_CHECK: { label: "Rules check", tone: "info" },
    MANAGER_REVIEW: { label: "Compliance Review", tone: "info" },
    PRIORITY_WINDOW: { label: "Priority Window", tone: "info" },
    KYC_READY: { label: "KYC Verified", tone: "success" },
    BUYER_SELECTED: { label: "Buyer selected", tone: "info" },
    BUYER_VERIFICATION_PENDING: { label: "Buyer verification pending", tone: "warning" },
    COMPLIANCE_REVIEW: { label: "Under compliance review", tone: "info" },
    DOCS_PENDING: { label: "Docs Pending", tone: "warning" },
    PAYMENT_PENDING: { label: "Payment Pending", tone: "warning" },
    PAYMENT_CONFIRMED: { label: "Payment confirmed", tone: "success" },
    REGISTER_UPDATE_IN_PROGRESS: { label: "Register update", tone: "info" },
    FINALIZING: { label: "Register update", tone: "info" },
    COMPLETED: { label: "Completed", tone: "success" },
    REJECTED: { label: "Rejected", tone: "error" },
    EXPIRED: { label: "Expired", tone: "warning" },
    CANCELLED: { label: "Cancelled", tone: "error" },
    ESCALATED: { label: "Escalated", tone: "error" },
};

/**
 * Returns consistent label and tone for a given backend transfer status.
 */
export const getTransferStatusUI = (status: BackendTransferStatus) => {
    return TRANSFER_STATUS_UI[status] || { label: status, tone: "info" as StatusTone };
};
