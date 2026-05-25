"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { BackLinkButton } from "@/components/dashboard/back-link-button";
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { TransferActionItem } from "@/components/dashboard/transfer-action-item";
import { TransferDocumentCard } from "@/components/dashboard/transfer-document-card";
import { VerticalStatusTimeline } from "@/components/dashboard/vertical-status-timeline";
import { StatusPill } from "@/components/common/status-pill";
import { useAuth } from "@/components/auth/auth-provider";
import { formatDateYYYYMMDD } from "@/lib/utils/format";
import {
    fetchTransferDetail,
    uploadPaymentEvidenceFile,
    submitPaymentEvidence,
    getPaymentReceiptUrl
} from "@/lib/api/investor-transfers";
import type {
    BackendTransferCase,
    BackendTransferStatus,
    TransferStatus as UITransferStatus
} from "@/types/transfer-hub";

const BACKEND_STATUS_MAP: Record<BackendTransferStatus, UITransferStatus> = {
    DRAFT: "SUBMITTED",
    SUBMITTED: "SUBMITTED",
    RULES_CHECK: "UNDER_REVIEW",
    MANAGER_REVIEW: "UNDER_REVIEW",
    PRIORITY_WINDOW: "PRIORITY_WINDOW",
    ESCALATED: "UNDER_REVIEW",
    KYC_READY: "PENDING_VERIFICATION",
    BUYER_SELECTED: "PENDING_VERIFICATION",
    BUYER_VERIFICATION_PENDING: "PENDING_VERIFICATION",
    COMPLIANCE_REVIEW: "UNDER_REVIEW",
    DOCS_PENDING: "APPROVED",
    PAYMENT_PENDING: "APPROVED",
    PAYMENT_CONFIRMED: "APPROVED",
    REGISTER_UPDATE_IN_PROGRESS: "REGISTER_UPDATE",
    FINALIZING: "REGISTER_UPDATE",
    COMPLETED: "COMPLETED",
    REJECTED: "CANCELLED",
    EXPIRED: "CANCELLED",
    CANCELLED: "CANCELLED",
};

const STATUS_UI: Record<UITransferStatus, { label: string; tone: "success" | "warning" | "error" | "info" | "neutral" }> = {
    SUBMITTED: { label: "Submitted", tone: "info" },
    PRIORITY_WINDOW: { label: "Priority Window Open", tone: "warning" },
    UNDER_REVIEW: { label: "Under Compliance Review", tone: "info" },
    PENDING_VERIFICATION: { label: "Buyer or Seller Verification Pending", tone: "warning" },
    APPROVED: { label: "Request Approved", tone: "success" },
    REGISTER_UPDATE: { label: "Register Update In Progress", tone: "info" },
    COMPLETED: { label: "Completed", tone: "success" },
    CANCELLED: { label: "Cancelled", tone: "error" },
};

function getErrorMessage(error: unknown, fallback: string) {
    return error instanceof Error ? error.message : fallback;
}

const maskName = (name: string) => {
    if (!name) return "N/A";
    const parts = name.split(" ");
    return parts.map(p => {
        if (p.length <= 1) return p;
        return p[0] + "*".repeat(Math.min(p.length - 1, 3));
    }).join(" ");
};



