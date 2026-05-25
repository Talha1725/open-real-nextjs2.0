import { authFetch, ApiError } from "@/lib/api/auth";
import { synchronizedRefresh } from "@/lib/api/auth-sync";
import type {
  CreateOpportunityPayload,
  CreateOpportunityResponse,
  DocumentCategory,
  IssuerProfileApi,
  UpdateIssuerProfilePayload,
  IssuerOpportunityApi,
  Opportunity,
} from "@/types/issuer";
import type {
  SubmitIssuerKybPayload,
  SubmitIssuerKybResponse,
  GetIssuerKybStatusResponse,
  UploadedKybDocument,
} from "@/types/issuer-kyb";
import type { IssuerDashboardData, PaginatedOpportunityList } from "@/types/issuer";
import type { ApiErrorPayload } from "@/types/auth";
import type {
  FetchTransfersResponse,
  BackendTransferCase,
  BuyerInvitationDetail,
  BuyerInvitationListItem,
  IssuerTransferChecklistItem,
} from "@/types/transfer-hub";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "/api/v1";

function getApiErrorMessage(data: unknown, fallback: string) {
  const payload = data as ApiErrorPayload;
  if (Array.isArray(payload.message) && payload.message.length > 0) {
    return payload.message[0];
  }
  if (typeof payload.message === "string" && payload.message.trim()) {
    return payload.message;
  }
  return fallback;
}

async function issuerJsonFetch<T>(
  path: string,
  body?: unknown,
  method: "POST" | "GET" | "PATCH" | "PUT" | "DELETE" = "POST",
): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  const fetchOptions: RequestInit = {
    method,
    headers,
    credentials: "include",
  };

  if (body !== undefined && method !== "GET") {
    fetchOptions.body = JSON.stringify(body);
  }

  const res = await fetch(`${API_BASE}${path}`, fetchOptions);

  const data = await res.json().catch(() => ({}));

  if (res.status === 401) {
    try {
      await synchronizedRefresh();
      return issuerJsonFetch<T>(path, body, method);
    } catch {
      // synchronizedRefresh handles token clearing on hard failure.
    }
  }

  if (!res.ok) {
    const message = getApiErrorMessage(data, "Something went wrong. Please try again.");
    throw new ApiError(message, res.status);
  }

  return data as T;
}

// KYB & dashboard

export async function submitIssuerKyb(payload: SubmitIssuerKybPayload): Promise<SubmitIssuerKybResponse> {
  return issuerJsonFetch<SubmitIssuerKybResponse>("/issuer/kyb", payload);
}

export async function getIssuerKybStatus(): Promise<GetIssuerKybStatusResponse> {
  return issuerJsonFetch<GetIssuerKybStatusResponse>("/issuer/kyb/status", undefined, "GET");
}

export async function getIssuerDashboard(): Promise<IssuerDashboardData> {
  return issuerJsonFetch<IssuerDashboardData>("/issuer/dashboard", undefined, "GET");
}

export async function fetchIssuerProfile(): Promise<IssuerProfileApi> {
  return issuerJsonFetch<IssuerProfileApi>("/issuer/profile", undefined, "GET");
}

export async function updateIssuerProfile(
  payload: UpdateIssuerProfilePayload,
): Promise<IssuerProfileApi> {
  return authFetch<IssuerProfileApi>(
    "/issuer/profile",
    payload as unknown as Record<string, unknown>,
    undefined,
    "PATCH",
  );
}

export async function getIssuerOpportunities(params?: {
  status?: string;
  page?: number;
  limit?: number;
}): Promise<PaginatedOpportunityList> {
  const query = new URLSearchParams();
  if (params?.status) query.append("status", params.status);
  if (params?.page) query.append("page", params.page.toString());
  if (params?.limit) query.append("limit", params.limit.toString());

  const queryString = query.toString();
  const path = queryString ? `/issuer/opportunities?${queryString}` : "/issuer/opportunities";

  return issuerJsonFetch<PaginatedOpportunityList>(path, undefined, "GET");
}

// Opportunity creation & submission

export async function createOpportunity(payload: CreateOpportunityPayload): Promise<CreateOpportunityResponse> {
  // Use shared authFetch so token refresh & error handling match other authed APIs
  return authFetch<CreateOpportunityResponse>("/issuer/opportunities", payload as unknown as Record<string, unknown>);
}

export async function updateOpportunity(
  opportunityId: string,
  payload: CreateOpportunityPayload,
): Promise<CreateOpportunityResponse> {
  return authFetch<CreateOpportunityResponse>(
    `/issuer/opportunities/${encodeURIComponent(opportunityId)}`,
    payload as unknown as Record<string, unknown>,
    undefined,
    "PATCH",
  );
}

