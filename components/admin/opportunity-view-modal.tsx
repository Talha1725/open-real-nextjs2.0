"use client";

import Image from "next/image";
import { Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormModal } from "@/components/ui/form-modal";
import { StatusPill } from "@/components/common/status-pill";
import { dataCenter, highway, solarFarm, techInfra } from "@/public/assets/opportunities";
import { formatCurrency, formatDate, formatEnumLabel, richTextToPlain, toText } from "@/lib/utils/format";
import { isRemoteImageSrc, resolveOpportunityImageSrc } from "@/lib/utils/media";
import type { OpportunityReviewStatus, OpportunityViewModalProps } from "@/types/admin";
import type { StatusTone } from "@/types/status-pill";

const IMAGE_SET = [highway, solarFarm, dataCenter, techInfra, highway];

function getStatusTone(status: OpportunityReviewStatus): StatusTone {
    if (status === "APPROVED" || status === "LIVE" || status === "CLOSED") return "success";
    if (status === "SUBMITTED" || status === "UNDER_REVIEW" || status === "CHANGES_REQUESTED") return "warning";
    return "error";
}

function getStatusLabel(status: OpportunityReviewStatus): string {
    if (status === "UNDER_REVIEW") return "Under Review";
    if (status === "LIVE") return "Approved";
    if (status === "CHANGES_REQUESTED") return "Changes Requested";
    return status.charAt(0) + status.slice(1).toLowerCase();
}

function getTargetReturn(assetClass: string): string {
    if (assetClass.toLowerCase().includes("real estate")) return "8-12%";
    if (assetClass.toLowerCase().includes("fixed")) return "6-9%";
    return "7-11%";
}

