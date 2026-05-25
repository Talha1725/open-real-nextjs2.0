"use client";

import { use, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { Button } from "@/components/ui/button";
import { fetchInvestmentRequest } from "@/lib/api/investor-requests";
import type { InvestmentRequestDetail } from "@/types/investor-requests";
import { formatCurrency } from "@/lib/utils/format";
import { createdSuccess, tooltip } from "@/public/assets/Investor-portal/accout-settings";

export default function RequestCreatedPage({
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
        const load = async () => {
            try {
                const response = await fetchInvestmentRequest(requestId);
                if (!isMounted) return;
                setRequest(response);
            } catch (err) {
                if (!isMounted) return;
                console.error("Failed to load investment request:", err);
                setError("Unable to load request details.");
            } finally {
                if (isMounted) setLoading(false);
            }
        };
        load();
        return () => {
            isMounted = false;
        };
    }, [requestId]);

    const maskValue = (value?: string) => {
        if (!value) return "-";
        const visible = value.slice(-4);
        return `****${visible}`;
    };

    return (
        <DashboardLayout>
            <div className="px-4 md:px-8 pt-4 md:pt-10 w-full flex min-h-[calc(100vh-64px)] items-start justify-center">
                <div className="w-full max-w-[560px] rounded-2xl p-5 md:p-6 flex flex-col gap-4 mt-6 md:mt-10">
                    <div className="flex flex-col items-center text-center gap-2">
                            <Image src={createdSuccess} alt="Created" width={40} height={40} />
                        <h1 className="text-xl md:text-2xl font-bold text-white">Created</h1>
                        <p className="text-xs md:text-sm text-txt-muted max-w-[420px]">
                            Your investment request has been created. Please complete the bank transfer to proceed.
                        </p>
                    </div>

                    {loading ? <p className="text-sm text-txt-muted">Loading request details...</p> : null}
                    {error ? <p className="text-sm text-error-base">{error}</p> : null}

                    {request ? (
                        <>
                            <div className="rounded-2xl border border-border-subtle bg-card/60 p-4 md:p-5 text-sm flex flex-col gap-3 shadow-2xl">
                                <div className="pb-3 border-b border-border-subtle">
                                    <h2 className="text-white font-semibold text-base">Bank Transfer Details</h2>
                                    <p className="text-[11px] text-txt-muted">
                                        Transfer funds to the following account. Include the reference exactly as shown.
                                    </p>
                                </div>

                                <div className="rounded-lg border border-warning-base/30 bg-warning-base/10 px-3 py-2 text-[10px] text-white/100 flex items-start gap-2">
                                    <Image src={tooltip} alt="Info" width={30} height={30} className="shrink-0 mt-0.5" />
                                    <span>
                                        Funds are transferred to the designated receiving account, not to OpenReal.
                                        OpenReal does not hold or manage investor funds.
                                    </span>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                                    <div className="rounded-lg border border-border-subtle bg-card/40 px-3 py-2">
                                        <p className="text-[10px] uppercase tracking-wide text-txt-muted">Amount</p>
                                        <p className="text-sm text-white font-semibold">
                                            {formatCurrency(request.amount, request.currency)}
                                        </p>
                                    </div>
                                    <div className="rounded-lg border border-border-subtle bg-card/40 px-3 py-2">
                                        <p className="text-[10px] uppercase tracking-wide text-txt-muted">Bank Name</p>
                                        <p className="text-sm text-white font-semibold">
                                            {request.paymentInstruction?.receivingBankName ?? "-"}
                                        </p>
                                    </div>
                                </div>

                                <div className="rounded-lg border border-border-subtle bg-card/40 px-3 py-2">
                                    <p className="text-[10px] uppercase tracking-wide text-txt-muted">Account Name</p>
                                    <p className="text-sm text-white font-semibold">
                                        {request.paymentInstruction?.receivingAccountName ?? "-"}
                                    </p>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                                    <div className="rounded-lg border border-border-subtle bg-card/40 px-3 py-2">
                                        <p className="text-[10px] uppercase tracking-wide text-txt-muted">Account Number</p>
                                        <p className="text-sm text-white font-semibold">
                                            {maskValue(request.paymentInstruction?.receivingAccountIban)}
                                        </p>
                                    </div>
                                    <div className="rounded-lg border border-border-subtle bg-card/40 px-3 py-2">
                                        <p className="text-[10px] uppercase tracking-wide text-txt-muted">Routing Number</p>
                                        <p className="text-sm text-white font-semibold">
                                            {maskValue(request.paymentInstruction?.receivingBankSwift)}
                                        </p>
                                    </div>
                                </div>

                                <div className="rounded-lg border border-border-subtle bg-card/40 px-3 py-2">
                                    <p className="text-[10px] uppercase tracking-wide text-txt-muted">Payment Reference</p>
                                    <p className="text-sm text-white font-semibold">
                                        {request.paymentInstruction?.paymentReference ?? request.referenceNumber}
                                    </p>
                                </div>

                                <div className="border-b border-border-subtle mb-2" />

                                <div className="flex items-center justify-between gap-3 pt-2 mb-1">
                                    <Button asChild variant="outline">
                                        <Link href="/portfolio">View Portfolio</Link>
                                    </Button>
                                    <Button asChild>
                                        <Link href={`/listings/${id}/request/${requestId}/status`}>
                                            I&apos;ve Completed the Transfer
                                        </Link>
                                    </Button>
                                </div>
                            </div>
                        </>
                    ) : null}
                </div>
            </div>
        </DashboardLayout>
    );
}
