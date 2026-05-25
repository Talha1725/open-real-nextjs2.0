"use client";

import { useEffect, useState, useCallback } from "react";
import Image from "next/image";
import { useParams, useRouter } from "next/navigation";
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { StatusPill } from "@/components/common/status-pill";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/components/ui/toast";
import { Input } from "@/components/ui/input";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
} from "@/components/ui/dialog";
import {
    ChevronRight,
    AlertCircle,
} from "lucide-react";
import {
    getIssuerTransferDetail,
    issuerApproveTransfer,
    issuerAssignBuyer,
    issuerInviteBuyer,
    issuerOpenPriorityWindow,
    issuerRelaunchPriorityNotices,
    issuerRequestDocuments,
    issuerApproveChecklistItem,
    issuerDocsComplete,
    issuerConfirmPayment,
    issuerFinalApproveRegistry,
    issuerFinalizeRegister,
    issuerRejectTransfer,
    issuerCancelTransfer,
    issuerConfirmBuyerKyc,
} from "@/lib/api/issuer";
import {
    BackendTransferCase,
    BackendTransferStatus,
    IssuerTransferChecklistItem,
    TransferStatusEntry,
} from "@/types/transfer-hub";
import { getTransferStatusUI } from "@/lib/utils/transfer-status";
import { cn } from "@/lib/utils";
import { VerticalStatusTimeline } from "@/components/dashboard/vertical-status-timeline";
import { BackLinkButton } from "@/components/dashboard/back-link-button";
import { formatDateYYYYMMDD } from "@/lib/utils/format";
import type { StatusTone } from "@/types/status-pill";
import { Section } from "@/components/dashboard/section";
import { SummaryItem } from "@/components/dashboard/summary-item";
import { ParticipantCard } from "@/components/dashboard/participant-card";
import { StatCard } from "@/components/dashboard/stat-card";
import { SupportBanner } from "@/components/dashboard/support-banner";
import { PriorityRightsView } from "@/components/issuer/priority-rights-view";
import { SelectBuyerModal } from "@/components/issuer/select-buyer-modal";
import {
    canIssuerApproveTransfer,
    canIssuerCancelCase,
    canIssuerConfirmBuyerKyc,
    canIssuerLaunchNotice,
    canIssuerMarkDocumentsComplete,
    canIssuerPriorityWindow,
    canIssuerRequestDocuments,
    canIssuerReviewPriorityResponses,
    canIssuerSelectOrInviteBuyer,
    canIssuerShowFinalizeRegisterAction,
    canIssuerTryConfirmPayment,
    formatTransferPartyName,
    issuerInitiationTypeLabel,
    isIssuerTransferTerminal,
} from "@/lib/utils/issuer-transfer-actions";


const ROADMAP_STEPS = [
    { key: "DRAFT", label: "Draft", tone: "info" as StatusTone },
    { key: "SUBMITTED", label: "Submitted", tone: "info" as StatusTone },
    { key: "RULES_CHECK", label: "Rules check", tone: "info" as StatusTone },
    { key: "MANAGER_REVIEW", label: "Manager review", tone: "info" as StatusTone },
    { key: "PRIORITY_WINDOW", label: "Priority window", tone: "info" as StatusTone },
    { key: "BUYER_SELECTED", label: "Buyer selected", tone: "info" as StatusTone },
    { key: "BUYER_VERIFICATION_PENDING", label: "Buyer verification", tone: "warning" as StatusTone },
    { key: "KYC_READY", label: "Buyer verified (KYC)", tone: "success" as StatusTone },
    { key: "COMPLIANCE_REVIEW", label: "Compliance review", tone: "info" as StatusTone },
    { key: "DOCS_PENDING", label: "Documents pending", tone: "warning" as StatusTone },
    { key: "PAYMENT_PENDING", label: "Payment pending", tone: "warning" as StatusTone },
    { key: "PAYMENT_CONFIRMED", label: "Payment confirmed", tone: "success" as StatusTone },
    { key: "REGISTER_UPDATE_IN_PROGRESS", label: "Register update", tone: "info" as StatusTone },
    { key: "COMPLETED", label: "Completed", tone: "success" as StatusTone },
];

const ROADMAP_ORDER = ROADMAP_STEPS.map((s) => s.key);

const MAP_BACKEND_TO_ROADMAP: Partial<Record<BackendTransferStatus, string>> = {
    DRAFT: "DRAFT",
    SUBMITTED: "SUBMITTED",
    RULES_CHECK: "RULES_CHECK",
    MANAGER_REVIEW: "MANAGER_REVIEW",
    PRIORITY_WINDOW: "PRIORITY_WINDOW",
    BUYER_SELECTED: "BUYER_SELECTED",
    BUYER_VERIFICATION_PENDING: "BUYER_VERIFICATION_PENDING",
    KYC_READY: "KYC_READY",
    COMPLIANCE_REVIEW: "COMPLIANCE_REVIEW",
    DOCS_PENDING: "DOCS_PENDING",
    PAYMENT_PENDING: "PAYMENT_PENDING",
    PAYMENT_CONFIRMED: "PAYMENT_CONFIRMED",
    REGISTER_UPDATE_IN_PROGRESS: "REGISTER_UPDATE_IN_PROGRESS",
    FINALIZING: "REGISTER_UPDATE_IN_PROGRESS",
    COMPLETED: "COMPLETED",
    ESCALATED: "MANAGER_REVIEW",
};


