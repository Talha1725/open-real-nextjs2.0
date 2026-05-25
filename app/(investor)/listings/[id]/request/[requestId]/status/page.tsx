"use client";

import { use, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { CheckCircle2, Clock3, XCircle } from "lucide-react";
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { Button } from "@/components/ui/button";
import { fetchInvestmentRequest } from "@/lib/api/investor-requests";
import type { InvestmentRequestDetail } from "@/types/investor-requests";
import { formatCurrency, formatEnumLabel } from "@/lib/utils/format";
import { createdSuccess, pending } from "@/public/assets/Investor-portal/accout-settings";

const TERMINAL_STATUSES = new Set(["CONFIRMED", "FAILED", "EXPIRED"]);

export default function RequestStatusPage({
    params,
}: {
    params: Promise<{ id: string; requestId: string }>;
}) {
    const { id, requestId } = use(params);
    const [request, setRequest] = useState<InvestmentRequestDetail | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        let isMounted = true;
        let timer: ReturnType<typeof setInterval> | null = null;

        const load = async () => {
            try {
                const response = await fetchInvestmentRequest(requestId);
                if (!isMounted) return;
                setRequest(response);
                setError(null);

                const currentStatus = (response.status || "").toUpperCase();
                if (timer && TERMINAL_STATUSES.has(currentStatus)) {
                    clearInterval(timer);
                    timer = null;
                }
            } catch (err) {
                if (!isMounted) return;
                console.error("Failed to load request status:", err);
                setError("Unable to refresh request status.");
            } finally {
                if (isMounted) setLoading(false);
            }
        };

        load();
        timer = setInterval(load, 30000);

        return () => {
            isMounted = false;
            if (timer) clearInterval(timer);
        };
    }, [requestId]);

    const normalizedStatus = (request?.status ?? "").toUpperCase();
    const statusLabel = request?.status ? formatEnumLabel(request.status) : "Unknown";
    const isTerminal = useMemo(
        () => TERMINAL_STATUSES.has(normalizedStatus),
        [normalizedStatus],
    );

    const isPendingLike =
        normalizedStatus === "REQUEST_CREATED" ||
        normalizedStatus === "PENDING_PAYMENT_CONFIRMATION";
    const isConfirmed = normalizedStatus === "CONFIRMED";

    const statusToneClass =
        normalizedStatus === "CONFIRMED"
            ? "border-success-base/30 bg-success-base/10 text-success-base"
            : normalizedStatus === "FAILED" || normalizedStatus === "EXPIRED"
                ? "border-error-base/30 bg-error-base/10 text-error-base"
                : "border-warning-base/30 bg-warning-base/10 text-warning-base";

    const StatusIcon =
        normalizedStatus === "CONFIRMED"
            ? CheckCircle2
            : normalizedStatus === "FAILED" || normalizedStatus === "EXPIRED"
                ? XCircle
                : Clock3;

    return (
        <DashboardLayout>
            <div className="px-4 md:px-8 pt-4 md:pt-10 w-full flex min-h-[calc(100vh-64px)] items-start justify-center">
                <div className="w-full max-w-[560px] p-5 md:p-6 flex flex-col gap-4 mt-6 md:mt-10">
                    <div className={`flex ${(isPendingLike || isConfirmed) ? "flex-col items-center text-center" : "items-center"} gap-2`}>
                        {isPendingLike ? (
                            <Image src={pending} alt="Pending" width={40} height={40} />
                        ) : isConfirmed ? (
                            <Image src={createdSuccess} alt="Confirmed" width={40} height={40} />
                        ) : (
                            <StatusIcon
                                size={18}
                                className={
                                    normalizedStatus === "CONFIRMED"
                                        ? "text-success-base"
                                        : normalizedStatus === "FAILED" || normalizedStatus === "EXPIRED"
                                            ? "text-error-base"
                                            : "text-warning-base"
                                }
                            />
                        )}
                        <h1 className="text-xl md:text-2xl font-bold text-white">
                            {isPendingLike ? "Pending Payment Confirmation" : isConfirmed ? "Payment Confirmed" : statusLabel}
                        </h1>
                    </div>

                    <p className={`text-sm text-txt-muted ${(isPendingLike || isConfirmed) ? "text-center max-w-[420px] mx-auto" : ""}`}>
                        {isPendingLike
                            ? "We are verifying your payment. This typically takes 1-2 business days."
                            : isConfirmed
                                ? "We've confirmed receipt. Final allocation is subject to eligibility and document completion."
                                : isTerminal
                                    ? "This request has reached a final status."
                                    : "Waiting for payment confirmation. Status refreshes automatically every 30 seconds."}
                    </p>

                    {loading ? <p className="text-sm text-txt-muted">Loading current status...</p> : null}
                    {error ? <p className="text-sm text-error-base">{error}</p> : null}

                    {request ? (
                        <>
                            {isPendingLike ? (
                                <div className="rounded-2xl border border-border-subtle bg-card/40 text-sm overflow-hidden">
                                    <div className="p-4 flex flex-col gap-3">
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                                            <div className="rounded-lg border border-border-subtle bg-input-bg px-3 py-2">
                                                <p className="text-[10px] uppercase tracking-wide text-txt-muted">Investment Amount</p>
                                                <p className="text-sm text-white font-semibold">
                                                    {formatCurrency(request.amount, request.currency)}
                                                </p>
                                            </div>
                                            <div className="rounded-lg border border-border-subtle bg-input-bg px-3 py-2">
                                                <p className="text-[10px] uppercase tracking-wide text-txt-muted">Request Reference</p>
                                                <p className="text-sm text-white font-semibold">{request.referenceNumber}</p>
                                            </div>
                                        </div>
                                        <p className="text-xs text-txt-muted text-center">
                                            You&apos;ll receive an email notification once your payment is confirmed.
                                        </p>
                                    </div>

                                    <div className="border-t border-border-subtle p-3 flex justify-end">
                                        <Button asChild>
                                            <Link href="/portfolio">Go to Portfolio</Link>
                                        </Button>
                                    </div>
                                </div>
                            ) : isConfirmed ? (
                                <div className="rounded-2xl border border-border-subtle bg-card/40 text-sm overflow-hidden">
                                    <div className="p-4 flex flex-col gap-3">
                                        <div className="rounded-lg border border-border-subtle bg-input-bg px-3 py-2">
                                            <p className="text-[10px] uppercase tracking-wide text-txt-muted">
                                                {request.opportunity?.assetClass ?? "Opportunity"}
                                            </p>
                                            <p className="text-sm text-white font-semibold">
                                                {request.opportunity?.title ?? "-"}
                                            </p>
                                        </div>

                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                                            <div className="rounded-lg border border-border-subtle bg-input-bg px-3 py-2">
                                                <p className="text-[10px] uppercase tracking-wide text-txt-muted">Investment Amount</p>
                                                <p className="text-sm text-white font-semibold">
                                                    {formatCurrency(request.amount, request.currency)}
                                                </p>
                                            </div>
                                            <div className="rounded-lg border border-border-subtle bg-input-bg px-3 py-2">
                                                <p className="text-[10px] uppercase tracking-wide text-txt-muted">Request Reference</p>
                                                <p className="text-sm text-white font-semibold">{request.referenceNumber}</p>
                                            </div>
                                        </div>

                                        <div className="flex flex-col gap-2">
                                            <p className="text-xs text-white font-semibold">Next Steps</p>
                                            <div className="flex items-start gap-2 text-xs text-txt-muted">
                                                <span className="text-white leading-5">✓</span>
                                                <p>You&apos;ll receive a confirmation email with your investment details</p>
                                            </div>
                                            <div className="flex items-start gap-2 text-xs text-txt-muted">
                                                <span className="text-white leading-5">✓</span>
                                                <p>Access your investment documents in the Portfolio section</p>
                                            </div>
                                            <div className="flex items-start gap-2 text-xs text-txt-muted">
                                                <span className="text-white leading-5">✓</span>
                                                <p>Quarterly distribution statements will be available in your account</p>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="border-t border-border-subtle p-3 flex justify-between gap-3">
                                        <Button asChild variant="outline">
                                            <Link href={`/listings/${id}`}>View Opportunity</Link>
                                        </Button>
                                        <Button asChild>
                                            <Link href="/portfolio">Go to Portfolio</Link>
                                        </Button>
                                    </div>
                                </div>
                            ) : (
                                <>
                                    <div className={`rounded-xl border px-4 py-2 text-xs ${statusToneClass}`}>
                                        Current Status: {statusLabel}
                                    </div>

                                    <div className="rounded-xl border border-border-subtle bg-card/40 p-4 text-sm flex flex-col gap-2">
                                        <p className="text-white">
                                            Reference: <span className="font-semibold">{request.referenceNumber}</span>
                                        </p>
                                        <p className="text-txt-muted">
                                            Opportunity: {request.opportunity?.title ?? "-"}
                                        </p>
                                        <p className="text-txt-muted">
                                            Payment Reference: {request.paymentInstruction?.paymentReference ?? request.referenceNumber}
                                        </p>
                                    </div>

                                    <div className="flex justify-end gap-3">
                                        {(normalizedStatus === "FAILED" || normalizedStatus === "EXPIRED") ? (
                                            <Button asChild>
                                                <Link href={`/listings/${id}?request=open`}>Submit New Request</Link>
                                            </Button>
                                        ) : null}
                                    </div>
                                </>
                            )}
                        </>
                    ) : null}
                </div>
            </div>
        </DashboardLayout>
    );
}
