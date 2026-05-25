import { ApiRequestError, authGet, authRequest } from "@/lib/api/auth-get";
import type {
    AdminTransferDetail,
    AdminTransfersListResponse,
    AdminUsersListResponse,
} from "@/types/admin-transfer";

/** Admin list API returns 400 if limit exceeds this value. */
export const ADMIN_TRANSFERS_LIST_MAX_LIMIT = 100;

function clampAdminTransfersListLimit(limit: number): number {
    if (!Number.isFinite(limit) || limit < 1) return 1;
    return Math.min(ADMIN_TRANSFERS_LIST_MAX_LIMIT, Math.floor(limit));
}

export async function fetchAdminTransfers(params?: {
    status?: string;
    opportunityId?: string;
    page?: number;
    limit?: number;
}): Promise<AdminTransfersListResponse> {
    const q = new URLSearchParams();
    if (params?.status) q.set("status", params.status);
    if (params?.opportunityId) q.set("opportunityId", params.opportunityId);
    if (params?.page) q.set("page", String(params.page));
    if (params?.limit != null) {
        q.set("limit", String(clampAdminTransfersListLimit(params.limit)));
    }
    const suffix = q.toString();
    return authGet<AdminTransfersListResponse>(
        `/admin/transfers${suffix ? `?${suffix}` : ""}`,
    );
}

export async function fetchAdminTransferDetail(id: string): Promise<AdminTransferDetail> {
    return authGet<AdminTransferDetail>(`/admin/transfers/${encodeURIComponent(id)}`);
}

export async function adminTransferAssignBuyer(
    transferId: string,
    buyerId: string,
): Promise<void> {
    await authRequest(`/admin/transfers/${encodeURIComponent(transferId)}/assign-buyer`, {
        method: "POST",
        body: { buyerId },
    });
}

export async function adminTransferDocsComplete(transferId: string): Promise<void> {
    await authRequest(
        `/admin/transfers/${encodeURIComponent(transferId)}/docs-complete`,
        { method: "POST" },
    );
}

export async function adminTransferConfirmPayment(
    transferId: string,
    payload: { paymentReference: string; notes?: string },
): Promise<void> {
    await authRequest(
        `/admin/transfers/${encodeURIComponent(transferId)}/confirm-payment`,
        { method: "POST", body: payload },
    );
}


export async function adminTransferGetPaymentReceiptUrl(transferId: string): Promise<string> {
    const res = await authGet<{ url: string }>(
        `/admin/transfers/${encodeURIComponent(transferId)}/payment-evidence/receipt`,
    );
    return res.url;
}

export async function adminTransferRejectPayment(
    transferId: string,
    reason: string,
): Promise<void> {
    await authRequest(
        `/admin/transfers/${encodeURIComponent(transferId)}/reject-payment`,
        { method: "POST", body: { reason } },
    );
}

export async function adminTransferFinalize(transferId: string): Promise<void> {
    await authRequest(`/admin/transfers/${encodeURIComponent(transferId)}/finalize`, {
        method: "POST",
    });
}

export async function adminTransferEscalate(
    transferId: string,
    reason: string,
): Promise<void> {
    await authRequest(`/admin/transfers/${encodeURIComponent(transferId)}/escalate`, {
        method: "POST",
        body: { reason },
    });
}

/**
 * Best-effort “unstick” for ESCALATED cases.
 * Backend may expose either route; callers should surface a clear message if both404.
 */
export async function adminTransferResolveException(
    transferId: string,
    payload: { targetStatus: string; notes: string },
): Promise<void> {
    const id = encodeURIComponent(transferId);
    const resolveBodies: Array<Record<string, string>> = [
        { targetStatus: payload.targetStatus, notes: payload.notes },
        // Backwards compatible alternatives if DTO differs across environments
        { status: payload.targetStatus, notes: payload.notes },
        { targetStatus: payload.targetStatus, reason: payload.notes },
    ];

    let lastResolveError: unknown;
    for (const body of resolveBodies) {
        try {
            await authRequest(`/admin/transfers/${id}/resolve-escalation`, {
                method: "POST",
                body,
            });
            return;
        } catch (e) {
            lastResolveError = e;
            if (e instanceof ApiRequestError && e.status === 404) {
                break;
            }
            if (e instanceof ApiRequestError && e.status === 400) {
                continue;
            }
            throw e;
        }
    }

    if (lastResolveError) throw lastResolveError;
}

export async function fetchAdminUsersForPicker(params?: {
    search?: string;
    limit?: number;
    page?: number;
    role?: string;
}): Promise<AdminUsersListResponse> {
    const q = new URLSearchParams();
    if (params?.search) q.set("search", params.search);
    if (params?.limit) q.set("limit", String(params.limit));
    if (params?.page) q.set("page", String(params.page));
    if (params?.role) q.set("role", params.role);
    const suffix = q.toString();
    return authGet<AdminUsersListResponse>(`/admin/users${suffix ? `?${suffix}` : ""}`);
}
