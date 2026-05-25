"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { useParams, useRouter } from "next/navigation";
import { RouteGuard } from "@/components/auth/route-guard";
import { BackLinkButton } from "@/components/dashboard/back-link-button";
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { ParticipantCard } from "@/components/dashboard/participant-card";
import { SupportBanner } from "@/components/dashboard/support-banner";
import { StatusPill } from "@/components/common/status-pill";
import { Button } from "@/components/ui/button";
import { FormModal } from "@/components/ui/form-modal";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { useToast } from "@/components/ui/toast";
import { ChevronRight } from "lucide-react";
import {
    adminTransferAssignBuyer,
    adminTransferConfirmPayment,
    adminTransferRejectPayment,
    adminTransferDocsComplete,
    adminTransferFinalize,
    adminTransferGetPaymentReceiptUrl,
    fetchAdminTransferDetail,
    fetchAdminUsersForPicker,
} from "@/lib/api/admin-transfers";
import { ApiRequestError } from "@/lib/api/auth-get";
import { formatCurrency, formatDate, formatDateYYYYMMDD } from "@/lib/utils/format";
import { VerticalStatusTimeline } from "@/components/dashboard/vertical-status-timeline";
import { type StatusTone } from "@/types/status-pill";
import { getTransferStatusUI } from "@/lib/utils/transfer-status";
import {
    AdminTransferDetail,
    AdminUserListItem,
    BackendTransferStatus,
} from "@/types/admin-transfer";
import { type VerticalStatusTimelineItem } from "@/types/components";
import { AdminTransferCaseSummary } from "@/components/tenant/admin-transfer-case-summary";
import { AdminTransferPriorityNotices } from "@/components/tenant/admin-transfer-priority-notices";
import { AdminTransferStatusBanner } from "@/components/tenant/admin-transfer-status-banner";

function num(v: unknown) {
    const n = Number(v ?? 0);
    return Number.isFinite(n) ? n : 0;
}

function canAssignBuyer(detail: AdminTransferDetail, st: BackendTransferStatus): boolean {
    return st === "KYC_READY" && !detail.buyer;
}

function canMarkDocsComplete(st: BackendTransferStatus): boolean {
    return st === "DOCS_PENDING";
}

function canConfirmPayment(detail: AdminTransferDetail, st: BackendTransferStatus): boolean {
    return (
        st === "PAYMENT_PENDING" &&
        !detail.paymentConfirmedAt &&
        !!detail.paymentEvidence &&
        detail.paymentEvidence.status !== "REJECTED"
    );
}

function canFinalizeTransfer(st: BackendTransferStatus): boolean {
    return st === "REGISTER_UPDATE_IN_PROGRESS" || st === "FINALIZING";
}

type WorkflowKey = "assign" | "docs" | "payment" | "reject" | "finalize";

type TransferInvitationLike = {
    status?: string;
    email?: string;
    invitedEmail?: string;
    inviteeEmail?: string;
    toEmail?: string;
    fullName?: string;
    invitedFullName?: string;
    inviteeName?: string;
};

type TransferDetailWithInvitations = AdminTransferDetail & {
    invitations?: TransferInvitationLike[];
    buyerInvitations?: TransferInvitationLike[];
    transferInvitations?: TransferInvitationLike[];
};