export default function TransferDetailPage() {
    const params = useParams();
    const router = useRouter();
    const { toast } = useToast();
    const [data, setData] = useState<BackendTransferCase | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isActionLoading, setIsActionLoading] = useState(false);
    const [activeModal, setActiveModal] = useState<
        "approve" | "complete" | "success" | "reject" | "payment" | "docs" | "cancel" | null
    >(null);
    const [successDialogCopy, setSuccessDialogCopy] = useState({
        title: "Action completed",
        description: "The transfer case was updated.",
    });
    const [cancelReason, setCancelReason] = useState("");
    const [isFinalizeConfirmed, setIsFinalizeConfirmed] = useState(false);
    const [showPriorityRights, setShowPriorityRights] = useState(false);
    const [showSelectBuyerModal, setShowSelectBuyerModal] = useState(false);
    const [rejectReason, setRejectReason] = useState("");
    const [paymentReference, setPaymentReference] = useState("");
    const [paymentNotes, setPaymentNotes] = useState("");
    const [docsItems, setDocsItems] = useState<Array<{ itemKey: string; title: string; required: boolean }>>([
        { itemKey: "proof_of_funds", title: "Proof of funds", required: true },
        { itemKey: "id_document", title: "ID document", required: true },
    ]);

    const fetchData = useCallback(async () => {
        try {
            setIsLoading(true);
            const res = await getIssuerTransferDetail(params.id as string);
            setData(res);
        } catch (error) {
            console.error("Failed to fetch transfer detail:", error);
        } finally {
            setIsLoading(false);
        }
    }, [params.id]);

    useEffect(() => {
        if (params.id) fetchData();
    }, [fetchData, params.id]);

    const handlePrimaryAction = async () => {
        if (!data) return;
        try {
            setIsActionLoading(true);
            // Keep UI stable but route to correct API based on status.
            if (data.status === "MANAGER_REVIEW") {
                await issuerApproveTransfer(data.id, false);
                setSuccessDialogCopy({
                    title: "Transfer approved",
                    description: "The case has advanced to the next stage in the registry workflow.",
                });
            } else if (data.status === "PAYMENT_CONFIRMED") {
                await issuerFinalApproveRegistry(data.id);
                setSuccessDialogCopy({
                    title: "Registry approval recorded",
                    description: "Final registry approval was recorded. Complete register update when ready.",
                });
            } else if (data.status === "REGISTER_UPDATE_IN_PROGRESS" || data.status === "FINALIZING") {
                await issuerFinalizeRegister(data.id);
                setSuccessDialogCopy({
                    title: "Register updated",
                    description: "Ownership register update was executed. Transfer is complete.",
                });
            } else {
                toast({
                    title: "Action not available",
                    description: `Primary approval action is not allowed in status "${data.status}".`,
                    variant: "warning",
                });
                setActiveModal(null);
                return;
            }
            await fetchData();
            setActiveModal("success");
        } catch (error: any) {
            console.error("Approval failed:", error);
            toast({
                title: "Action Failed",
                description: error?.message || "Failed to approve the transfer. Please try again.",
                variant: "error",
            });
            setActiveModal(null);
        } finally {
            setIsActionLoading(false);
        }
    };

    const maxRoadmapIndexFromHistory = (history: TransferStatusEntry[] | undefined): number => {
        if (!history?.length) return -1;
        let max = -1;
        for (const h of history) {
            const k = MAP_BACKEND_TO_ROADMAP[h.toStatus];
            if (!k) continue;
            const i = ROADMAP_ORDER.indexOf(k);
            if (i > max) max = i;
        }
        return max;
    };

    if (isLoading) {
        return (
            <DashboardLayout>
                <div className="flex items-center justify-center min-h-[60vh]">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-base" />
                </div>
            </DashboardLayout>
        );
    }

    if (!data) {
        return (
            <DashboardLayout>
                <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
                    <AlertCircle className="w-12 h-12 text-white/20" />
                    <p className="text-white/60">Transfer case not found or access denied.</p>
                    <Button variant="outline" onClick={() => router.back()} className="rounded-xl">Go Back</Button>
                </div>
            </DashboardLayout>
        );
    }

    const detailAny = data as BackendTransferCase & {
        dueAt?: string | null;
        nextAction?: string | null;
        checklistItems?: IssuerTransferChecklistItem[] | null;
        paymentConfirmedAt?: string | null;
        registryMutatedAt?: string | null;
        priorityWindowExpiresAt?: string | null;
        priorityState?: string | null;
        priorityNotices?: Array<{ id: string; status: string; expiresAt: string; holder?: { fullName?: string } | null; unitsRequested?: string | number }>;
    };

    const { label: statusLabel, tone: statusTone } = getTransferStatusUI(data.status);

    const noticeCount = detailAny.priorityNotices?.length ?? 0;
    const priorityStateEffective = data.priorityState ?? (detailAny.priorityState as BackendTransferCase["priorityState"] | undefined);
    const paymentConfirmed = !!(detailAny.paymentConfirmedAt || data.status === "PAYMENT_CONFIRMED");
    const spvLabel =
        data.spvName?.trim() || data.opportunity?.title || data.opportunityTitle || "—";
    const holdingUnitsLabel = data.holding?.units != null && data.holding.units !== "" ? String(data.holding.units) : "—";
    const sellerName = formatTransferPartyName(data.seller?.fullName, data.seller?.email);
    const buyerName = formatTransferPartyName(data.buyer?.fullName, data.buyer?.email, "Not Assigned");

    const roadmapKeyForStatus = MAP_BACKEND_TO_ROADMAP[data.status];
    const roadmapIdxFromStatus = roadmapKeyForStatus ? ROADMAP_ORDER.indexOf(roadmapKeyForStatus) : -1;
    const roadmapIdxFromHistory = maxRoadmapIndexFromHistory(data.statusHistory);
    const effectiveRoadmapIdx =
        roadmapIdxFromStatus >= 0 ? Math.max(roadmapIdxFromStatus, roadmapIdxFromHistory) : roadmapIdxFromHistory;

    const roadmapItems = ROADMAP_STEPS.map((step, index) => {
        const historyEntry = data.statusHistory?.find((h) => MAP_BACKEND_TO_ROADMAP[h.toStatus] === step.key);
        let timestamp = historyEntry ? formatDateYYYYMMDD(historyEntry.createdAt, true) : "";
        let isDone = false;

        if (step.key === "DRAFT") {
            timestamp = formatDateYYYYMMDD(data.createdAt, true);
            isDone = true;
        } else if (effectiveRoadmapIdx >= 0 && index <= effectiveRoadmapIdx) {
            isDone = true;
            timestamp = timestamp || (historyEntry ? formatDateYYYYMMDD(historyEntry.createdAt, true) : "");
        } else if (historyEntry) {
            isDone = true;
            timestamp = formatDateYYYYMMDD(historyEntry.createdAt, true);
        }

        if (step.key === "BUYER_SELECTED" && data.buyer && !isDone) {
            isDone = true;
            timestamp = timestamp || formatDateYYYYMMDD(data.updatedAt, true);
        }

        return {
            id: step.key,
            label: step.label,
            tone: isDone ? step.tone : ("neutral" as StatusTone),
            timestamp: isDone ? timestamp : "",
            note: isDone && step.key === "DRAFT" ? "Initial request created" : undefined,
        };
    });

    if (showPriorityRights) {
        return (
            <DashboardLayout>
                <PriorityRightsView
                    onBack={() => setShowPriorityRights(false)}
                    notices={(detailAny.priorityNotices as any[]) ?? []}
                    assetTitle={data.opportunity?.title || data.opportunityTitle || null}
                    pricePerShare={data.proposedPrice ?? null}
                    currency={data.currency ?? data.opportunity?.currency ?? null}
                    caseQuantity={data.quantity ?? null}
                    rofrWindowDays={data.opportunity?.rofrWindowDays ?? null}
                />
            </DashboardLayout>
        );
    }

    return (
        <DashboardLayout>
            <div className="px-4 md:px-8 py-6 w-full max-w-[1600px] mx-auto pb-20 flex flex-col gap-8">
                <div className="flex flex-col gap-6">
                    <BackLinkButton href="/issuer/transfer" label="Back to Transfer Queue" />

                    <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                        <div className="flex flex-col gap-4">
                            <div className="flex items-center gap-4">
                                <h1 className="text-3xl md:text-4xl font-bold text-white tracking-tight">
                                    {data.reference}
                                </h1>
                                <StatusPill label={statusLabel} tone={statusTone} />
                            </div>
                            <div className="flex flex-col">
                                <span className="text-xl font-semibold text-white/80">{data.opportunity?.title || data.opportunityTitle}</span>
                                <span className="text-sm text-white/40">{data.opportunity?.region || "Global Marketplace"}</span>
                            </div>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-4 p-5 rounded-2xl border border-white/10 mt-2 bg-card">
                        <div className="flex flex-wrap items-center gap-2">
                            <Button
                                onClick={async () => {
                                    if (!data?.id) return;
                                    try {
                                        setIsActionLoading(true);
                                        const alreadyOpen =
                                            data.status === "PRIORITY_WINDOW" ||
                                            String(detailAny.priorityState || "").toUpperCase() === "OPEN";
                                        if (!alreadyOpen) {
                                            await issuerOpenPriorityWindow(data.id);
                                            await fetchData();
                                            toast({
                                                title: "Priority window opened",
                                                description: "Priority process started.",
                                                variant: "success",
                                            });
                                        }
                                        setShowPriorityRights(true);
                                    } catch (error: any) {
                                        toast({ title: "Action failed", description: error?.message || "Unable to open priority window.", variant: "error" });
                                    } finally {
                                        setIsActionLoading(false);
                                    }
                                }}
                                variant="ghost"
                                disabled={isActionLoading || !canIssuerPriorityWindow(data.status)}
                                title={
                                    !canIssuerPriorityWindow(data.status)
                                        ? "Not available for completed or closed cases."
                                        : undefined
                                }
                                className="text-[12px] text-white hover:text-white bg-white/5 border border-[#4A7FC1]/50 h-10 rounded-xl px-5 font-semibold transition-all disabled:opacity-40"
                            >
                                {data.status === "PRIORITY_WINDOW" ||
                                String(detailAny.priorityState || "").toUpperCase() === "OPEN"
                                    ? "View Priority Window"
                                    : "Open Priority Window"}
                            </Button>
                            <Button
                                type="button"
                                variant="ghost"
                                disabled={
                                    isActionLoading ||
                                    !canIssuerReviewPriorityResponses(data.status, priorityStateEffective, noticeCount)
                                }
                                title={
                                    !canIssuerReviewPriorityResponses(data.status, priorityStateEffective, noticeCount)
                                        ? "Open a priority window or launch notices to review shareholder responses."
                                        : "Review priority notices and responses"
                                }
                                onClick={() => setShowPriorityRights(true)}
                                className="text-[12px] text-white hover:text-white bg-white/5 border border-[#4A7FC1]/50 h-10 rounded-xl px-5 font-semibold transition-all disabled:opacity-40"
                            >
                                Review Responses
                            </Button>
                            <Button
                                onClick={() => setShowSelectBuyerModal(true)}
                                variant="ghost"
                                disabled={isActionLoading || !canIssuerSelectOrInviteBuyer(data.status)}
                                title={
                                    !canIssuerSelectOrInviteBuyer(data.status)
                                        ? "Case is closed — buyer changes are not available."
                                        : data.initiationType === "KNOWN_BUYER"
                                          ? "Confirm or change the buyer of record for this case."
                                          : "Issuer-managed: assign or invite a buyer when ready."
                                }
                                className="text-[12px] text-white hover:text-white bg-white/5 border border-[#4A7FC1]/50 h-10 rounded-xl px-5 font-semibold transition-all disabled:opacity-40"
                            >
                                Select / Invite Buyer
                            </Button>
                            <Button
                                onClick={() => setActiveModal("docs")}
                                variant="ghost"
                                disabled={isActionLoading || !canIssuerRequestDocuments(data.status)}
                                title={
                                    !canIssuerRequestDocuments(data.status)
                                        ? "Not available for completed or closed cases."
                                        : undefined
                                }
                                className="text-[12px] text-white hover:text-white bg-white/5 border border-[#4A7FC1]/50 h-10 rounded-xl px-5 font-semibold transition-all disabled:opacity-40"
                            >
                                Request Documents
                            </Button>
                            <Button
                                onClick={() => {
                                    if (!canIssuerShowFinalizeRegisterAction(data.status)) {
                                        toast({
                                            variant: "info",
                                            title: "Not ready for register update",
                                            description:
                                                "Finalize register when payment is confirmed and the case is in the registry update stage.",
                                        });
                                        return;
                                    }
                                    setActiveModal("complete");
                                }}
                                variant="ghost"
                                disabled={isActionLoading || !canIssuerShowFinalizeRegisterAction(data.status)}
                                title={
                                    !canIssuerShowFinalizeRegisterAction(data.status)
                                        ? "Available when payment is confirmed and the register update step is active."
                                        : undefined
                                }
                                className="text-[12px] text-white hover:text-white bg-white/5 border border-[#4A7FC1]/50 h-10 rounded-xl px-5 font-semibold transition-all disabled:opacity-40"
                            >
                                Finalize Register
                            </Button>
                        </div>

                        <div className="ml-auto flex flex-wrap items-center gap-3">
                            <Button
                                variant="ghost"
                                className="text-[12px] text-white/80 hover:text-white bg-white/5 border border-white/15 h-11 rounded-xl px-5 font-semibold transition-all disabled:opacity-40"
                                disabled={isActionLoading || !canIssuerCancelCase(data.status)}
                                title={
                                    !canIssuerCancelCase(data.status)
                                        ? "Case is already closed."
                                        : "Withdraw this transfer case (registry remains source of truth for completed transfers)."
                                }
                                onClick={() => setActiveModal("cancel")}
                            >
                                Cancel Case
                            </Button>
                            <Button
                                variant="ghost"
                                className="text-[12px] text-[#E05454] hover:bg-[#E05454]/10 border border-[#E05454]/40 h-11 rounded-xl px-7 font-bold transition-all disabled:opacity-40"
                                disabled={isActionLoading || isIssuerTransferTerminal(data.status)}
                                title={isIssuerTransferTerminal(data.status) ? "Case is already closed." : undefined}
                                onClick={() => setActiveModal("reject")}
                            >
                                Reject Transfer
                            </Button>
                            <Button
                                onClick={() => setActiveModal("approve")}
                                className="text-[12px] bg-[#4A7FC1] hover:bg-[#4A7FC1]/90 text-white font-bold h-11 rounded-xl px-8 shadow-lg shadow-[#4A7FC1]/25 transition-all flex items-center justify-center min-w-[160px] disabled:opacity-40"
                                disabled={isActionLoading || !canIssuerApproveTransfer(data.status)}
                                title={
                                    !canIssuerApproveTransfer(data.status)
                                        ? "Case is closed — approval is not available."
                                        : undefined
                                }
                            >
                                Approve Transfer
                            </Button>
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6 items-stretch">
                    <VerticalStatusTimeline
                        title="APPROVAL PROGRESS"
                        items={roadmapItems}
                        className="bg-card border-white/10"
                    />

                    <Section title="CASE SUMMARY" className="h-full">
                        <div className="flex flex-col justify-between h-full">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <SummaryItem label="CASE ID" value={data.reference} />
                                <SummaryItem label="SPV / ASSET" value={spvLabel} />
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <SummaryItem
                                    label="TRANSFER TYPE"
                                    value={issuerInitiationTypeLabel(data.initiationType)}
                                />
                                <SummaryItem label="HOLDING (UNITS)" value={holdingUnitsLabel} />
                            </div>
                            <div className="w-full">
                                <SummaryItem label="ASSET DETAIL" value={data.opportunity?.title || data.opportunityTitle} />
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                                <SummaryItem label="SELLER" value={sellerName} />
                                <SummaryItem label="QUANTITY" value={data.quantity || "—"} />
                                <SummaryItem label="PROPOSED PRICE" value={`${data.currency || ""} ${data.proposedPrice || "—"}`} />
                                <SummaryItem label="SUBMITTED" value={new Date(data.createdAt).toISOString().split('T')[0]} />
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <SummaryItem label="DUE DATE" value={detailAny.dueAt ? formatDateYYYYMMDD(detailAny.dueAt) : "—"} />
                                <SummaryItem label="NEXT ACTION" value={detailAny.nextAction || "—"} />
                            </div>
                        </div>
                    </Section>
                </div>

                <div className="flex flex-col gap-6">
                    <Section title="Participants">
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            <ParticipantCard
                                role="Seller"
                                name={sellerName}
                                email={data.seller?.email}
                            />
                            <ParticipantCard
                                role="Buyer"
                                name={buyerName}
                                email={data.buyer?.email || "No buyer details yet"}
                            />
                        </div>
                        {canIssuerConfirmBuyerKyc(data.status, data.buyerVerificationState) ? (
                            <div className="mt-4 flex flex-wrap items-center gap-3">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    disabled={isActionLoading}
                                    className="rounded-xl"
                                    onClick={async () => {
                                        if (!data?.id) return;
                                        try {
                                            setIsActionLoading(true);
                                            await issuerConfirmBuyerKyc(data.id);
                                            await fetchData();
                                            toast({
                                                title: "Buyer verification recorded",
                                                description: "KYC/KYB confirmation was recorded for this case.",
                                                variant: "success",
                                            });
                                        } catch (error: any) {
                                            toast({
                                                title: "Action failed",
                                                description: error?.message || "Unable to confirm buyer verification.",
                                                variant: "error",
                                            });
                                        } finally {
                                            setIsActionLoading(false);
                                        }
                                    }}
                                >
                                    Confirm buyer KYC / KYB
                                </Button>
                                <span className="text-xs text-white/50">
                                    Use when the buyer has completed verification outside this screen.
                                </span>
                            </div>
                        ) : null}
                    </Section>

                    <Section title="Priority Notices" action={
                        <Button
                            size="sm"
                            disabled={isActionLoading || !canIssuerLaunchNotice(data.status)}
                            title={
                                !canIssuerLaunchNotice(data.status)
                                    ? "Not available for closed cases."
                                    : undefined
                            }
                            onClick={async () => {
                                if (!data?.id) return;
                                try {
                                    setIsActionLoading(true);
                                    await issuerRelaunchPriorityNotices(data.id, 7);
                                    await fetchData();
                                    toast({ title: "Notices launched", description: "Priority notices were (re)launched.", variant: "success" });
                                } catch (error: any) {
                                    toast({ title: "Action failed", description: error?.message || "Unable to launch notices.", variant: "error" });
                                } finally {
                                    setIsActionLoading(false);
                                }
                            }}
                            className="bg-[#4A7FC1] hover:bg-[#4A7FC1]/90 text-white rounded-lg h-10 px-6 text-[12px] font-bold disabled:opacity-40"
                        >
                            Launch Notice
                        </Button>
                    }>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                            {[
                                { title: "Status", value: String(detailAny.priorityState || "—") },
                                { title: "Response Deadline", value: detailAny.priorityWindowExpiresAt ? formatDateYYYYMMDD(detailAny.priorityWindowExpiresAt) : "—" },
                                { title: "Party", value: detailAny.priorityNotices?.[0]?.holder?.fullName || "—" },
                                { title: "Units Requested", value: String(detailAny.priorityNotices?.[0]?.unitsRequested ?? "—") }
                            ].map((stat, i) => (
                                <StatCard
                                    key={i}
                                    title={stat.title}
                                    value={stat.value}
                                    hideIcon
                                    titleClassName="text-[10px] text-white/40 uppercase font-bold tracking-widest pt-0"
                                    valueClassName="text-lg font-bold text-white pb-0"
                                    cardClassName="bg-card border-white/10 rounded-2xl"
                                    contentClassName="p-5"
                                />
                            ))}
                        </div>
                    </Section>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
                        <Section
                            title="Documents Checklist"
                            action={
                                canIssuerMarkDocumentsComplete(data.status) ? (
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        disabled={isActionLoading}
                                        className="rounded-lg h-10 px-4 text-[12px] font-bold"
                                        onClick={async () => {
                                            if (!data?.id) return;
                                            try {
                                                setIsActionLoading(true);
                                                await issuerDocsComplete(data.id);
                                                await fetchData();
                                                toast({
                                                    title: "Documents complete",
                                                    description: "Document stage was marked complete for this case.",
                                                    variant: "success",
                                                });
                                            } catch (error: any) {
                                                toast({
                                                    title: "Action failed",
                                                    description: error?.message || "Unable to mark documents complete.",
                                                    variant: "error",
                                                });
                                            } finally {
                                                setIsActionLoading(false);
                                            }
                                        }}
                                    >
                                        Mark documents complete
                                    </Button>
                                ) : undefined
                            }
                        >
                            {detailAny.checklistItems && detailAny.checklistItems.length > 0 ? (
                                <div className="flex flex-col gap-1.5">
                                    {detailAny.checklistItems.map((doc) => {
                                        const status = String(doc.status || "").toUpperCase();
                                        const isApproved = status === "APPROVED";
                                        const isPending = status === "PENDING";

                                        return (
                                            <div
                                                key={doc.id}
                                                className="flex items-center justify-between gap-3 py-2.5 px-4 rounded-2xl bg-card border border-white/10 hover:bg-white/10 transition-colors group"
                                            >
                                                <div className="flex items-center gap-4 min-w-0">
                                                    <div className=" bg-card flex items-center justify-center  border-white/10 shrink-0">
                                                        <Image
                                                            src="/assets/Investor-portal/trnsfer-hub/document.svg"
                                                            alt=""
                                                            width={32}
                                                            height={32}
                                                            className="w-10 h-10"
                                                        />
                                                    </div>
                                                    <div className="flex flex-col min-w-0">
                                                        <span className="text-[13px] font-bold text-white group-hover:text-white transition-colors truncate">
                                                            {doc.title}
                                                            {doc.required ? <span className="text-[#E05454] ml-1">*</span> : null}
                                                        </span>
                                                        <span className={cn(
                                                            "text-[10px] font-medium",
                                                            isApproved ? "text-success-base" : "text-white/40",
                                                        )}>
                                                            {doc.status}
                                                        </span>
                                                    </div>
                                                </div>

                                                {isPending ? (
                                                    <Button
                                                        size="sm"
                                                        variant="outline"
                                                        disabled={isActionLoading}
                                                        className="h-8 rounded-lg px-3 text-[11px] font-bold shrink-0"
                                                        onClick={async () => {
                                                            if (!data?.id) return;
                                                            try {
                                                                setIsActionLoading(true);
                                                                await issuerApproveChecklistItem(data.id, doc.id);
                                                                await fetchData();
                                                                toast({
                                                                    title: "Checklist item approved",
                                                                    description: `${doc.title} was approved.`,
                                                                    variant: "success",
                                                                });
                                                            } catch (error: unknown) {
                                                                toast({
                                                                    title: "Action failed",
                                                                    description: error instanceof Error ? error.message : "Unable to approve checklist item.",
                                                                    variant: "error",
                                                                });
                                                            } finally {
                                                                setIsActionLoading(false);
                                                            }
                                                        }}
                                                    >
                                                        Approve
                                                    </Button>
                                                ) : isApproved ? (
                                                    <span className="rounded-lg border border-success-base/40 bg-success-base/10 px-3 py-1.5 text-[11px] font-bold text-success-base shrink-0">
                                                        Approved
                                                    </span>
                                                ) : (
                                                    <ChevronRight className="w-4 h-4 text-white/20 group-hover:text-white/40 transition-colors shrink-0" />
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            ) : (
                                <p className="text-sm text-white/50 leading-relaxed">
                                    No checklist has been requested yet. Use “Request Documents” to generate required items.
                                </p>
                            )}
                        </Section>

                        <VerticalStatusTimeline
                            title="AUDIT TIMELINE"
                            items={[...(data.statusHistory ?? [])].reverse().map((entry, i) => {
                                const { label } = getTransferStatusUI(entry.toStatus as BackendTransferStatus);
                                return {
                                    id: `audit-${i}`,
                                    label: entry.notes || label,
                                    tone: "info" as StatusTone,
                                    timestamp: formatDateYYYYMMDD(entry.createdAt, true),
                                };
                            })}
                            emptyMessage="No audit activity yet."
                            className="bg-card border-white/10"
                        />
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
                        <Section title="Payment Confirmation" className="p-4 px-6" headerClassName="mb-0" action={
                            detailAny.paymentConfirmedAt || data.status === "PAYMENT_CONFIRMED" ? (
                                <div className="px-5 py-2 rounded-xl border border-success-base/40 bg-success-base/10 text-success-base text-[12px] font-bold">
                                    Confirmed
                                </div>
                            ) : (
                                <Button
                                    variant="ghost"
                                    disabled={isActionLoading || !canIssuerTryConfirmPayment(data.status, paymentConfirmed)}
                                    title={
                                        !canIssuerTryConfirmPayment(data.status, paymentConfirmed)
                                            ? paymentConfirmed
                                                ? "Payment already recorded."
                                                : "Case is closed — payment cannot be recorded."
                                            : undefined
                                    }
                                    onClick={() => setActiveModal("payment")}
                                    className="text-[12px] text-white hover:text-white bg-white/5 border border-[#4A7FC1]/50 h-11 rounded-xl px-7 font-bold transition-all disabled:opacity-40"
                                >
                                    Confirm payment
                                </Button>
                            )
                        }>
                            {null}
                        </Section>
                        <Section title="Register Update" className="p-4 px-6" headerClassName="mb-0" action={
                            <Button
                                variant="ghost"
                                disabled={isActionLoading || isIssuerTransferTerminal(data.status)}
                                title={
                                    !canIssuerShowFinalizeRegisterAction(data.status)
                                        ? "Run this when the case is ready for register update (after payment confirmation)."
                                        : undefined
                                }
                                onClick={() => {
                                    if (!canIssuerShowFinalizeRegisterAction(data.status)) {
                                        toast({
                                            variant: "info",
                                            title: "Not ready for register update",
                                            description:
                                                "Finalize when payment is confirmed and the workflow reaches the registry step.",
                                        });
                                        return;
                                    }
                                    setActiveModal("complete");
                                }}
                                className="text-[12px] text-white hover:text-white bg-white/5 border border-success-base/40 h-11 rounded-xl px-7 font-bold transition-all disabled:opacity-40"
                            >
                                Update ownership register
                            </Button>
                        }>
                            {null}
                        </Section>
                    </div>

                    <SupportBanner />
                </div>
            </div>

            <Dialog open={activeModal === "approve"} onOpenChange={(open) => !open && setActiveModal(null)}>
                <DialogContent aria-describedby={undefined} className="p-0 gap-0 sm:max-w-[500px] border-border-subtle bg-card rounded-2xl overflow-hidden shadow-lg [&>button]:top-5 [&>button]:right-5 [&>button]:w-9 [&>button]:h-9 [&>button]:bg-input-bg hover:[&>button]:bg-white/10 [&>button]:border [&>button]:border-border-subtle [&>button]:rounded-xl [&>button]:flex [&>button]:items-center [&>button]:justify-center">
                    <div className="p-6 border-b border-border-subtle">
                        <DialogTitle className="text-xl md:text-2xl font-bold text-foreground tracking-tight">Approve Transfer</DialogTitle>
                    </div>
                    
                    <div className="p-6 pb-5">
                        <div className="p-5 border border-border-subtle rounded-xl bg-input-bg flex flex-col gap-4">
                            <p className="text-[14px] text-txt-secondary leading-relaxed">
                                Confirm that compliance review has passed and the transfer is ready to finalize. This action cannot be undone.
                            </p>
                            <p className="text-[14px] text-txt-secondary leading-relaxed">
                                All compliance checks and buyer verification have been completed.
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center justify-end gap-3 p-6 pt-5 border-t border-border-subtle">
                        <Button 
                            variant="outline" 
                            onClick={() => setActiveModal(null)} 
                            className="h-11 rounded-xl px-6 font-semibold text-[14px]"
                        >
                            Cancel
                        </Button>
                        <Button
                            variant="primary"
                            onClick={() => setActiveModal("complete")}
                            className="h-11 rounded-xl px-6 font-semibold text-[14px]"
                        >
                            Approve Transfer
                        </Button>
                    </div>
                </DialogContent>
            </Dialog>

            <Dialog open={activeModal === "complete"} onOpenChange={(open) => {
                if (!open && !isActionLoading) {
                    setActiveModal(null);
                    setIsFinalizeConfirmed(false);
                }
            }}>
                <DialogContent aria-describedby={undefined} className="p-0 gap-0 sm:max-w-[540px] border-border-subtle bg-card rounded-2xl overflow-hidden shadow-lg [&>button]:top-5 [&>button]:right-5 [&>button]:w-9 [&>button]:h-9 [&>button]:bg-input-bg hover:[&>button]:bg-white/10 [&>button]:border [&>button]:border-border-subtle [&>button]:rounded-xl [&>button]:flex [&>button]:items-center [&>button]:justify-center">
                    <div className="p-6 border-b border-border-subtle">
                        <DialogTitle className="text-xl md:text-2xl font-bold text-foreground tracking-tight">Finalize Register Update</DialogTitle>
                    </div>
                    
                    <div className="p-6 flex flex-col gap-6">
                        <div className="p-6 border border-border-subtle rounded-[14px] bg-input-bg flex flex-col gap-8">
                            <p className="text-[14.5px] text-txt-secondary leading-relaxed">
                                Update the ownership register to reflect the completed transfer. This is the final step.
                            </p>
                            
                            <div className="flex justify-between px-2 sm:px-10">
                                <div className="flex flex-col gap-2 items-center">
                                    <span className="text-[13px] text-txt-muted">From</span>
                                    <span className="text-[15px] font-bold text-foreground">{sellerName}</span>
                                </div>
                                <div className="flex flex-col gap-2 items-center">
                                    <span className="text-[13px] text-txt-muted">To</span>
                                    <span className="text-[15px] font-bold text-foreground">{buyerName}</span>
                                </div>
                                <div className="flex flex-col gap-2 items-center">
                                    <span className="text-[13px] text-txt-muted">Units</span>
                                    <span className="text-[15px] font-bold text-foreground">{data.quantity || "—"}</span>
                                </div>
                            </div>
                        </div>

                        <Checkbox 
                            id="confirm-update"
                            label={<span className="text-[14.5px] text-txt-secondary ml-1">I confirm the ownership register should be updated to reflect this transfer.</span>}
                            checked={isFinalizeConfirmed}
                            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setIsFinalizeConfirmed(e.target.checked)}
                         />
                    </div>

                    <div className="flex items-center justify-end gap-3 p-6 pt-5 border-t border-border-subtle">
                        <Button 
                            variant="outline" 
                            disabled={isActionLoading}
                            onClick={() => {
                                setActiveModal(null);
                                setIsFinalizeConfirmed(false);
                            }} 
                            className="h-11 rounded-xl px-6 font-semibold text-[14px]"
                        >
                            Cancel
                        </Button>
                        <Button
                            variant="primary"
                            onClick={handlePrimaryAction}
                            disabled={isActionLoading || !isFinalizeConfirmed}
                            className="h-11 rounded-xl px-6 font-semibold text-[14px] flex items-center justify-center min-w-[170px] disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {isActionLoading ? (
                                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white" />
                            ) : (
                                "Complete Transfer"
                            )}
                        </Button>
                    </div>
                </DialogContent>
            </Dialog>

            <Dialog open={activeModal === "payment"} onOpenChange={(open) => !open && !isActionLoading && setActiveModal(null)}>
                <DialogContent aria-describedby={undefined} className="p-0 gap-0 sm:max-w-[540px] border-border-subtle bg-card rounded-2xl overflow-hidden shadow-lg [&>button]:top-5 [&>button]:right-5 [&>button]:w-9 [&>button]:h-9 [&>button]:bg-input-bg hover:[&>button]:bg-white/10 [&>button]:border [&>button]:border-border-subtle [&>button]:rounded-xl [&>button]:flex [&>button]:items-center [&>button]:justify-center">
                    <div className="p-6 border-b border-border-subtle">
                        <DialogTitle className="text-xl md:text-2xl font-bold text-foreground tracking-tight">Confirm payment</DialogTitle>
                        <DialogDescription className="text-sm text-txt-muted mt-2">
                            Record the payment reference for audit and registry workflow.
                        </DialogDescription>
                    </div>
                    <div className="p-6 flex flex-col gap-4">
                        <Input
                            label="Payment reference"
                            required
                            value={paymentReference}
                            onChange={(e) => setPaymentReference(e.target.value)}
                            placeholder="e.g. PAY-123"
                            className="bg-input-bg border-border-subtle hover:border-border-input-hover h-11 text-[14.5px] rounded-[10px] transition-all"
                        />
                        <Input
                            label="Notes (optional)"
                            value={paymentNotes}
                            onChange={(e) => setPaymentNotes(e.target.value)}
                            placeholder="Internal notes"
                            className="bg-input-bg border-border-subtle hover:border-border-input-hover h-11 text-[14.5px] rounded-[10px] transition-all"
                        />
                    </div>
                    <div className="flex items-center justify-end gap-3 p-6 pt-5 border-t border-border-subtle">
                        <Button variant="outline" disabled={isActionLoading} onClick={() => setActiveModal(null)} className="h-11 rounded-xl px-6 font-semibold text-[14px]">
                            Cancel
                        </Button>
                        <Button
                            variant="primary"
                            disabled={isActionLoading || !paymentReference.trim()}
                            loading={isActionLoading}
                            onClick={async () => {
                                if (!data?.id) return;
                                try {
                                    setIsActionLoading(true);
                                    await issuerConfirmPayment(data.id, { paymentReference: paymentReference.trim(), notes: paymentNotes.trim() || undefined });
                                    await fetchData();
                                    toast({ title: "Payment confirmed", description: "Payment reference recorded.", variant: "success" });
                                    setActiveModal(null);
                                    setPaymentReference("");
                                    setPaymentNotes("");
                                } catch (error: any) {
                                    toast({ title: "Action failed", description: error?.message || "Unable to confirm payment.", variant: "error" });
                                } finally {
                                    setIsActionLoading(false);
                                }
                            }}
                            className="h-11 rounded-xl px-6 font-semibold text-[14px]"
                        >
                            Confirm payment
                        </Button>
                    </div>
                </DialogContent>
            </Dialog>

            <Dialog open={activeModal === "reject"} onOpenChange={(open) => !open && !isActionLoading && setActiveModal(null)}>
                <DialogContent aria-describedby={undefined} className="p-0 gap-0 sm:max-w-[540px] border-border-subtle bg-card rounded-2xl overflow-hidden shadow-lg [&>button]:top-5 [&>button]:right-5 [&>button]:w-9 [&>button]:h-9 [&>button]:bg-input-bg hover:[&>button]:bg-white/10 [&>button]:border [&>button]:border-border-subtle [&>button]:rounded-xl [&>button]:flex [&>button]:items-center [&>button]:justify-center">
                    <div className="p-6 border-b border-border-subtle">
                        <DialogTitle className="text-xl md:text-2xl font-bold text-foreground tracking-tight">Reject transfer</DialogTitle>
                        <DialogDescription className="text-sm text-txt-muted mt-2">
                            Provide a reason for audit and notification.
                        </DialogDescription>
                    </div>
                    <div className="p-6">
                        <div className="flex flex-col gap-2">
                            <label className="text-[13.5px] font-bold text-foreground tracking-wide uppercase">
                                Reason <span className="text-error-base ml-1">*</span>
                            </label>
                            <textarea
                                value={rejectReason}
                                onChange={(e) => setRejectReason(e.target.value)}
                                className="w-full min-h-[120px] rounded-[10px] bg-input-bg border border-border-subtle p-4 text-sm text-foreground placeholder:text-txt-placeholder focus:outline-none focus:border-border-focus"
                                placeholder="Type reason"
                            />
                        </div>
                    </div>
                    <div className="flex items-center justify-end gap-3 p-6 pt-5 border-t border-border-subtle">
                        <Button variant="outline" disabled={isActionLoading} onClick={() => setActiveModal(null)} className="h-11 rounded-xl px-6 font-semibold text-[14px]">
                            Cancel
                        </Button>
                        <Button
                            variant="destructive"
                            disabled={isActionLoading || !rejectReason.trim()}
                            loading={isActionLoading}
                            onClick={async () => {
                                if (!data?.id) return;
                                try {
                                    setIsActionLoading(true);
                                    await issuerRejectTransfer(data.id, rejectReason.trim());
                                    await fetchData();
                                    toast({ title: "Transfer rejected", description: "Rejection recorded.", variant: "success" });
                                    setActiveModal(null);
                                    setRejectReason("");
                                } catch (error: any) {
                                    toast({ title: "Action failed", description: error?.message || "Unable to reject transfer.", variant: "error" });
                                } finally {
                                    setIsActionLoading(false);
                                }
                            }}
                            className="h-11 rounded-xl px-6 font-semibold text-[14px]"
                        >
                            Reject
                        </Button>
                    </div>
                </DialogContent>
            </Dialog>

            <Dialog open={activeModal === "docs"} onOpenChange={(open) => !open && !isActionLoading && setActiveModal(null)}>
                <DialogContent aria-describedby={undefined} className="p-0 gap-0 sm:max-w-[620px] border-border-subtle bg-card rounded-2xl overflow-hidden shadow-lg [&>button]:top-5 [&>button]:right-5 [&>button]:w-9 [&>button]:h-9 [&>button]:bg-input-bg hover:[&>button]:bg-white/10 [&>button]:border [&>button]:border-border-subtle [&>button]:rounded-xl [&>button]:flex [&>button]:items-center [&>button]:justify-center">
                    <div className="p-6 border-b border-border-subtle">
                        <DialogTitle className="text-xl md:text-2xl font-bold text-foreground tracking-tight">Request documents</DialogTitle>
                        <DialogDescription className="text-sm text-txt-muted mt-2">
                            Create checklist items the buyer must submit.
                        </DialogDescription>
                    </div>
                    <div className="p-6 flex flex-col gap-4">
                        {docsItems.map((it, idx) => (
                            <div key={`${it.itemKey}-${idx}`} className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                                <Input
                                    label="Key"
                                    value={it.itemKey}
                                    onChange={(e) => {
                                        const v = e.target.value;
                                        setDocsItems((cur) => cur.map((x, i) => (i === idx ? { ...x, itemKey: v } : x)));
                                    }}
                                    placeholder="e.g. proof_of_funds"
                                    className="bg-input-bg border-border-subtle hover:border-border-input-hover h-11 text-[14.5px] rounded-[10px] transition-all"
                                />
                                <Input
                                    label="Title"
                                    value={it.title}
                                    onChange={(e) => {
                                        const v = e.target.value;
                                        setDocsItems((cur) => cur.map((x, i) => (i === idx ? { ...x, title: v } : x)));
                                    }}
                                    placeholder="Proof of funds"
                                    className="bg-input-bg border-border-subtle hover:border-border-input-hover h-11 text-[14.5px] rounded-[10px] transition-all"
                                />
                                <div className="flex items-center gap-2 pb-2">
                                    <Checkbox
                                        id={`req-${idx}`}
                                        label={<span className="text-sm text-txt-secondary">Required</span>}
                                        checked={it.required}
                                        onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                                            const checked = e.target.checked;
                                            setDocsItems((cur) => cur.map((x, i) => (i === idx ? { ...x, required: checked } : x)));
                                        }}
                                    />
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        className="ml-auto text-xs text-txt-muted hover:text-foreground"
                                        onClick={() => setDocsItems((cur) => cur.filter((_, i) => i !== idx))}
                                    >
                                        Remove
                                    </Button>
                                </div>
                            </div>
                        ))}
                        <div className="flex justify-end">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setDocsItems((cur) => [...cur, { itemKey: "", title: "", required: true }])}
                                className="h-10 rounded-xl px-5 font-semibold text-[13px]"
                            >
                                Add item
                            </Button>
                        </div>
                    </div>
                    <div className="flex items-center justify-end gap-3 p-6 pt-5 border-t border-border-subtle">
                        <Button variant="outline" disabled={isActionLoading} onClick={() => setActiveModal(null)} className="h-11 rounded-xl px-6 font-semibold text-[14px]">
                            Cancel
                        </Button>
                        <Button
                            variant="primary"
                            disabled={
                                isActionLoading ||
                                docsItems.length === 0 ||
                                docsItems.some((x) => !x.itemKey.trim() || !x.title.trim())
                            }
                            loading={isActionLoading}
                            onClick={async () => {
                                if (!data?.id) return;
                                try {
                                    setIsActionLoading(true);
                                    await issuerRequestDocuments(
                                        data.id,
                                        docsItems.map((x) => ({ itemKey: x.itemKey.trim(), title: x.title.trim(), required: !!x.required })),
                                    );
                                    await fetchData();
                                    toast({ title: "Checklist requested", description: "Document checklist items created.", variant: "success" });
                                    setActiveModal(null);
                                } catch (error: any) {
                                    toast({ title: "Action failed", description: error?.message || "Unable to request documents.", variant: "error" });
                                } finally {
                                    setIsActionLoading(false);
                                }
                            }}
                            className="h-11 rounded-xl px-6 font-semibold text-[14px]"
                        >
                            Send request
                        </Button>
                    </div>
                </DialogContent>
            </Dialog>

            <Dialog open={activeModal === "success"} onOpenChange={(open) => !open && setActiveModal(null)}>
                <DialogContent aria-describedby={undefined} className="p-0 gap-0 sm:max-w-[480px] border-border-subtle bg-card rounded-2xl overflow-hidden shadow-lg [&>button]:hidden">
                    <div className="flex flex-col items-center justify-center pt-8 pb-6 px-6 gap-4 text-center">
                        <Image 
                            src="/assets/Investor-portal/accout-settings/created-success.png" 
                            alt="Success" 
                            width={64} 
                            height={64} 
                            className="w-14 h-14 object-contain mb-1"
                        />
                        <div className="flex flex-col gap-2.5">
                            <h3 className="text-xl md:text-2xl font-bold text-foreground tracking-tight">{successDialogCopy.title}</h3>
                            <p className="text-[14.5px] text-txt-secondary">{successDialogCopy.description}</p>
                        </div>
                    </div>
                    
                    <div className="flex flex-col items-center justify-center p-5 border-t border-border-subtle">
                        <Button
                            variant="outline"
                            onClick={() => setActiveModal(null)}
                            className="h-11 rounded-xl px-10 font-semibold text-[14px] border-primary-base/50 hover:bg-primary-base/10"
                        >
                            Back to Transfer
                        </Button>
                    </div>
                </DialogContent>
            </Dialog>

            <Dialog open={activeModal === "cancel"} onOpenChange={(open) => !open && !isActionLoading && setActiveModal(null)}>
                <DialogContent aria-describedby={undefined} className="p-0 gap-0 sm:max-w-[540px] border-border-subtle bg-card rounded-2xl overflow-hidden shadow-lg [&>button]:top-5 [&>button]:right-5 [&>button]:w-9 [&>button]:h-9 [&>button]:bg-input-bg hover:[&>button]:bg-white/10 [&>button]:border [&>button]:border-border-subtle [&>button]:rounded-xl [&>button]:flex [&>button]:items-center [&>button]:justify-center">
                    <div className="p-6 border-b border-border-subtle">
                        <DialogTitle className="text-xl md:text-2xl font-bold text-foreground tracking-tight">Cancel transfer case</DialogTitle>
                        <DialogDescription className="text-sm text-txt-muted mt-2">
                            Withdraw this case from the active workflow. The legal register remains the source of truth for settled positions.
                        </DialogDescription>
                    </div>
                    <div className="p-6">
                        <div className="flex flex-col gap-2">
                            <label className="text-[13.5px] font-bold text-foreground tracking-wide uppercase">
                                Reason <span className="text-error-base ml-1">*</span>
                            </label>
                            <textarea
                                value={cancelReason}
                                onChange={(e) => setCancelReason(e.target.value)}
                                className="w-full min-h-[120px] rounded-[10px] bg-input-bg border border-border-subtle p-4 text-sm text-foreground placeholder:text-txt-placeholder focus:outline-none focus:border-border-focus"
                                placeholder="Reason for cancellation (audit trail)"
                            />
                        </div>
                    </div>
                    <div className="flex items-center justify-end gap-3 p-6 pt-5 border-t border-border-subtle">
                        <Button
                            variant="outline"
                            disabled={isActionLoading}
                            onClick={() => {
                                setActiveModal(null);
                                setCancelReason("");
                            }}
                            className="h-11 rounded-xl px-6 font-semibold text-[14px]"
                        >
                            Back
                        </Button>
                        <Button
                            variant="destructive"
                            disabled={isActionLoading || !cancelReason.trim()}
                            loading={isActionLoading}
                            onClick={async () => {
                                if (!data?.id) return;
                                try {
                                    setIsActionLoading(true);
                                    await issuerCancelTransfer(data.id, cancelReason.trim());
                                    await fetchData();
                                    toast({
                                        title: "Case cancelled",
                                        description: "The transfer case was withdrawn.",
                                        variant: "success",
                                    });
                                    setActiveModal(null);
                                    setCancelReason("");
                                } catch (error: any) {
                                    toast({
                                        title: "Action failed",
                                        description: error?.message || "Unable to cancel case.",
                                        variant: "error",
                                    });
                                } finally {
                                    setIsActionLoading(false);
                                }
                            }}
                            className="h-11 rounded-xl px-6 font-semibold text-[14px]"
                        >
                            Cancel case
                        </Button>
                    </div>
                </DialogContent>
            </Dialog>

            <SelectBuyerModal 
                open={showSelectBuyerModal} 
                onClose={() => setShowSelectBuyerModal(false)} 
                onAssignBuyer={async (buyerId) => {
                    if (!data?.id) return;
                    try {
                        setIsActionLoading(true);
                        await issuerAssignBuyer(data.id, buyerId);
                        await fetchData();
                        toast({ title: "Buyer assigned", description: "Buyer was attached to this transfer case.", variant: "success" });
                        setShowSelectBuyerModal(false);
                    } catch (error: any) {
                        toast({ title: "Assign failed", description: error?.message || "Unable to assign buyer.", variant: "error" });
                    } finally {
                        setIsActionLoading(false);
                    }
                }}
                onInviteBuyer={async (payload) => {
                    if (!data?.id) return;
                    try {
                        setIsActionLoading(true);
                        const res = await issuerInviteBuyer(data.id, payload);
                        toast({
                            title: "Invitation sent",
                            description: res?.acceptToken ? `Test token: ${res.acceptToken}` : "Buyer invitation was created.",
                            variant: "success",
                        });
                        await fetchData();
                        setShowSelectBuyerModal(false);
                    } catch (error: any) {
                        toast({ title: "Invite failed", description: error?.message || "Unable to invite buyer.", variant: "error" });
                    } finally {
                        setIsActionLoading(false);
                    }
                }}
            />
        </DashboardLayout>
    );
}