export async function deleteOpportunityDocument(
  opportunityId: string,
  documentId: string,
): Promise<void> {
  await authFetch<void>(
    `/issuer/opportunities/${encodeURIComponent(opportunityId)}/documents/${encodeURIComponent(documentId)}`,
    undefined,
    undefined,
    "DELETE",
  );
}

export async function uploadOpportunityDocument(
  opportunityId: string,
  file: File,
  category: DocumentCategory,
): Promise<void> {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("category", category);

  const res = await fetch(`${API_BASE}/issuer/opportunities/${encodeURIComponent(opportunityId)}/documents`, {
    method: "POST",
    credentials: "include",
    body: formData,
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    const msg = getApiErrorMessage(data, "Something went wrong. Please try again.");
    throw new ApiError(msg, res.status);
  }
}

export async function uploadOpportunityHeroImage(
  opportunityId: string,
  file: File,
): Promise<void> {
  const formData = new FormData();
  formData.append("file", file);

  const res = await fetch(`${API_BASE}/issuer/opportunities/${encodeURIComponent(opportunityId)}/hero-image`, {
    method: "POST",
    credentials: "include",
    body: formData,
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    const msg = getApiErrorMessage(data, "Something went wrong. Please try again.");
    throw new ApiError(msg, res.status);
  }
}

export async function uploadIssuerKybDocument(
  file: File,
  entityId: string,
): Promise<UploadedKybDocument> {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("entityType", "kyb");
  formData.append("entityId", entityId);
  formData.append("category", "OTHER");

  const res = await fetch(`${API_BASE}/documents/upload`, {
    method: "POST",
    credentials: "include",
    body: formData,
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    const msg = getApiErrorMessage(data, "Unable to upload KYB document.");
    throw new ApiError(msg, res.status);
  }

  return data as UploadedKybDocument;
}

export async function submitOpportunity(opportunityId: string): Promise<void> {
  await authFetch<void>(`/issuer/opportunities/${encodeURIComponent(opportunityId)}/submit`, {});
}

// Opportunity listing & detail

type IssuerOpportunityListItem = {
  id: string;
  title: string;
  summary?: string;
  assetClass?: string;
  region?: string;
  structure?: string;
  status: string;
  currency?: string;
  minimumAmount?: string | number;
  createdAt?: string;
  updatedAt?: string;
};

type IssuerOpportunityListResponse = {
  data: IssuerOpportunityListItem[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};

export async function fetchIssuerOpportunities(
  status?: string,
  page = 1,
  limit = 20,
): Promise<Opportunity[]> {
  const params = new URLSearchParams();
  if (status) params.set("status", status);
  params.set("page", String(page));
  params.set("limit", String(limit));

  const path = `/issuer/opportunities?${params.toString()}`;
  const res = await authFetch<IssuerOpportunityListResponse>(path, undefined, undefined, "GET");

  const formatDate = (iso?: string) => {
    if (!iso) return "";
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return "";
    return date.toLocaleDateString(undefined, {
      year: "numeric",
      month: "numeric",
      day: "numeric",
    });
  };

  return res.data.map((item) => ({
    id: item.id,
    title: item.title,
    assetClass: item.assetClass ?? "—",
    country: item.region ? item.region.replace(/_/g, " ").toUpperCase() : "—",
    structure: item.structure ?? "—",
    status:
      item.status === "LIVE"
        ? "Live"
        : item.status === "DRAFT"
          ? "Draft"
          : item.status === "SUBMITTED"
            ? "Submitted"
            : item.status === "REJECTED"
              ? "Rejected"
              : item.status === "UNDER_REVIEW"
                ? "Under Review"
                : item.status === "APPROVED"
                  ? "Approved"
                  : item.status === "CLOSED"
                    ? "Closed"
                    : item.status,
    updated: formatDate(item.updatedAt ?? item.createdAt),
  }));
}

export async function fetchIssuerOpportunityDetail(id: string): Promise<IssuerOpportunityApi> {
  const path = `/issuer/opportunities/${encodeURIComponent(id)}`;
  return authFetch<IssuerOpportunityApi>(path, undefined, undefined, "GET");
}

export async function getIssuerTransfers(params?: {
  status?: string;
  opportunityId?: string;
  page?: number;
  limit?: number;
  dueBefore?: string;
  dueAfter?: string;
  assignedToUserId?: string;
  priorityState?: string;
  buyerVerificationState?: string;
  referenceContains?: string;
}): Promise<FetchTransfersResponse> {
  const query = new URLSearchParams();
  if (params?.status && params.status !== "ALL") query.append("status", params.status);
  if (params?.opportunityId && params.opportunityId !== "ALL") query.append("opportunityId", params.opportunityId);
  if (params?.dueBefore) query.append("dueBefore", params.dueBefore);
  if (params?.dueAfter) query.append("dueAfter", params.dueAfter);
  if (params?.assignedToUserId) query.append("assignedToUserId", params.assignedToUserId);
  if (params?.priorityState) query.append("priorityState", params.priorityState);
  if (params?.buyerVerificationState) query.append("buyerVerificationState", params.buyerVerificationState);
  if (params?.referenceContains) query.append("referenceContains", params.referenceContains);
  if (params?.page) query.append("page", params.page.toString());
  if (params?.limit) query.append("limit", params.limit.toString());

  const queryString = query.toString();
  const path = queryString ? `/issuer/transfers?${queryString}` : "/issuer/transfers";

  return issuerJsonFetch<FetchTransfersResponse>(path, undefined, "GET");
}

export async function getIssuerTransferDetail(id: string): Promise<BackendTransferCase> {
  const path = `/issuer/transfers/${encodeURIComponent(id)}`;
  return issuerJsonFetch<BackendTransferCase>(path, undefined, "GET");
}

export async function issuerApproveTransfer(id: string, rofrEnabled: boolean): Promise<any> {
  const path = `/issuer/transfers/${encodeURIComponent(id)}/approve`;
  return issuerJsonFetch<any>(path, { rofrEnabled }, "POST");
}

// Issuer transfer workflow actions (per backend contract)

export async function issuerOpenPriorityWindow(id: string): Promise<void> {
  const path = `/issuer/transfers/${encodeURIComponent(id)}/open-priority-window`;
  await issuerJsonFetch<void>(path, {}, "POST");
}

export async function issuerRelaunchPriorityNotices(id: string, extendDays: number): Promise<void> {
  const path = `/issuer/transfers/${encodeURIComponent(id)}/relaunch-priority-notices`;
  await issuerJsonFetch<void>(path, { extendDays }, "POST");
}

export async function issuerAssignBuyer(id: string, buyerId: string): Promise<void> {
  const path = `/issuer/transfers/${encodeURIComponent(id)}/assign-buyer`;
  await issuerJsonFetch<void>(path, { buyerId }, "POST");
}

export async function issuerInviteBuyer(
  id: string,
  payload: { email: string; invitedUserId?: string; message?: string; expiresInDays?: number },
): Promise<{ invitationId: string; expiresAt: string; acceptToken?: string }> {
  const path = `/issuer/transfers/${encodeURIComponent(id)}/invite-buyer`;
  return issuerJsonFetch(path, payload, "POST");
}

export async function issuerConfirmBuyerKyc(id: string): Promise<void> {
  const path = `/issuer/transfers/${encodeURIComponent(id)}/confirm-buyer-kyc`;
  await issuerJsonFetch<void>(path, {}, "POST");
}

export async function issuerRequestDocuments(
  id: string,
  items: Array<{ itemKey: string; title: string; required: boolean }>,
): Promise<{ checklistItems: IssuerTransferChecklistItem[] }> {
  const path = `/issuer/transfers/${encodeURIComponent(id)}/request-documents`;
  return issuerJsonFetch(path, { items }, "POST");
}

export async function issuerApproveChecklistItem(id: string, itemId: string): Promise<void> {
  const path = `/issuer/transfers/${encodeURIComponent(id)}/checklist-items/${encodeURIComponent(itemId)}/approve`;
  await issuerJsonFetch<void>(path, {}, "POST");
}

export async function issuerRejectChecklistItem(
  id: string,
  itemId: string,
  reason: string,
): Promise<void> {
  const path = `/issuer/transfers/${encodeURIComponent(id)}/checklist-items/${encodeURIComponent(itemId)}/reject`;
  await issuerJsonFetch<void>(path, { reason }, "POST");
}

export async function issuerDocsComplete(id: string): Promise<void> {
  const path = `/issuer/transfers/${encodeURIComponent(id)}/docs-complete`;
  await issuerJsonFetch<void>(path, {}, "POST");
}

export async function issuerConfirmPayment(
  id: string,
  payload: { paymentReference: string; notes?: string },
): Promise<void> {
  const path = `/issuer/transfers/${encodeURIComponent(id)}/confirm-payment`;
  await issuerJsonFetch<void>(path, payload, "POST");
}

export async function issuerFinalApproveRegistry(id: string): Promise<void> {
  const path = `/issuer/transfers/${encodeURIComponent(id)}/final-approve-registry`;
  await issuerJsonFetch<void>(path, {}, "POST");
}

export async function issuerFinalizeRegister(id: string): Promise<void> {
  const path = `/issuer/transfers/${encodeURIComponent(id)}/finalize-register`;
  await issuerJsonFetch<void>(path, {}, "POST");
}

export async function issuerRejectTransfer(id: string, reason: string): Promise<void> {
  const path = `/issuer/transfers/${encodeURIComponent(id)}/reject`;
  await issuerJsonFetch<void>(path, { reason }, "POST");
}

export async function issuerCancelTransfer(id: string, reason: string): Promise<void> {
  const path = `/issuer/transfers/${encodeURIComponent(id)}/cancel`;
  await issuerJsonFetch<void>(path, { reason }, "POST");
}

export async function issuerUpdateTransferMeta(
  id: string,
  payload: { dueAt?: string; assignedToUserId?: string | null },
): Promise<void> {
  const path = `/issuer/transfers/${encodeURIComponent(id)}/meta`;
  await issuerJsonFetch<void>(path, payload, "PATCH");
}

// Buyer invitation portal APIs (role: REGISTERED)

export async function buyerListTransferInvitations(): Promise<{ data: BuyerInvitationListItem[] }> {
  type RawInvitation = any;

  const raw = await issuerJsonFetch<any>("/buyer/transfer-invitations", undefined, "GET");

  const arr: RawInvitation[] = Array.isArray(raw)
    ? raw
    : Array.isArray(raw?.data)
      ? raw.data
      : [];

  const mapped: BuyerInvitationListItem[] = arr.map((inv: RawInvitation) => {
    const tc = inv?.transferCase ?? {};
    return {
      id: String(inv?.id ?? ""),
      transferCaseId: String(inv?.transferCaseId ?? tc?.id ?? ""),
      reference: String(tc?.reference ?? inv?.reference ?? ""),
      opportunityTitle: String(inv?.opportunityTitle ?? tc?.opportunityTitle ?? "—"),
      units: tc?.quantity ?? inv?.units ?? inv?.quantity ?? "—",
      sentAt: String(inv?.sentAt ?? inv?.createdAt ?? ""),
      expiresAt: String(inv?.expiresAt ?? ""),
      status: (inv?.status ?? "PENDING") as BuyerInvitationListItem["status"],
    };
  }).filter((x) => x.id);

  return { data: mapped };
}

export async function buyerGetTransferInvitationDetail(id: string): Promise<BuyerInvitationDetail> {
  const raw = await issuerJsonFetch<any>(
    `/buyer/transfer-invitations/${encodeURIComponent(id)}`,
    undefined,
    "GET",
  );

  // Some backends return { data }, others return direct object
  const inv = raw?.data ?? raw;
  const tc = inv?.transferCase ?? {};

  const detail: BuyerInvitationDetail = {
    id: String(inv?.id ?? ""),
    transferCaseId: String(inv?.transferCaseId ?? tc?.id ?? ""),
    reference: String(tc?.reference ?? inv?.reference ?? ""),
    opportunityTitle: String(inv?.opportunityTitle ?? tc?.opportunityTitle ?? "—"),
    units: tc?.quantity ?? inv?.units ?? inv?.quantity ?? "—",
    sentAt: String(inv?.sentAt ?? inv?.createdAt ?? ""),
    expiresAt: String(inv?.expiresAt ?? ""),
    status: (inv?.status ?? "PENDING") as BuyerInvitationDetail["status"],
    message: inv?.message ?? null,
    issuerName: inv?.issuerName ?? tc?.issuerName ?? null,
    sellerMasked: inv?.sellerMasked ?? null,
    documents: Array.isArray(inv?.documents) ? inv.documents : null,
    transferCase: tc && (tc.id || tc.reference || tc.status) ? {
      id: String(tc?.id ?? inv?.transferCaseId ?? ""),
      reference: String(tc?.reference ?? ""),
      status: (tc?.status ?? "SUBMITTED") as any,
      initiationType: tc?.initiationType ?? undefined,
      quantity: tc?.quantity ?? "—",
      currency: String(tc?.currency ?? inv?.currency ?? ""),
      proposedPrice: tc?.proposedPrice ?? null,
    } : null,
  };

  return detail;
}

export async function buyerAcceptTransferInvitation(id: string, token?: string): Promise<void> {
  await issuerJsonFetch<void>(
    `/buyer/transfer-invitations/${encodeURIComponent(id)}/accept`,
    token ? { token } : {},
    "POST",
  );
}

export async function buyerDeclineTransferInvitation(id: string): Promise<void> {
  await issuerJsonFetch<void>(
    `/buyer/transfer-invitations/${encodeURIComponent(id)}/decline`,
    {},
    "POST",
  );
}
