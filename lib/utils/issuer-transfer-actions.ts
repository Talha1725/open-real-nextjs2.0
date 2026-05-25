import type {
    BackendTransferStatus,
    BuyerVerificationState,
    PriorityState,
    TransferInitiationType,
} from "@/types/transfer-hub";

const TERMINAL: BackendTransferStatus[] = ["COMPLETED", "REJECTED", "EXPIRED", "CANCELLED"];

/** Case cannot accept workflow actions */
export function isIssuerTransferTerminal(status: BackendTransferStatus): boolean {
    return TERMINAL.includes(status);
}

export function issuerInitiationTypeLabel(t?: TransferInitiationType | null): string {
    if (t === "KNOWN_BUYER") return "Known buyer";
    if (t === "ISSUER_MANAGED") return "Issuer-managed";
    return "—";
}

export function formatPriorityStateForTable(ps?: PriorityState | null): string {
    if (!ps) return "—";
    if (ps === "NONE") return "None";
    if (ps === "OPEN") return "Open";
    return "Closed";
}

export function formatBuyerVerificationForTable(v?: BuyerVerificationState | null): { label: string; className: string } {
    if (!v || v === "NONE") return { label: "—", className: "text-white/50" };
    if (v === "PENDING")
        return { label: "Pending", className: "text-warning-base" };
    return { label: "Verified", className: "text-success-base/90" };
}

function isEncryptedValue(value?: string | null): boolean {
    return typeof value === "string" && value.trim().startsWith("enc:");
}

function formatEmailLocalPart(email: string): string {
    return email
        .split("@")[0]
        .replace(/[._-]+/g, " ")
        .trim()
        .replace(/\b\w/g, (char) => char.toUpperCase());
}

export function formatTransferPartyName(
    fullName?: string | null,
    email?: string | null,
    fallback = "—",
): string {
    if (fullName?.trim() && !isEncryptedValue(fullName)) return fullName.trim();
    if (email?.trim() && !isEncryptedValue(email)) return formatEmailLocalPart(email.trim()) || fallback;
    return fallback;
}

/** Open or view priority window — blocked only when case is closed out */
export function canIssuerPriorityWindow(status: BackendTransferStatus): boolean {
    return !isIssuerTransferTerminal(status);
}

/** Relaunch / launch notices */
export function canIssuerLaunchNotice(status: BackendTransferStatus): boolean {
    return !isIssuerTransferTerminal(status);
}

export function canIssuerReviewPriorityResponses(
    status: BackendTransferStatus,
    priorityState?: PriorityState | null,
    noticeCount?: number,
): boolean {
    if (isIssuerTransferTerminal(status)) return false;
    if (status === "PRIORITY_WINDOW") return true;
    if (String(priorityState || "").toUpperCase() === "OPEN") return true;
    return (noticeCount ?? 0) > 0;
}

export function canIssuerSelectOrInviteBuyer(status: BackendTransferStatus): boolean {
    return !isIssuerTransferTerminal(status);
}

export function canIssuerRequestDocuments(status: BackendTransferStatus): boolean {
    return !isIssuerTransferTerminal(status);
}

/** Toolbar / register — same modal as Finalize Register; aligned with handlePrimaryAction branches */
export function canIssuerShowFinalizeRegisterAction(status: BackendTransferStatus): boolean {
    if (isIssuerTransferTerminal(status)) return false;
    return (
        status === "PAYMENT_CONFIRMED" ||
        status === "REGISTER_UPDATE_IN_PROGRESS" ||
        status === "FINALIZING"
    );
}

export function canIssuerApproveTransfer(status: BackendTransferStatus): boolean {
    if (isIssuerTransferTerminal(status)) return false;
    return (
        status === "MANAGER_REVIEW" ||
        status === "PAYMENT_CONFIRMED" ||
        status === "REGISTER_UPDATE_IN_PROGRESS" ||
        status === "FINALIZING"
    );
}

/**
 * Payment may still be confirmable in other statuses — backend is source of truth.
 * When status is unknown for payment, allow attempt (button stays available except terminal / already confirmed).
 */
export function canIssuerTryConfirmPayment(status: BackendTransferStatus, paymentConfirmed: boolean): boolean {
    if (isIssuerTransferTerminal(status)) return false;
    if (paymentConfirmed || status === "PAYMENT_CONFIRMED") return false;
    return true;
}

export function canIssuerMarkDocumentsComplete(status: BackendTransferStatus): boolean {
    return status === "DOCS_PENDING" && !isIssuerTransferTerminal(status);
}

export function canIssuerConfirmBuyerKyc(
    status: BackendTransferStatus,
    buyerVerification?: BuyerVerificationState | null,
): boolean {
    if (isIssuerTransferTerminal(status)) return false;
    if (status === "BUYER_VERIFICATION_PENDING") return true;
    return buyerVerification === "PENDING";
}

export function canIssuerCancelCase(status: BackendTransferStatus): boolean {
    return !isIssuerTransferTerminal(status);
}
