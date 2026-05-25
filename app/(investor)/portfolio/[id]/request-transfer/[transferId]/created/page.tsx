"use client";

import { useEffect, useState, use } from "react";
import Link from "next/link";
import Image from "next/image";
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { Button } from "@/components/ui/button";
import { fetchTransferDetail } from "@/lib/api/investor-transfers";
import type { BackendTransferCase } from "@/types/transfer-hub";
import { createdSuccess } from "@/public/assets/Investor-portal/accout-settings";

const TRANSFER_PROCESS_ITEMS = [
    { title: "Buyer invitation sent", desc: "An email has been sent to the buyer." },
    { title: "Buyer must complete verification", desc: "The buyer will need to verify their identity." },
    { title: "Compliance review begins", desc: "After required documents are available." },
    { title: "Ownership register update", desc: "Register will be updated upon approval." },
    { title: "Transfer completed", desc: "Ownership transfer finalized." },
];

export default function TransferRequestCreatedPage({
    params,
}: {
    params: Promise<{ id: string; transferId: string }>;
}) {
    const { id, transferId } = use(params);
    const [transfer, setTransfer] = useState<BackendTransferCase | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        let isMounted = true;
        void (async () => {
            try {
                const detail = await fetchTransferDetail(transferId);
                if (!isMounted) return;
                setTransfer(detail);
            } catch (loadError) {
                console.error("Failed to load transfer request detail:", loadError);
                if (!isMounted) return;
                setError("Unable to load transfer request details.");
            } finally {
                if (isMounted) setLoading(false);
            }
        })();
        return () => {
            isMounted = false;
        };
    }, [transferId]);

    if (loading) {
        return (
            <DashboardLayout>
                <div className="px-4 md:px-8 pt-6 md:pt-10 w-full text-center py-20">
                    <p className="text-sm text-txt-muted text-center">Loading transfer details...</p>
                </div>
            </DashboardLayout>
        );
    }

    if (error) {
        return (
            <DashboardLayout>
                <div className="px-4 md:px-8 pt-6 md:pt-10 w-full text-center py-20">
                    <p className="text-sm text-error-base text-center">{error}</p>
                </div>
            </DashboardLayout>
        );
    }

    return (
        <DashboardLayout>
            <div className="flex flex-col items-center justify-center min-h-[calc(100vh-64px)] px-4 py-8 md:py-12 w-full max-w-2xl mx-auto text-center">
                <div className="flex flex-col items-center text-center gap-2 mb-6">
                    <Image src={createdSuccess} alt="Created successfully" width={40} height={40} />

                    <h1 className="text-xl md:text-2xl font-bold text-white mt-2">Transfer Request Created</h1>
                    <p className="text-xs md:text-[13px] text-txt-muted max-w-[420px] leading-relaxed">
                        Your ownership transfer request has been submitted successfully.
                    </p>
                </div>

                <div className="w-full flex flex-col gap-6">
                    {transfer && (
                        <div className="w-full text-left border border-border-subtle bg-card/10 rounded-xl p-4 md:p-6 mb-2">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 md:gap-4">
                                <div className="bg-card/40 border border-border-subtle/50 rounded-lg p-4">
                                    <p className="text-[10px] uppercase font-bold text-txt-muted tracking-wider mb-1.5">Reference Number</p>
                                    <p className="text-[13px] font-semibold text-white">{transfer.reference}</p>
                                </div>
                                <div className="bg-card/40 border border-border-subtle/50 rounded-lg p-4">
                                    <p className="text-[10px] uppercase font-bold text-txt-muted tracking-wider mb-1.5">Holding</p>
                                    <p className="text-[13px] font-semibold text-white line-clamp-1">{transfer.opportunity?.title || transfer.opportunityTitle || "-"}</p>
                                </div>
                                <div className="bg-card/40 border border-border-subtle/50 rounded-lg p-4">
                                    <p className="text-[10px] uppercase font-bold text-txt-muted tracking-wider mb-1.5">Submitted</p>
                                    <p className="text-[13px] font-semibold text-white">
                                        {new Date(transfer.createdAt).toLocaleDateString("en-GB", {
                                            day: "2-digit",
                                            month: "short",
                                            year: "numeric",
                                        })}{" "}
                                        {new Date(transfer.createdAt).toLocaleTimeString("en-GB", {
                                            hour: "2-digit",
                                            minute: "2-digit",
                                            timeZoneName: "short"
                                        })}
                                    </p>
                                </div>
                                <div className="bg-card/40 border border-border-subtle/50 rounded-lg p-4">
                                    <p className="text-[10px] uppercase font-bold text-txt-muted tracking-wider mb-1.5">Quantity</p>
                                    <p className="text-[13px] font-semibold text-white">{Number(transfer.quantity).toLocaleString()} Units</p>
                                </div>
                            </div>
                        </div>
                    )}

                    <div className="w-full text-left border border-border-subtle bg-card/10 rounded-xl p-6">
                        <div className="mb-6 border-b border-border-subtle pb-6">
                            <h2 className="text-sm font-semibold text-white">Transfer Details</h2>
                        </div>
                        <div className="space-y-6">
                            {TRANSFER_PROCESS_ITEMS.map((item, index) => (
                                <div key={item.title} className="flex items-start gap-4">
                                    <span className="inline-flex shrink-0 w-7 h-7 items-center justify-center rounded border border-white/20 bg-card/30 text-[11px] font-semibold text-white">
                                        {index + 1}
                                    </span>
                                    <div className="pt-0.5">
                                        <p className="text-[13px] font-semibold text-white leading-tight mb-1">{item.title}</p>
                                        <p className="text-[12px] text-txt-muted leading-relaxed">{item.desc}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="flex w-full items-center gap-4 mt-2">
                        <Button
                            variant="outline"
                            className="flex-1"
                            asChild
                        >
                            <Link href={`/portfolio/${id}`}>Return to Holding Detail</Link>
                        </Button>
                        <Button
                            className="flex-1"
                            asChild
                        >
                            <Link href={`/transfer-hub/${transfer?.id || transferId}`}>View Transfer Status</Link>
                        </Button>
                    </div>
                </div>
            </div>
        </DashboardLayout>
    );
}