export function OpportunityViewModal({
    open,
    row,
    detail,
    detailLoading,
    detailError,
    decisionComment,
    onDecisionCommentChange,
    onClose,
    onApprove,
    onReject,
    onRequestChanges,
}: OpportunityViewModalProps) {
    const resolvedTitle = detail?.title || row?.title || "Opportunity";
    const resolvedAssetClass = detail?.assetClass || row?.assetClass || "Asset";
    const resolvedIssuer = detail?.issuerOrg?.name || row?.issuer || "Issuer";
    const resolvedSummary = toText(
        richTextToPlain(detail?.summary),
        "A prime commercial real estate opportunity in a rapidly growing metro area. This investment provides exposure to a diversified portfolio with long-term lease agreements.",
    );
    const resolvedThesis = toText(
        richTextToPlain(detail?.investmentThesis),
        "The downtown commercial real estate market continues to demonstrate resilience with strong tenant demand and limited new supply. This investment capitalizes on the structural shift toward mixed-use developments in urban centers.",
    );
    const resolvedWhatBuying = toText(richTextToPlain(detail?.whatYouAreBuying), "");
    const resolvedRisks = toText(richTextToPlain(detail?.risks), "");
    const resolvedFees = toText(richTextToPlain(detail?.feesAndConflicts), "");
    const resolvedHero = resolveOpportunityImageSrc(detail?.heroImageUrl, IMAGE_SET[0]);
    const resolvedSubmittedAt = detail?.submittedAt || row?.submittedAt;
    const documents = detail?.documents ?? [];
    const timelineItems = (detail?.statusTimeline ?? [])
        .map((item) => {
            const dateTime = item.timestamp
                ? item.timestamp
                : item.date
                    ? `${item.date}${item.time ? ` ${item.time}` : ""}`
                    : "";
            return {
                label: item.label,
                dateTime,
                tone: item.tone,
            };
        })
        .filter((item) => item.label && item.dateTime);

    return (
        <FormModal
            open={open}
            title="Opportunity View"
            onClose={onClose}
            contentClassName="max-w-[980px] p-4 md:p-5 !bg-[#3b3d42]"
            footer={(
                <div className="w-full flex flex-wrap items-center justify-between gap-3">
                    <Button
                        type="button"
                        variant="outline"
                        className="h-9 rounded-lg border-primary-base/60 px-4 text-primary-base hover:bg-primary-base/10"
                        onClick={onRequestChanges}
                    >
                        Request Changes
                    </Button>
                    <div className="flex items-center gap-3">
                        <Button
                            type="button"
                            variant="outline"
                            className="h-9 rounded-lg border-error-base/60 px-4 text-error-base hover:bg-error-base/10"
                            onClick={onReject}
                        >
                            Reject
                        </Button>
                        <Button
                            type="button"
                            variant="primary"
                            className="h-9 rounded-lg px-4"
                            onClick={onApprove}
                        >
                            Approve
                        </Button>
                    </div>
                </div>
            )}
        >
            {row ? (
                <div className="flex flex-col gap-3">
                    <div className="grid grid-cols-1 md:grid-cols-[2fr_1fr] gap-3">
                        <div className="relative h-[180px] rounded-xl overflow-hidden border border-white/10">
                            <Image
                                src={resolvedHero}
                                alt={resolvedTitle}
                                fill
                                unoptimized={isRemoteImageSrc(resolvedHero)}
                                className="object-cover"
                            />
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                            {IMAGE_SET.slice(1).map((src, index) => (
                                <div key={`${index}`} className="relative h-[84px] rounded-xl overflow-hidden border border-white/10">
                                    <Image src={src} alt={`${resolvedTitle} thumbnail ${index + 1}`} fill className="object-cover" />
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-[2fr_1fr] gap-3">
                        <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3">
                            <StatusPill label={getStatusLabel(row.status)} tone={getStatusTone(row.status)} />
                            <p className="mt-2 text-lg font-semibold text-white">{resolvedTitle}</p>
                            <p className="mt-1 text-xs text-white/65">
                                {formatEnumLabel(resolvedAssetClass)} • {resolvedIssuer}
                                {resolvedSubmittedAt ? ` • Submitted ${formatDate(resolvedSubmittedAt)}` : ""}
                            </p>
                            <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 text-[11px] text-white/60">
                                <span>Region: <span className="text-white/85">{formatEnumLabel(detail?.region || "")}</span></span>
                                <span>Currency: <span className="text-white/85">{detail?.currency || "USD"}</span></span>
                                <span>Min: <span className="text-white/85">{formatCurrency(detail?.minimumAmount ?? 0, detail?.currency || "USD", 0)}</span></span>
                                <span>Max: <span className="text-white/85">{formatCurrency(detail?.maximumAmount ?? 0, detail?.currency || "USD", 0)}</span></span>
                                <span>Reg #: <span className="text-white/85">{detail?.issuerOrg?.registrationNumber || "N/A"}</span></span>
                                <span>Country: <span className="text-white/85">{detail?.issuerOrg?.countryOfIncorporation || "N/A"}</span></span>
                            </div>
                        </div>
                        <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3">
                            <p className="text-[11px] text-white/65 uppercase tracking-wide">Target Return % (Not Guaranteed)</p>
                            <p className="mt-2 text-2xl font-semibold text-white">{getTargetReturn(resolvedAssetClass)}</p>
                            {detail?.approvedAt ? (
                                <p className="mt-2 text-[11px] text-white/60">Approved: {formatDate(detail.approvedAt)}</p>
                            ) : null}
                            {detail?.adminFeedback ? (
                                <p className="mt-1 text-[11px] text-warning-base">Feedback: {richTextToPlain(detail.adminFeedback)}</p>
                            ) : null}
                            {detail?.rejectionReason ? (
                                <p className="mt-1 text-[11px] text-error-base">Reason: {richTextToPlain(detail.rejectionReason)}</p>
                            ) : null}
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3">
                            <h3 className="text-sm font-semibold text-white">Summary</h3>
                            <p className="mt-2 text-xs text-white leading-relaxed">{resolvedSummary}</p>
                        </div>
                        <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3">
                            <h3 className="text-sm font-semibold text-white">Investment Thesis</h3>
                            <p className="mt-2 text-xs text-white leading-relaxed">{resolvedThesis}</p>
                        </div>
                        <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3">
                            <h3 className="text-sm font-semibold text-white">What Investors Are Buying</h3>
                            <div className="mt-3 space-y-3">
                                <div>
                                    <p className="text-xs leading-[160%] text-white/60">Instrument Type</p>
                                    <p className="mt-0.5 text-xs font-semibold leading-[160%] text-white">Limited Partnership Interest</p>
                                </div>
                                <div>
                                    <p className="text-xs leading-[160%] text-white/60">Ownership Register</p>
                                    <p className="mt-0.5 text-xs font-semibold leading-[160%] text-white">Maintained by registered transfer agent</p>
                                </div>
                                <div>
                                    <p className="text-xs leading-[160%] text-white/60">Issuer</p>
                                    <p className="mt-0.5 text-xs font-semibold leading-[160%] text-white">OpenReal Capital Partners LLC</p>
                                </div>
                            </div>
                            {resolvedWhatBuying ? (
                                <p className="mt-3 text-[11px] leading-[160%] text-white/60">{resolvedWhatBuying}</p>
                            ) : null}
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3">
                            <h3 className="text-sm font-semibold text-white">Risk & Structure</h3>
                            {resolvedRisks ? (
                                <p className="mt-2 whitespace-pre-line text-xs leading-relaxed text-white/80">{resolvedRisks}</p>
                            ) : (
                                <div className="mt-2 space-y-1.5 text-xs">
                                    <p className="flex items-center justify-between text-white/70"><span>Credit Risk</span><span className="text-white">Medium</span></p>
                                    <p className="flex items-center justify-between text-white/70"><span>Liquidity Risk</span><span className="text-white">Low</span></p>
                                    <p className="flex items-center justify-between text-white/70"><span>Market Risk</span><span className="text-white">Low</span></p>
                                </div>
                            )}
                        </div>
                        <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3">
                            <h3 className="text-sm font-semibold text-white">Fees and Conflicts</h3>
                            {resolvedFees ? (
                                <p className="mt-2 whitespace-pre-line text-xs leading-relaxed text-white/80">{resolvedFees}</p>
                            ) : (
                                <div className="mt-2 space-y-1.5 text-xs">
                                    <p className="flex items-center justify-between text-white/70"><span>Management Fee %</span><span className="text-white">1.5% annually</span></p>
                                    <p className="flex items-center justify-between text-white/70"><span>Performance Fee %</span><span className="text-white">20% above 8% hurdle</span></p>
                                    <p className="flex items-center justify-between text-white/70"><span>Acquisition Fee %</span><span className="text-white">1.0% one-time</span></p>
                                </div>
                            )}
                        </div>
                    </div>

                    <section className="rounded-xl border border-white/10 bg-white/[0.02] p-3">
                        <h3 className="text-sm font-semibold text-white">Documents</h3>
                        {detailLoading ? <p className="mt-2 text-xs text-white/60">Loading documents...</p> : null}
                        {detailError ? <p className="mt-2 text-xs text-error-base">{detailError}</p> : null}
                        {documents.length === 0 && !detailLoading ? (
                            <p className="mt-2 text-xs text-white/60">No documents attached.</p>
                        ) : null}
                        <div className="mt-2 grid grid-cols-1 md:grid-cols-2 gap-2">
                            {documents.map((document) => (
                                <div key={document.id} className="flex items-center justify-between rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2">
                                    <div className="flex items-center gap-3">
                                        <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-success-base/10 p-2">
                                            <Image src="/doc-icon.svg" alt="Document" width={20} height={20} />
                                        </span>
                                        <div>
                                            <p className="text-xs font-semibold text-white">{document.fileName}</p>
                                            <p className="text-[10px] text-white/60">{document.mimeType?.includes("pdf") ? "PDF" : "File"}</p>
                                        </div>
                                    </div>
                                    {document.url ? (
                                        <a href={document.url} target="_blank" rel="noreferrer" className="text-white/65 hover:text-white">
                                            <Eye size={14} />
                                        </a>
                                    ) : (
                                        <Eye size={14} className="text-white/40" />
                                    )}
                                </div>
                            ))}
                        </div>
                    </section>

                    {timelineItems.length > 0 ? (
                        <section className="rounded-xl border border-white/10 bg-white/[0.02] p-3">
                            <h3 className="text-sm font-semibold text-white">Status Timeline</h3>
                            <div className="mt-2 space-y-1.5">
                                {timelineItems.map((item) => (
                                    <div key={`${item.label}-${item.dateTime}`} className="flex items-center justify-between text-xs">
                                        <StatusPill label={item.label} tone={item.tone === "success" ? "success" : item.tone === "warning" ? "warning" : item.tone === "error" ? "error" : "info"} />
                                        <span className="text-white/70">{item.dateTime}</span>
                                    </div>
                                ))}
                            </div>
                        </section>
                    ) : null}

                    <section className="rounded-xl border border-white/10 bg-white/[0.02] p-3">
                        <h3 className="text-sm font-semibold text-white">Decision</h3>
                        <textarea
                            value={decisionComment}
                            onChange={(event) => onDecisionCommentChange(event.target.value)}
                            placeholder="Comments"
                            className="mt-2 h-20 w-full rounded-lg border border-white/15 bg-input-bg px-3 py-2 text-sm text-white placeholder:text-txt-muted outline-none focus:border-border-focus"
                        />
                    </section>
                </div>
            ) : null}
        </FormModal>
    );
}
