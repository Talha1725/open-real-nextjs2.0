import { authGet, authRequest } from "@/lib/api/auth-get";
import type {
    BackendTransferCase,
    BackendPriorityNotice,
    CreateTransferResponse,
    FetchTransfersResponse
} from "@/types/transfer-hub";

export async function fetchMyTransfers(params?: {
    status?: string;
    page?: number;
    limit?: number
}): Promise<FetchTransfersResponse> {
    const search = new URLSearchParams();
    if (params?.status) search.set("status", params.status);
    if (params?.page) search.set("page", String(params.page));
    if (params?.limit) search.set("limit", String(params.limit));

    const query = search.toString();
    return authGet<FetchTransfersResponse>(
        `/transfers${query ? `?${query}` : ""}`
    );
}

export async function fetchMyPriorityNotices(): Promise<BackendPriorityNotice[]> {
    return authGet<BackendPriorityNotice[]>("/transfers/priority-notices/mine");
}

export async function fetchTransferDetail(id: string): Promise<BackendTransferCase> {
    return authGet<BackendTransferCase>(`/transfers/${id}`);
}

export async function createTransferRequest(data: {
    holdingId: string;
    quantity: number;
    proposedPrice?: number;
    currency?: string;
    initiationType?: "KNOWN_BUYER" | "ISSUER_MANAGED";
    buyerId?: string;
}): Promise<CreateTransferResponse> {
    return authRequest<CreateTransferResponse>("/transfers/request", {
        method: "POST",
        body: data,
    });
}

export async function cancelTransfer(id: string): Promise<{ id: string; status: string }> {
    return authRequest<{ id: string; status: string }>(`/transfers/${id}/cancel`, {
        method: "POST",
    });
}

export async function inviteBuyerToTransfer(
    transferCaseId: string,
    payload: { email: string; invitedUserId?: string; message?: string; expiresInDays?: number },
): Promise<{ invitationId: string; expiresAt: string; acceptToken?: string }> {
    return authRequest<{ invitationId: string; expiresAt: string; acceptToken?: string }>(
        `/transfers/${encodeURIComponent(transferCaseId)}/invite-buyer`,
        {
            method: "POST",
            body: payload,
        },
    );
}

export async function exercisePriorityNotice(noticeId: string): Promise<{ id: string; status: string }> {
    return authRequest<{ id: string; status: string }>(
        `/transfers/priority-notices/${noticeId}/exercise`,
        { method: "POST" }
    );
}

export async function waivePriorityNotice(noticeId: string): Promise<{ id: string; status: string }> {
    return authRequest<{ id: string; status: string }>(
        `/transfers/priority-notices/${noticeId}/waive`,
        { method: "POST" }
    );
}

export async function uploadPaymentEvidenceFile(file: File, transferId: string): Promise<{ fileKey: string; fileName: string }> {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("entityType", "payment_evidence");
    formData.append("entityId", transferId);
    formData.append("category", "OTHER");

    const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "/api/v1";
    const res = await fetch(`${API_BASE}/documents/upload`, {
        method: "POST",
        credentials: "include",
        body: formData,
    });

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
        throw new Error(data.message || "Failed to upload payment evidence file");
    }

    return data as { fileKey: string; fileName: string };
}

export async function submitPaymentEvidence(id: string, payload: {
    amount: number;
    date: string;
    reference: string;
    payerBank: string;
    fileKey: string;
    fileName: string;
}): Promise<{ id: string; status: string }> {
    return authRequest<{ id: string; status: string }>(`/transfers/${id}/submit-payment`, {
        method: "POST",
        body: payload,
    });
}

export async function getPaymentReceiptUrl(transferId: string): Promise<string> {
    const res = await authGet<{ url: string }>(`/transfers/${encodeURIComponent(transferId)}/payment-evidence/receipt`);
    return res.url;
}

export async function getSignedUrlByKey(key: string): Promise<string> {
    const res = await authGet<{ url: string }>(`/documents/download-by-key?key=${encodeURIComponent(key)}`);
    return res.url;
}
