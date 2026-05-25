import type { BackendTransferStatus } from "@/types/transfer-hub";

const TERMINAL: BackendTransferStatus[] = ["COMPLETED", "CANCELLED", "REJECTED", "EXPIRED"];

/** Workflow stage label for compliance monitor table (distinct from status pill). */
export function transferCurrentStageLabel(status: BackendTransferStatus): string {
    const map: Record<BackendTransferStatus, string> = {
        DRAFT: "Draft",
        SUBMITTED: "Submission received",
        RULES_CHECK: "Rules check",
        MANAGER_REVIEW: "Transfer case review",
        PRIORITY_WINDOW: "ROFR / priority window",
        KYC_READY: "Select buyer",
        BUYER_SELECTED: "Buyer selected",
        BUYER_VERIFICATION_PENDING: "Buyer verification",
        COMPLIANCE_REVIEW: "Compliance review",
        DOCS_PENDING: "Documentation",
        PAYMENT_PENDING: "Payment confirmation",
        PAYMENT_CONFIRMED: "Payment confirmed",
        REGISTER_UPDATE_IN_PROGRESS: "Register update",
        FINALIZING: "Register update",
        COMPLETED: "Completed",
        REJECTED: "Rejected",
        EXPIRED: "Expired",
        CANCELLED: "Cancelled",
        ESCALATED: "Exception review",
    };
    return map[status] ?? status;
}

export function isTransferInFlight(status: BackendTransferStatus): boolean {
    return !TERMINAL.includes(status);
}

export function isCompletedThisMonth(iso: string | undefined): boolean {
    if (!iso) return false;
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return false;
    const n = new Date();
    return d.getUTCFullYear() === n.getUTCFullYear() && d.getUTCMonth() === n.getUTCMonth();
}

export type TransferDateFilter = "ALL_DATE" | "LAST_24_HOURS" | "LAST_7_DAYS" | "LAST_30_DAYS";

export function matchesTransferDateFilter(
    isoTimestamp: string | undefined,
    dateFilter: TransferDateFilter,
): boolean {
    if (dateFilter === "ALL_DATE") return true;
    if (!isoTimestamp) return false;
    const timestamp = new Date(isoTimestamp).getTime();
    if (Number.isNaN(timestamp)) return false;
    const now = Date.now();
    const diff = now - timestamp;
    if (dateFilter === "LAST_24_HOURS") return diff <= 24 * 60 * 60 * 1000;
    if (dateFilter === "LAST_7_DAYS") return diff <= 7 * 24 * 60 * 60 * 1000;
    return diff <= 30 * 24 * 60 * 60 * 1000;
}

/** Partial mask for party names in monitor table (PII-conscious display). */
export function maskPartyName(name: string | undefined | null): string {
    if (!name?.trim()) return "—";
    const parts = name.trim().split(/\s+/);
    return parts
        .map((p) => {
            if (p.length <= 1) return p;
            return p[0] + "*".repeat(Math.min(p.length - 1, 3));
        })
        .join(" ");
}
