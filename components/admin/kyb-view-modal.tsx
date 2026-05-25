"use client";

import { useState } from "react";
import { DocumentPreviewModal } from "@/components/common/document-preview-modal";
import { StatusPill } from "@/components/common/status-pill";
import { Button } from "@/components/ui/button";
import { formatDate, formatEnumLabel, formatFileNameFromPath } from "@/lib/utils/format";
import type { BackendKybStatus, KybViewModalProps } from "@/types/admin";
import type { StatusTone } from "@/types/status-pill";
import { Check, Eye, X } from "lucide-react";

function getStatusTone(status: BackendKybStatus): StatusTone {
    if (status === "SUBMITTED" || status === "UNDER_REVIEW") return "warning";
    if (status === "APPROVED") return "success";
    if (status === "REJECTED") return "error";
    return "info";
}

export function KybViewModal({
    open,
    onClose,
    detailLoading,
    detailError,
    kybDetail,
    decisionComment,
    onDecisionCommentChange,
    onReject,
    onApprove,
    actionLoading,
}: KybViewModalProps) {
    const [previewOpen, setPreviewOpen] = useState(false);
    const [previewFileUrl, setPreviewFileUrl] = useState<string | null>(null);
    const [previewTitle, setPreviewTitle] = useState<string | undefined>(undefined);

    const handleOpenDocumentPreview = (fileKey: string, url: string | null) => {
        if (!url) return;
        setPreviewTitle(formatFileNameFromPath(fileKey));
        setPreviewFileUrl(url);
        setPreviewOpen(true);
    };

    if (!open) return null;

    const actionDisabled = detailLoading || Boolean(detailError) || !kybDetail;

    return (
        <div
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[1px] flex items-center justify-center p-4"
            onClick={onClose}
            role="presentation"
        >
            <div
                className="w-full max-w-[860px] rounded-2xl border border-border-subtle bg-card p-4 md:p-5 shadow-2xl"
                onClick={(event) => event.stopPropagation()}
                role="dialog"
                aria-modal="true"
                aria-label="KYB View"
            >
                <div className="flex items-start justify-between gap-3 mb-3">
                    <h2 className="text-2xl font-semibold text-white">KYB View</h2>
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={onClose}
                        className="h-7 w-7 rounded-md bg-white/5 hover:bg-white/10"
                    >
                        <X size={14} />
                    </Button>
                </div>

                {detailLoading ? (
                    <p className="text-sm text-txt-muted">Loading KYB detail...</p>
                ) : detailError ? (
                    <p className="text-sm text-error-base">{detailError}</p>
                ) : kybDetail ? (
                    <div className="space-y-3">
                        <div className="rounded-lg border border-border-subtle bg-card/40 p-3">
                            <StatusPill label={formatEnumLabel(kybDetail.status)} tone={getStatusTone(kybDetail.status)} />
                            <p className="mt-2 text-sm font-semibold text-white">{kybDetail.issuerOrg.name}</p>
                            <p className="text-[10px] text-txt-muted">
                                SPV | {kybDetail.issuerOrg.countryOfIncorporation || "Cayman Islands"} | Submitted {formatDate(kybDetail.createdAt)}
                            </p>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <div className="rounded-lg border border-border-subtle bg-card/40 p-3">
                                <p className="text-xs font-semibold text-white mb-2">Documents</p>
                                {kybDetail.documents.length === 0 ? (
                                    <p className="text-xs text-txt-muted">No documents provided.</p>
                                ) : (
                                    <div className="space-y-1.5">
                                        {kybDetail.documents.map((document) => (
                                            <div key={document.fileKey} className="flex items-center justify-between rounded-md border border-white/10 px-2.5 py-2">
                                                <div className="flex items-center gap-2">
                                                    <span className="inline-flex h-5 w-5 items-center justify-center rounded border border-white/15 bg-white/5 text-[10px] text-txt-muted">[]</span>
                                                    <div>
                                                        <p className="text-xs text-white">{formatFileNameFromPath(document.fileKey)}</p>
                                                        <p className="text-[10px] text-txt-muted">PDF</p>
                                                    </div>
                                                </div>
                                                {document.url ? (
                                                    <button
                                                        type="button"
                                                        onClick={() => handleOpenDocumentPreview(document.fileKey, document.url)}
                                                        className="inline-flex h-6 w-6 items-center justify-center rounded bg-white/5 text-txt-muted hover:text-white"
                                                    >
                                                        <Eye size={12} />
                                                    </button>
                                                ) : (
                                                    <span className="inline-flex h-6 w-6 items-center justify-center rounded bg-white/5 text-txt-muted">
                                                        <Eye size={12} />
                                                    </span>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            <div className="flex flex-col gap-3">
                                <div className="rounded-lg border border-border-subtle bg-card/40 p-3">
                                    <p className="text-xs font-semibold text-white mb-2">Compliance Checklist</p>
                                    <ul className="grid grid-cols-1 gap-1.5">
                                        <li className="inline-flex items-center gap-1.5 text-[10px] text-txt-secondary">
                                            <Check size={10} className="text-white" />
                                            AML Policy
                                        </li>
                                        <li className="inline-flex items-center gap-1.5 text-[10px] text-txt-secondary">
                                            <Check size={10} className="text-white" />
                                            Director Verification
                                        </li>
                                        <li className="inline-flex items-center gap-1.5 text-[10px] text-txt-secondary">
                                            <Check size={10} className="text-white" />
                                            UBO Declaration
                                        </li>
                                    </ul>
                                </div>

                                <div className="rounded-lg border border-border-subtle bg-card/40 p-3">
                                    <p className="text-xs font-semibold text-white mb-2">Ownership & Control</p>
                                    <p className="text-[10px] text-txt-secondary">Held by {kybDetail.issuerOrg.name} (100%)</p>
                                </div>
                            </div>
                        </div>

                        <div className="rounded-lg border border-border-subtle bg-card/40 p-3">
                            <p className="text-xs uppercase tracking-wide text-txt-muted mb-2">Decision</p>
                            <textarea
                                value={decisionComment}
                                onChange={(event) => onDecisionCommentChange(event.target.value)}
                                placeholder="Comments"
                                className="w-full min-h-[64px] rounded-lg border border-white/15 bg-input-bg p-3 text-xs text-white placeholder:text-txt-muted outline-none focus:border-border-focus"
                            />
                        </div>

                        <div className="flex items-center justify-end gap-2 pt-1">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={onReject}
                                loading={actionLoading === "reject"}
                                disabled={actionDisabled}
                                className="h-8 rounded-md border-error-base/40 px-3 text-xs text-error-base hover:bg-error-base/10"
                            >
                                Reject
                            </Button>
                            <Button
                                type="button"
                                variant="primary"
                                onClick={onApprove}
                                loading={actionLoading === "approve"}
                                disabled={actionDisabled}
                                className="h-8 rounded-md px-3 text-xs"
                            >
                                Approve
                            </Button>
                        </div>
                    </div>
                ) : (
                    <p className="text-sm text-txt-muted">No KYB detail available.</p>
                )}
            </div>

            <DocumentPreviewModal
                open={previewOpen}
                onOpenChange={(nextOpen) => {
                    setPreviewOpen(nextOpen);
                    if (!nextOpen) {
                        setPreviewFileUrl(null);
                        setPreviewTitle(undefined);
                    }
                }}
                documentTitle={previewTitle}
                fileUrlOverride={previewFileUrl}
            />
        </div>
    );
}