export default function AdminTransferDetailPage() {
    const { toast } = useToast();
    const params = useParams();
    const id = params.id as string;
    const router = useRouter();

    const [detail, setDetail] = useState<AdminTransferDetail | null>(null);
    const [loading, setLoading] = useState(true);

    const [assignModalOpen, setAssignModalOpen] = useState(false);
    const [docsModalOpen, setDocsModalOpen] = useState(false);
    const [paymentModalOpen, setPaymentModalOpen] = useState(false);
    const [rejectModalOpen, setRejectModalOpen] = useState(false);
    const [finalizeModalOpen, setFinalizeModalOpen] = useState(false);

    const [buyerSearch, setBuyerSearch] = useState("");
    const [buyerOptions, setBuyerOptions] = useState<AdminUserListItem[]>([]);
    const [selectedBuyerId, setSelectedBuyerId] = useState("");

    const [paymentReference, setPaymentReference] = useState("");
    const [paymentNotes, setPaymentNotes] = useState("");
    const [rejectionReason, setRejectionReason] = useState("");

    const [finalizeAck, setFinalizeAck] = useState(false);
    const [workflowBusy, setWorkflowBusy] = useState<WorkflowKey | null>(null);

    const invitedBuyer = useMemo(() => {
        if (!detail) return { name: null as string | null, email: null as string | null };

        const detailWithInvitations = detail as TransferDetailWithInvitations;
        const invitations: TransferInvitationLike[] = Array.isArray(detailWithInvitations.invitations)
            ? detailWithInvitations.invitations
            : Array.isArray(detailWithInvitations.buyerInvitations)
              ? detailWithInvitations.buyerInvitations
              : Array.isArray(detailWithInvitations.transferInvitations)
                ? detailWithInvitations.transferInvitations
                : [];

        const normStatus = (s: unknown) => String(s ?? "").toUpperCase();
        const pending =
            invitations.find((i) => normStatus(i?.status) === "PENDING") ??
            invitations.find((i) => normStatus(i?.status) === "SENT") ??
            invitations[0];

        const email =
            (typeof pending?.email === "string" && pending.email) ||
            (typeof pending?.invitedEmail === "string" && pending.invitedEmail) ||
            (typeof pending?.inviteeEmail === "string" && pending.inviteeEmail) ||
            (typeof pending?.toEmail === "string" && pending.toEmail) ||
            null;

        const name =
            (typeof pending?.fullName === "string" && pending.fullName) ||
            (typeof pending?.invitedFullName === "string" && pending.invitedFullName) ||
            (typeof pending?.inviteeName === "string" && pending.inviteeName) ||
            null;

        return { name, email };
    }, [detail]);

    const load = useCallback(async () => {
        setLoading(true);
        try {
            const d = await fetchAdminTransferDetail(id);
            setDetail(d);
            if (d?.paymentEvidence && d.paymentEvidence.status !== "REJECTED") {
                setPaymentReference(d.paymentEvidence.reference);
            }
        } catch (e) {
            console.error("Unable to load transfer", e);
            const description =
                e instanceof ApiRequestError ? e.message : "Unable to load this transfer case.";
            toast({ variant: "error", title: "Load failed", description });
            setDetail(null);
        } finally {
            setLoading(false);
        }
    }, [id, toast]);

    useEffect(() => {
        if (id) void load();
    }, [load, id]);

    useEffect(() => {
        if (!assignModalOpen) {
            setBuyerSearch("");
            setSelectedBuyerId("");
            setBuyerOptions([]);
            return;
        }
        let cancelled = false;
        const timer = window.setTimeout(async () => {
            try {
                const res = await fetchAdminUsersForPicker({
                    search: buyerSearch.trim(),
                    limit: 25,
                    page: 1,
                });
                if (!cancelled) {
                    setBuyerOptions(Array.isArray(res.data) ? res.data : []);
                }
            } catch {
                if (!cancelled) setBuyerOptions([]);
            }
        }, 280);
        return () => {
            cancelled = true;
            window.clearTimeout(timer);
        };
    }, [assignModalOpen, buyerSearch]);

    const workflowFlags = useMemo(() => {
        if (!detail) {
            return {
                showAssign: false,
                showDocs: false,
                showPayment: false,
                showFinalize: false,
            };
        }
        const st = detail.status as BackendTransferStatus;
        return {
            showAssign: canAssignBuyer(detail, st),
            showDocs: canMarkDocsComplete(st),
            showPayment: canConfirmPayment(detail, st),
            showFinalize: canFinalizeTransfer(st),
        };
    }, [detail]);

    const buyerSelectOptions = useMemo(
        () =>
            buyerOptions.map((u) => ({
                value: u.id,
                label: `${u.fullName || "—"} (${u.email})`,
            })),
        [buyerOptions],
    );

    const runWorkflow = async (key: WorkflowKey, fn: () => Promise<void>) => {
        setWorkflowBusy(key);
        try {
            await fn();
            toast({
                variant: "success",
                title: "Updated",
                description: "Transfer case has been updated.",
            });
            await load();
        } catch (e) {
            const description =
                e instanceof ApiRequestError
                    ? e.message
                    : e instanceof Error
                      ? e.message
                      : "The server rejected this action.";
            toast({ variant: "error", title: "Action failed", description });
        } finally {
            setWorkflowBusy(null);
        }
    };

    const handleAssignBuyer = () =>
        runWorkflow("assign", async () => {
            if (!selectedBuyerId) throw new Error("Select a buyer.");
            await adminTransferAssignBuyer(id, selectedBuyerId);
            setAssignModalOpen(false);
        });

    const handleDocsComplete = () =>
        runWorkflow("docs", async () => {
            await adminTransferDocsComplete(id);
            setDocsModalOpen(false);
        });

    const handleConfirmPayment = () =>
        runWorkflow("payment", async () => {
            const ref = paymentReference.trim();
            if (!ref) throw new Error("Payment reference is required.");
            await adminTransferConfirmPayment(id, {
                paymentReference: ref,
                notes: paymentNotes.trim() || undefined,
            });
            setPaymentModalOpen(false);
            setPaymentReference("");
            setPaymentNotes("");
        });

    const handleRejectPayment = () =>
        runWorkflow("reject", async () => {
            const reason = rejectionReason.trim();
            if (!reason) throw new Error("Rejection reason is required.");
            await adminTransferRejectPayment(id, reason);
            setRejectModalOpen(false);
            setRejectionReason("");
        });

    const handleFinalize = () =>
        runWorkflow("finalize", async () => {
            if (!finalizeAck) throw new Error("Confirmation required.");
            await adminTransferFinalize(id);
            setFinalizeModalOpen(false);
            setFinalizeAck(false);
        });

    const handleDownloadReceipt = async (name: string) => {
        try {
            const url = await adminTransferGetPaymentReceiptUrl(id);
            const a = document.createElement("a");
            a.href = url;
            a.download = name;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
        } catch (error) {
            console.error("Failed to download receipt:", error);
            alert("Failed to download receipt.");
        }
    };

    if (loading && !detail) {
        return (
            <RouteGuard requiredRole="ADMIN">
                <DashboardLayout>
                    <div className="p-12 text-center text-txt-muted">Loading transfer…</div>
                </DashboardLayout>
            </RouteGuard>
        );
    }

    if (!detail) {
        return (
            <RouteGuard requiredRole="ADMIN">
                <DashboardLayout>
                    <div className="p-12 flex flex-col items-center gap-4">
                        <p className="text-txt-muted">Transfer not found.</p>
                        <Button variant="outline" onClick={() => router.push("/admin/transfers")}>
                            Back to monitor
                        </Button>
                    </div>
                </DashboardLayout>
            </RouteGuard>
        );
    }

    const st = detail.status as BackendTransferStatus;
    const paymentEvidenceRejected = detail.paymentEvidence?.status === "REJECTED";
    const activePaymentEvidence = paymentEvidenceRejected ? null : detail.paymentEvidence;
    const { label: statusLabel, tone: statusTone } = getTransferStatusUI(st);
    const history = detail.statusHistory || [];

    const getStatusDate = (status: string) => {
        const found = history.find((h) => h.toStatus === status);
        return found ? formatDateYYYYMMDD(found.createdAt, true) : null;
    };

    const workflowSteps: VerticalStatusTimelineItem[] = [
        { id: "draft", label: "Draft", timestamp: formatDateYYYYMMDD(detail.createdAt), tone: "success" as StatusTone },
        { id: "submitted", label: "Submitted", timestamp: formatDateYYYYMMDD(detail.createdAt, true), tone: "success" as StatusTone },
        {
            id: "invited",
            label: "Buyer Invited",
            timestamp: getStatusDate("DOCS_PENDING") || (detail.buyer ? "In Progress" : "Pending"),
            tone: (detail.buyer || st === "DOCS_PENDING" ? "success" : st === "KYC_READY" ? "info" : "neutral") as StatusTone,
        },
        {
            id: "compliance",
            label: "Under Compliance Review",
            timestamp:
                getStatusDate("KYC_READY") ||
                (st === "MANAGER_REVIEW" || st === "PRIORITY_WINDOW" ? "In Progress" : "Pending"),
            tone: (st !== "MANAGER_REVIEW" && st !== "PRIORITY_WINDOW" ? "success" : "info") as StatusTone,
        },
        {
            id: "approved",
            label: "Request Approved",
            timestamp: getStatusDate("PAYMENT_PENDING") || "Pending",
            tone:
                (st === "PAYMENT_PENDING" || st === "FINALIZING" || st === "COMPLETED" ? "success" : st === "DOCS_PENDING" ? "info" : "neutral") as StatusTone,
        },
        {
            id: "register",
            label: "Register Update",
            timestamp: getStatusDate("FINALIZING") || "Pending",
            tone: (st === "COMPLETED" ? "success" : st === "FINALIZING" ? "info" : "neutral") as StatusTone,
        },
        {
            id: "completed",
            label: "Completed",
            timestamp: getStatusDate("COMPLETED") || "Pending",
            tone: (st === "COMPLETED" ? "success" : "neutral") as StatusTone,
        },
    ];

    const auditTimeline: VerticalStatusTimelineItem[] = (detail.statusHistory ?? [])
        .map((h, i) => {
            const ui = getTransferStatusUI(h.toStatus as BackendTransferStatus);
            return {
                id: `h-${i}`,
                label: ui.label,
                timestamp: formatDateYYYYMMDD(h.createdAt, true),
                tone: "info" as StatusTone,
                note: h.notes ?? `Updated by System`,
            };
        })
        .reverse();

    const getNextAction = (status: BackendTransferStatus) => {
        switch (status) {
            case "MANAGER_REVIEW":
                return "Compliance Review";
            case "PRIORITY_WINDOW":
                return "Wait for ROFR Response";
            case "KYC_READY":
                return "Invite/Assign Buyer";
            case "DOCS_PENDING":
                return "Complete Documentation";
            case "PAYMENT_PENDING":
                return "Confirm Payment";
            case "FINALIZING":
                return "Finalize Register Update";
            case "COMPLETED":
                return "Case Closed";
            default:
                return "Review Case";
        }
    };

    const paymentBannerActions =
        workflowFlags.showPayment ? (
            <Button
                type="button"
                variant="primary"
                size="sm"
                className="rounded-lg"
                disabled={workflowBusy !== null}
                onClick={() => setPaymentModalOpen(true)}
            >
                Confirm payment
            </Button>
        ) : null;

    const registerBannerActions =
        workflowFlags.showFinalize ? (
            <Button
                type="button"
                variant="primary"
                size="sm"
                className="rounded-lg"
                disabled={workflowBusy !== null}
                onClick={() => setFinalizeModalOpen(true)}
            >
                Finalize transfer
            </Button>
        ) : null;

    const hasSecondaryAdminRow = workflowFlags.showAssign || workflowFlags.showDocs;

    return (
        <RouteGuard requiredRole="ADMIN">
            <DashboardLayout>
                <div className="flex w-full flex-col gap-8 px-4 pb-24 pt-4 md:px-8 md:pt-12">
                    <div className="flex flex-col gap-6">
                        <BackLinkButton href="/admin/transfers" label="Back to Transfer Queue" />

                        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
                            <div className="flex flex-col gap-2">
                                <div className="flex flex-wrap items-center gap-3">
                                    <h1 className="text-2xl font-bold tracking-tight text-white md:text-3xl">
                                        {detail.reference}
                                    </h1>
                                    <StatusPill label={statusLabel} tone={statusTone} />
                                </div>
                                <div className="flex gap-2">
                                    <div className="rounded border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] font-medium text-white/60">
                                        OpenReal Registered SPV
                                    </div>
                                    <div className="rounded border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] font-medium text-white/60">
                                        {detail.opportunity?.title}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                        <div className="lg:col-span-5">
                            <VerticalStatusTimeline
                                title="APPROVAL PROGRESS"
                                items={workflowSteps}
                                className="h-full border-white/10 bg-card"
                            />
                        </div>

                        <div className="lg:col-span-7">
                            <AdminTransferCaseSummary
                                caseId={detail.reference}
                                spv="OpenReal Registered SPV"
                                asset={detail.opportunity?.title || "Unknown Asset"}
                                seller={detail.seller?.fullName || "Not Assigned"}
                                quantity={num(detail.quantity).toLocaleString()}
                                price={formatCurrency(detail.proposedPrice || 0, detail.currency)}
                                totalAmount={formatCurrency(
                                    num(detail.quantity) * num(detail.proposedPrice),
                                    detail.currency,
                                )}
                                submitted={formatDateYYYYMMDD(detail.createdAt)}
                                dueDate={
                                    detail.status === "PRIORITY_WINDOW" && detail.priorityNotices?.[0]?.expiresAt
                                        ? formatDate(detail.priorityNotices[0].expiresAt)
                                        : "N/A"
                                }
                                nextAction={getNextAction(st)}
                                className="h-full"
                            />
                        </div>
                    </div>

                    {/* Buyer Payment Evidence Review Card */}
                    {st === "PAYMENT_PENDING" && (
                        <div className="rounded-2xl border border-white/10 bg-card p-6 space-y-6">
                            <div className="flex items-center justify-between border-b border-white/10 pb-4">
                                <h2 className="text-white font-semibold text-sm uppercase tracking-wider opacity-70">
                                    Buyer Payment Evidence Review
                                </h2>
                                <span className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${
                                    activePaymentEvidence
                                        ? "bg-green-500/10 text-green-400 border-green-500/20"
                                        : paymentEvidenceRejected
                                            ? "bg-red-500/10 text-red-400 border-red-500/20"
                                            : "bg-yellow-500/10 text-yellow-400 border-yellow-500/20"
                                }`}>
                                    {activePaymentEvidence ? "Awaiting Action" : paymentEvidenceRejected ? "Rejected — Awaiting Resubmission" : "Awaiting Buyer Submission"}
                                </span>
                            </div>

                            {activePaymentEvidence ? (
                                <div className="space-y-6">
                                    <div className="grid grid-cols-1 md:grid-cols-4 gap-6 bg-white/5 border border-white/10 rounded-xl p-5 text-sm text-white">
                                        <div className="flex flex-col gap-1">
                                            <span className="text-xs text-white/50 uppercase tracking-wider">Amount Paid</span>
                                            <span className="font-semibold text-lg text-white">
                                                {detail.currency} {Number(activePaymentEvidence.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                            </span>
                                        </div>
                                        <div className="flex flex-col gap-1">
                                            <span className="text-xs text-white/50 uppercase tracking-wider">Payment Date</span>
                                            <span className="font-medium">{formatDateYYYYMMDD(activePaymentEvidence.date)}</span>
                                        </div>
                                        <div className="flex flex-col gap-1">
                                            <span className="text-xs text-white/50 uppercase tracking-wider">Reference</span>
                                            <span className="font-medium font-mono">{activePaymentEvidence.reference}</span>
                                        </div>
                                        <div className="flex flex-col gap-1">
                                            <span className="text-xs text-white/50 uppercase tracking-wider">Payer Bank</span>
                                            <span className="font-medium">{activePaymentEvidence.payerBank}</span>
                                        </div>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-3">
                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            className="rounded-lg border-white/15"
                                            onClick={() => handleDownloadReceipt(activePaymentEvidence.fileName)}
                                        >
                                            Download Receipt ({activePaymentEvidence.fileName})
                                        </Button>

                                        <Button
                                            type="button"
                                            variant="primary"
                                            size="sm"
                                            className="rounded-lg"
                                            disabled={workflowBusy !== null}
                                            onClick={() => setPaymentModalOpen(true)}
                                        >
                                            Confirm Payment
                                        </Button>

                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="sm"
                                            className="rounded-lg border-red-500/30 text-red-400 hover:bg-red-500/10 hover:text-red-400"
                                            disabled={workflowBusy !== null}
                                            onClick={() => setRejectModalOpen(true)}
                                        >
                                            Reject Payment Evidence
                                        </Button>
                                    </div>
                                </div>
                            ) : (
                                <p className="text-sm text-white/50 leading-relaxed">
                                    {(detail.paymentEvidence?.rejectionReason || detail.rejectedReason)
                                        ? `You rejected the previous submission (Reason: ${detail.paymentEvidence?.rejectionReason || detail.rejectedReason}). Awaiting new submission from buyer.`
                                        : "The buyer has not submitted their wire transfer receipt yet. We will notify you here once it is uploaded."
                                    }
                                </p>
                            )}
                        </div>
                    )}

                    <div className="rounded-2xl border border-white/10 bg-card p-6">
                        <h2 className="mb-6 text-xs font-semibold uppercase tracking-wider text-white opacity-70">
                            Participants
                        </h2>
                        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                            {[
                                { role: "Seller", name: detail.seller?.fullName, email: detail.seller?.email },
                                {
                                    role: "Invited Buyer",
                                    name: invitedBuyer.name || invitedBuyer.email || "Not Assigned",
                                    email: invitedBuyer.email ?? undefined,
                                },
                                {
                                    role: "Selected Buyer",
                                    name: detail.buyer?.fullName || "Not Assigned",
                                    email: detail.buyer?.email,
                                },
                            ].map((p, idx) => (
                                <ParticipantCard key={idx} role={p.role} name={p.name} email={p.email} />
                            ))}
                        </div>
                    </div>

                    <AdminTransferPriorityNotices
                        notices={
                            detail.priorityNotices?.map((n) => ({
                                id: n.id,
                                status: n.status,
                                deadline: formatDateYYYYMMDD(n.expiresAt),
                                party: n.holder?.fullName || "N/A",
                                units: num(detail.quantity).toLocaleString(),
                            })) || []
                        }
                    />

                    <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-2">
                        <div className="rounded-2xl border border-white/10 bg-card p-6 flex flex-col">
                            <h2 className="mb-6 text-xs font-semibold uppercase tracking-wider text-white opacity-70">
                                Documents Checklist
                            </h2>
                            <div className="flex flex-col gap-1.5 flex-1">
                                {(detail.checklistItems ?? []).length === 0 ? (
                                    <div className="flex flex-1 items-center justify-center">
                                        <p className="text-center text-[12px] text-white/50">No checklist items.</p>
                                    </div>
                                ) : (
                                    (detail.checklistItems ?? []).map((item) => (
                                        <div
                                            key={item.id}
                                            className="group flex items-center justify-between rounded-2xl border border-white/10 bg-card px-4 py-2.5 transition-colors hover:bg-white/10"
                                        >
                                            <div className="flex items-center gap-4">
                                                <div className="flex items-center justify-center border-white/10 bg-card">
                                                    <Image
                                                        src="/assets/Investor-portal/trnsfer-hub/document.svg"
                                                        alt="Doc"
                                                        width={32}
                                                        height={32}
                                                        className="h-10 w-10"
                                                    />
                                                </div>
                                                <div className="flex flex-col">
                                                    <span className="text-[13px] font-bold text-white transition-colors group-hover:text-white">
                                                        {item.title}
                                                    </span>
                                                    <span className="text-[10px] font-medium text-white/40">
                                                        {item.updatedAt ? formatDateYYYYMMDD(item.updatedAt) : "—"}
                                                    </span>
                                                </div>
                                            </div>
                                            <ChevronRight className="h-4 w-4 text-white/20 transition-colors group-hover:text-white/40" />
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                        <VerticalStatusTimeline
                            title="AUDIT TIMELINE"
                            items={auditTimeline}
                            className="border-white/10 bg-card"
                            emptyMessage="No audit activity yet."
                        />
                    </div>

                    {hasSecondaryAdminRow ? (
                        <div className="rounded-2xl border border-border-subtle bg-card/40 p-4 md:p-5">
                            <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-white/80">
                                Tenant admin — next steps
                            </h2>
                            <div className="flex flex-wrap justify-end gap-2">
                                {workflowFlags.showAssign ? (
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        className="rounded-lg border-white/15"
                                        disabled={workflowBusy !== null}
                                        onClick={() => setAssignModalOpen(true)}
                                    >
                                        Assign buyer…
                                    </Button>
                                ) : null}
                                {workflowFlags.showDocs ? (
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        className="rounded-lg border-white/15"
                                        disabled={workflowBusy !== null}
                                        onClick={() => setDocsModalOpen(true)}
                                    >
                                        Mark documents complete…
                                    </Button>
                                ) : null}
                            </div>
                        </div>
                    ) : null}

                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        <AdminTransferStatusBanner
                            title="Payment Confirmation"
                            statusLabel={detail.paymentConfirmedAt ? "Confirmed" : "Pending"}
                            isCompleted={!!detail.paymentConfirmedAt}
                            actions={paymentBannerActions}
                        />
                        <AdminTransferStatusBanner
                            title="Register Update"
                            statusLabel={st === "COMPLETED" ? "Updated" : "Pending"}
                            isCompleted={st === "COMPLETED"}
                            actions={registerBannerActions}
                        />
                    </div>

                    <div className="space-y-8">
                        <SupportBanner onAction={() => {}} />
                    </div>
                </div>

                <FormModal
                    open={assignModalOpen}
                    title="Assign buyer"
                    description={`Select a verified user as buyer for ${detail.reference}.`}
                    onClose={() => {
                        if (workflowBusy === "assign") return;
                        setAssignModalOpen(false);
                    }}
                    footer={
                        <>
                            <Button
                                type="button"
                                variant="outline"
                                disabled={workflowBusy === "assign"}
                                onClick={() => setAssignModalOpen(false)}
                            >
                                Cancel
                            </Button>
                            <Button
                                type="button"
                                variant="primary"
                                loading={workflowBusy === "assign"}
                                disabled={!selectedBuyerId || workflowBusy === "assign"}
                                onClick={() => void handleAssignBuyer()}
                            >
                                Assign buyer
                            </Button>
                        </>
                    }
                >
                    <Input
                        label="Search users"
                        value={buyerSearch}
                        onChange={(e) => setBuyerSearch(e.target.value)}
                        placeholder="Name or email"
                    />
                    <Select
                        label="Buyer"
                        required
                        placeholder="Select buyer"
                        options={buyerSelectOptions}
                        value={selectedBuyerId}
                        onChange={setSelectedBuyerId}
                    />
                </FormModal>

                <FormModal
                    open={docsModalOpen}
                    title="Mark documents complete"
                    description="Confirm that required transfer documents are satisfied. This advances the case in the workflow."
                    onClose={() => {
                        if (workflowBusy === "docs") return;
                        setDocsModalOpen(false);
                    }}
                    footer={
                        <>
                            <Button
                                type="button"
                                variant="outline"
                                disabled={workflowBusy === "docs"}
                                onClick={() => setDocsModalOpen(false)}
                            >
                                Cancel
                            </Button>
                            <Button
                                type="button"
                                variant="primary"
                                loading={workflowBusy === "docs"}
                                disabled={workflowBusy === "docs"}
                                onClick={() => void handleDocsComplete()}
                            >
                                Mark complete
                            </Button>
                        </>
                    }
                />

                <FormModal
                    open={paymentModalOpen}
                    title="Confirm payment"
                    description="Record the payment reference from your finance rails. Optional notes are stored with the case."
                    onClose={() => {
                        if (workflowBusy === "payment") return;
                        setPaymentModalOpen(false);
                    }}
                    footer={
                        <>
                            <Button
                                type="button"
                                variant="outline"
                                disabled={workflowBusy === "payment"}
                                onClick={() => setPaymentModalOpen(false)}
                            >
                                Cancel
                            </Button>
                            <Button
                                type="button"
                                variant="primary"
                                loading={workflowBusy === "payment"}
                                disabled={!paymentReference.trim() || workflowBusy === "payment"}
                                onClick={() => void handleConfirmPayment()}
                            >
                                Confirm payment
                            </Button>
                        </>
                    }
                >
                    <Input
                        label="Payment reference"
                        required
                        value={paymentReference}
                        onChange={(e) => setPaymentReference(e.target.value)}
                        placeholder="e.g. wire confirmation ID"
                    />
                    <Input
                        label="Notes (optional)"
                        value={paymentNotes}
                        onChange={(e) => setPaymentNotes(e.target.value)}
                        placeholder="Internal notes"
                    />
                </FormModal>

                {/* Reject Payment Evidence Modal */}
                <FormModal
                    open={rejectModalOpen}
                    title="Reject payment evidence"
                    description="Provide the reason for rejecting the buyer's payment evidence. This will reset the payment step so they can upload correct evidence."
                    onClose={() => {
                        if (workflowBusy === "reject") return;
                        setRejectModalOpen(false);
                    }}
                    footer={
                        <>
                            <Button
                                type="button"
                                variant="outline"
                                disabled={workflowBusy === "reject"}
                                onClick={() => setRejectModalOpen(false)}
                            >
                                Cancel
                            </Button>
                            <Button
                                type="button"
                                variant="primary"
                                loading={workflowBusy === "reject"}
                                disabled={!rejectionReason.trim() || workflowBusy === "reject"}
                                onClick={() => void handleRejectPayment()}
                            >
                                Reject Submission
                            </Button>
                        </>
                    }
                >
                    <Input
                        label="Rejection Reason"
                        required
                        value={rejectionReason}
                        onChange={(e) => setRejectionReason(e.target.value)}
                        placeholder="e.g. Wire receipt is not readable or shows incorrect amount"
                    />
                </FormModal>

                <FormModal
                    open={finalizeModalOpen}
                    title="Finalize transfer"
                    description="This performs the irreversible registry mutation. Only continue when payment and documentation are fully verified."
                    onClose={() => {
                        if (workflowBusy === "finalize") return;
                        setFinalizeModalOpen(false);
                        setFinalizeAck(false);
                    }}
                    footer={
                        <>
                            <Button
                                type="button"
                                variant="outline"
                                disabled={workflowBusy === "finalize"}
                                onClick={() => {
                                    setFinalizeModalOpen(false);
                                    setFinalizeAck(false);
                                }}
                            >
                                Cancel
                            </Button>
                            <Button
                                type="button"
                                variant="primary"
                                loading={workflowBusy === "finalize"}
                                disabled={!finalizeAck || workflowBusy === "finalize"}
                                onClick={() => void handleFinalize()}
                            >
                                Finalize
                            </Button>
                        </>
                    }
                >
                    <label className="flex cursor-pointer items-start gap-3 text-sm text-white/90">
                        <input
                            type="checkbox"
                            className="mt-1 h-4 w-4 rounded border-white/20 bg-transparent"
                            checked={finalizeAck}
                            onChange={(e) => setFinalizeAck(e.target.checked)}
                        />
                        <span>
                            I understand this action is <span className="font-semibold text-error-base">irreversible</span>{" "}
                            and updates the ownership registry.
                        </span>
                    </label>
                </FormModal>
            </DashboardLayout>
        </RouteGuard>
    );
}