export default function TransferDetailPage() {
    const { id } = useParams() as { id: string };
    const { user } = useAuth();
    const [transfer, setTransfer] = useState<BackendTransferCase | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    // Payment evidence form states
    const [amount, setAmount] = useState<string>("");
    const [date, setDate] = useState<string>("");
    const [reference, setReference] = useState<string>("");
    const [payerBank, setPayerBank] = useState<string>("");
    const [file, setFile] = useState<File | null>(null);
    const [uploading, setUploading] = useState<boolean>(false);
    const [uploadedFileKey, setUploadedFileKey] = useState<string>("");
    const [uploadedFileName, setUploadedFileName] = useState<string>("");
    const [submitting, setSubmitting] = useState<boolean>(false);
    const [errorMsg, setErrorMsg] = useState<string>("");
    const [successMsg, setSuccessMsg] = useState<string>("");

    useEffect(() => {
        async function loadDetail() {
            try {
                const data = await fetchTransferDetail(id);
                setTransfer(data);
                // Pre-fill amount if empty and available from holding/quantity
                if (data.proposedPrice && data.quantity) {
                    const total = Number(data.proposedPrice) * Number(data.quantity);
                    setAmount(total.toFixed(2));
                }
            } catch (error) {
                console.error("Failed to load transfer detail:", error);
            } finally {
                setIsLoading(false);
            }
        }
        loadDetail();
    }, [id]);

    if (isLoading) {
        return (
            <DashboardLayout>
                <div className="p-8 text-center text-txt-muted">Loading transfer details...</div>
            </DashboardLayout>
        );
    }

    if (!transfer) {
        return (
            <DashboardLayout>
                <div className="p-8 text-center text-txt-muted">Transfer not found.</div>
            </DashboardLayout>
        );
    }

    const currentUiStatus = BACKEND_STATUS_MAP[transfer.status];
    const statusConfig = STATUS_UI[currentUiStatus];

    const timelineItems = (transfer.statusHistory || []).map((step, index) => {
        const uiStatus = BACKEND_STATUS_MAP[step.toStatus];
        const config = STATUS_UI[uiStatus];
        return {
            id: `step-${index}`,
            label: config.label,
            tone: config.tone,
            timestamp: formatDateYYYYMMDD(step.createdAt, true),
            note: step.notes,
        };
    });

    const isSeller = user?.id === transfer.seller?.id;
    const isBuyer = user?.id === transfer.buyer?.id;
    const counterparty = isSeller ? transfer.buyer : transfer.seller;
    const paymentEvidenceRejected = transfer.paymentEvidence?.status === "REJECTED";
    const activePaymentEvidence = paymentEvidenceRejected ? null : transfer.paymentEvidence;
    const canSubmitPaymentEvidence = isBuyer && (!transfer.paymentEvidence || paymentEvidenceRejected);

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const selectedFile = e.target.files?.[0];
        if (!selectedFile) return;

        setErrorMsg("");
        setSuccessMsg("");

        if (selectedFile.size > 10 * 1024 * 1024) {
            setErrorMsg("File too large. Maximum size is 10MB.");
            return;
        }

        try {
            setUploading(true);
            const res = await uploadPaymentEvidenceFile(selectedFile, id);
            setUploadedFileKey(res.fileKey);
            setUploadedFileName(res.fileName);
            setFile(selectedFile);
            setSuccessMsg("Receipt uploaded successfully!");
        } catch (err: unknown) {
            setErrorMsg(getErrorMessage(err, "Failed to upload file."));
        } finally {
            setUploading(false);
        }
    };

    const handleSubmitEvidence = async (e: React.FormEvent) => {
        e.preventDefault();
        setErrorMsg("");
        setSuccessMsg("");

        if (!amount || Number(amount) <= 0) {
            setErrorMsg("Please enter a valid positive payment amount.");
            return;
        }
        if (!date) {
            setErrorMsg("Please select the payment date.");
            return;
        }
        if (!reference.trim()) {
            setErrorMsg("Please enter the wire transfer reference.");
            return;
        }
        if (!payerBank.trim()) {
            setErrorMsg("Please enter the payer bank name.");
            return;
        }
        if (!uploadedFileKey) {
            setErrorMsg("Please upload your wire receipt proof.");
            return;
        }

        try {
            setSubmitting(true);
            await submitPaymentEvidence(id, {
                amount: Number(amount),
                date,
                reference: reference.trim(),
                payerBank: payerBank.trim(),
                fileKey: uploadedFileKey,
                fileName: uploadedFileName,
            });
            setSuccessMsg("Payment evidence submitted successfully!");
            // Reload details
            const data = await fetchTransferDetail(id);
            setTransfer(data);
        } catch (err: unknown) {
            setErrorMsg(getErrorMessage(err, "Failed to submit payment evidence."));
        } finally {
            setSubmitting(false);
        }
    };

    const handleDownloadReceipt = async (name: string) => {
        try {
            const url = await getPaymentReceiptUrl(id);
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

    return (
        <DashboardLayout>
            <div className="px-4 md:px-8 py-8 md:py-12 w-full flex flex-col gap-8">
                <BackLinkButton href="/transfer-hub" label="Back to Transfer Hub" />

                <div className="flex flex-col gap-6">
                    <div className="flex flex-col gap-2">
                        <div className="flex items-center gap-3">
                            <h1 className="text-white text-3xl font-bold tracking-tight">{transfer.reference}</h1>
                            <StatusPill label={statusConfig.label} tone={statusConfig.tone} />
                        </div>
                        <p className="text-txt-muted text-sm">{transfer.opportunity?.title || transfer.opportunityTitle}</p>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                        <div className="lg:col-span-2 space-y-6">
                            <VerticalStatusTimeline title="Transfer Timeline" items={timelineItems} />

                            {/* Payment Evidence UI Flow */}
                            {transfer.status === "PAYMENT_PENDING" && (
                                <div className="rounded-2xl border border-border-subtle bg-card p-6 md:p-8 space-y-6">
                                    <div className="flex items-center justify-between border-b border-border-subtle pb-4">
                                        <h2 className="text-white font-semibold text-lg">Wire Transfer Payment Evidence</h2>
                                        {activePaymentEvidence && (
                                            <span className="text-xs font-semibold px-2.5 py-1 bg-green-500/10 text-green-400 border border-green-500/20 rounded-full">
                                                Awaiting Verification
                                            </span>
                                        )}
                                        {paymentEvidenceRejected && (
                                            <span className="text-xs font-semibold px-2.5 py-1 bg-red-500/10 text-red-400 border border-red-500/20 rounded-full">
                                                Rejected
                                            </span>
                                        )}
                                    </div>

                                    {/* Rejected Reason Alert */}
                                    {(transfer.rejectedReason || transfer.paymentEvidence?.rejectionReason) && paymentEvidenceRejected && (
                                        <div className="p-4 rounded-xl bg-error/10 border border-error/20 text-error text-sm">
                                            <strong>Previous Submission Rejected:</strong> {transfer.paymentEvidence?.rejectionReason || transfer.rejectedReason}
                                        </div>
                                    )}

                                    {/* Buyer Submission Form */}
                                    {canSubmitPaymentEvidence && (
                                        <form onSubmit={handleSubmitEvidence} className="space-y-4">
                                            <p className="text-sm text-txt-muted leading-relaxed">
                                                Your transfer documents have been verified. Please send a wire transfer matching the quantity details and submit your payment receipt below.
                                            </p>

                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                <div className="space-y-1.5">
                                                    <label className="text-xs font-medium text-txt-muted uppercase tracking-wider">Payment Amount ({transfer.currency})</label>
                                                    <input
                                                        type="number"
                                                        value={amount}
                                                        onChange={(e) => setAmount(e.target.value)}
                                                        className="w-full bg-input border border-border-subtle rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-primary transition"
                                                        placeholder="Enter amount paid"
                                                        required
                                                    />
                                                </div>

                                                <div className="space-y-1.5">
                                                    <label className="text-xs font-medium text-txt-muted uppercase tracking-wider">Payment Date</label>
                                                    <input
                                                        type="date"
                                                        value={date}
                                                        onChange={(e) => setDate(e.target.value)}
                                                        className="w-full bg-input border border-border-subtle rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-primary transition"
                                                        required
                                                    />
                                                </div>

                                                <div className="space-y-1.5">
                                                    <label className="text-xs font-medium text-txt-muted uppercase tracking-wider">Transaction Reference</label>
                                                    <input
                                                        type="text"
                                                        value={reference}
                                                        onChange={(e) => setReference(e.target.value)}
                                                        className="w-full bg-input border border-border-subtle rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-primary transition"
                                                        placeholder="e.g. Reference No / SWIFT Ref"
                                                        required
                                                    />
                                                </div>

                                                <div className="space-y-1.5">
                                                    <label className="text-xs font-medium text-txt-muted uppercase tracking-wider">Payer Bank Name</label>
                                                    <input
                                                        type="text"
                                                        value={payerBank}
                                                        onChange={(e) => setPayerBank(e.target.value)}
                                                        className="w-full bg-input border border-border-subtle rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-primary transition"
                                                        placeholder="e.g. JP Morgan Chase"
                                                        required
                                                    />
                                                </div>
                                            </div>

                                            <div className="space-y-1.5">
                                                <label className="text-xs font-medium text-txt-muted uppercase tracking-wider">Proof of Payment File (PDF, PNG, JPG)</label>
                                                <div className="border border-dashed border-border-subtle bg-input/40 rounded-xl p-6 flex flex-col items-center justify-center text-center gap-3">
                                                    {file ? (
                                                        <div className="flex flex-col items-center gap-1">
                                                            <div className="text-sm font-semibold text-white">{file.name}</div>
                                                            <div className="text-xs text-txt-muted">{(file.size / 1024 / 1024).toFixed(2)} MB</div>
                                                        </div>
                                                    ) : (
                                                        <div className="flex flex-col items-center gap-1">
                                                            <div className="text-sm font-medium text-white">Drag and drop or browse files</div>
                                                            <div className="text-xs text-txt-muted">Maximum file size 10MB. PDF, PNG, JPG are allowed.</div>
                                                        </div>
                                                    )}
                                                    <input
                                                        type="file"
                                                        accept="application/pdf,image/png,image/jpeg,image/jpg"
                                                        onChange={handleFileChange}
                                                        className="hidden"
                                                        id="payment-file-upload"
                                                        disabled={uploading}
                                                    />
                                                    <label
                                                        htmlFor="payment-file-upload"
                                                        className="px-4 py-2 bg-input border border-border-subtle rounded-lg text-xs font-semibold text-white cursor-pointer hover:bg-border-subtle transition"
                                                    >
                                                        {uploading ? "Uploading to S3..." : "Choose File"}
                                                    </label>
                                                </div>
                                            </div>

                                            {errorMsg && (
                                                <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-400 rounded-lg text-xs">
                                                    {errorMsg}
                                                </div>
                                            )}

                                            {successMsg && (
                                                <div className="p-3 bg-green-500/10 border border-green-500/20 text-green-400 rounded-lg text-xs">
                                                    {successMsg}
                                                </div>
                                            )}

                                            <button
                                                type="submit"
                                                disabled={submitting || uploading}
                                                className="w-full bg-primary hover:bg-primary-hover text-white text-sm font-bold py-3 rounded-xl transition flex items-center justify-center gap-2 disabled:opacity-50"
                                            >
                                                {submitting ? "Submitting..." : "Submit Payment Receipt"}
                                            </button>
                                        </form>
                                    )}

                                    {/* Awaiting Admin Review Screen (Both Counterparties) */}
                                    {activePaymentEvidence && (
                                        <div className="space-y-4">
                                            <p className="text-sm text-txt-muted leading-relaxed">
                                                {isBuyer
                                                    ? "Your payment evidence was successfully uploaded and is undergoing validation by the compliance administrator."
                                                    : "The buyer has uploaded their wire transfer proof of payment. It is currently under review by compliance."
                                                }
                                            </p>

                                            <div className="bg-input/30 border border-border-subtle rounded-xl p-5 grid grid-cols-1 md:grid-cols-2 gap-y-4 gap-x-6 text-sm">
                                                <div className="flex flex-col gap-0.5">
                                                    <span className="text-xs text-txt-muted uppercase tracking-wider">Amount Sent</span>
                                                    <span className="font-semibold text-white text-base">
                                                        {transfer.currency} {Number(activePaymentEvidence.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                                                    </span>
                                                </div>

                                                <div className="flex flex-col gap-0.5">
                                                    <span className="text-xs text-txt-muted uppercase tracking-wider">Payment Date</span>
                                                    <span className="font-semibold text-white">
                                                        {formatDateYYYYMMDD(activePaymentEvidence.date)}
                                                    </span>
                                                </div>

                                                <div className="flex flex-col gap-0.5">
                                                    <span className="text-xs text-txt-muted uppercase tracking-wider">Transaction Reference</span>
                                                    <span className="font-semibold text-white">{activePaymentEvidence.reference}</span>
                                                </div>

                                                <div className="flex flex-col gap-0.5">
                                                    <span className="text-xs text-txt-muted uppercase tracking-wider">Payer Bank</span>
                                                    <span className="font-semibold text-white">{activePaymentEvidence.payerBank}</span>
                                                </div>
                                            </div>

                                            <button
                                                onClick={() => handleDownloadReceipt(activePaymentEvidence.fileName)}
                                                className="w-full py-3 border border-border-subtle hover:bg-border-subtle rounded-xl font-semibold text-sm text-white transition flex items-center justify-center gap-2"
                                            >
                                                Download Wire Receipt Document ({activePaymentEvidence.fileName})
                                            </button>
                                        </div>
                                    )}

                                    {/* Seller Awaiting Payment message */}
                                    {!isBuyer && !activePaymentEvidence && (
                                        <div className="p-6 border border-dashed border-border-subtle rounded-xl text-center space-y-2">
                                            <div className="text-sm font-semibold text-white">Awaiting Buyer Wire Receipt</div>
                                            <p className="text-xs text-txt-muted max-w-md mx-auto">
                                                The documents have been approved. We are currently waiting for the buyer to upload their wire transfer receipt to verify the transaction funds.
                                            </p>
                                        </div>
                                    )}
                                </div>
                            )}

                            <div className="rounded-2xl border border-border-subtle bg-card p-6 md:p-8">
                                <h2 className="text-white font-semibold mb-6">Required Actions</h2>
                                <div className="space-y-4">
                                    {(!transfer.checklistItems || transfer.checklistItems.length === 0) ? (
                                        <p className="text-sm text-txt-muted text-center py-2">No required actions at this time.</p>
                                    ) : (
                                        transfer.checklistItems.map((item) => (
                                            <TransferActionItem
                                                key={item.id}
                                                title={item.title}
                                                type="PDF"
                                                status={transfer.status === "COMPLETED" ? "Reviewed" : item.status === "APPROVED" ? "Reviewed" : item.status === "REJECTED" ? "Rejected" : "Upload"}
                                                isCompleted={transfer.status === "COMPLETED" || item.status === "APPROVED"}
                                            />
                                        ))
                                    )}
                                </div>
                            </div>

                            <div className="rounded-2xl border border-border-subtle bg-card p-6 md:p-8">
                                <h2 className="text-white font-semibold mb-6">Documents</h2>
                                {(!transfer.documents || transfer.documents.length === 0) ? (
                                    <p className="text-sm text-txt-muted">No documents available.</p>
                                ) : (
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        {transfer.documents.map((doc) => (
                                            <TransferDocumentCard
                                                key={doc.id}
                                                title={doc.title}
                                                type={doc.category || "PDF"}
                                                status={doc.status || "Uploaded"}
                                            />
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="space-y-6">
                            <div className="rounded-2xl border border-border-subtle bg-card p-6 md:p-8">
                                <h2 className="text-white font-semibold mb-6">Counterparty</h2>
                                <div className="flex flex-col gap-1">
                                    <div className="text-lg font-bold text-white">
                                        {maskName(counterparty?.fullName || "J*** S***")}
                                    </div>
                                    <div className="text-sm text-txt-muted">{isSeller ? "Buyer" : "Seller"}</div>
                                </div>
                            </div>

                            <div className="rounded-2xl border border-border-subtle bg-card/40 p-6 md:p-8 border-dashed">
                                <p className="text-xs text-txt-muted leading-relaxed">
                                    OpenReal does not match buyers and sellers and does not execute trades. Ownership
                                    transfer completes only after required verification, approvals, and formal register
                                    update.
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </DashboardLayout>
    );
}
