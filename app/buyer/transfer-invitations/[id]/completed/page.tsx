"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { Button } from "@/components/ui/button";
import { buyerGetTransferInvitationDetail } from "@/lib/api/issuer";
import type { BuyerInvitationDetail } from "@/types/transfer-hub";
import { fetchTransferDetail } from "@/lib/api/investor-transfers";
import type { BackendTransferCase } from "@/types/transfer-hub";
import { StatusPill } from "@/components/common/status-pill";
import { SummaryItem } from "@/components/dashboard/summary-item";
import { fetchSignedDocumentUrl } from "@/lib/api/documents";
import Image from "next/image";

export default function BuyerInvitationCompletedPage() {
    const router = useRouter();
    const params = useParams();
    const id = params.id as string;

    const [loading, setLoading] = useState(true);
    const [row, setRow] = useState<BuyerInvitationDetail | null>(null);
    const [transfer, setTransfer] = useState<BackendTransferCase | null>(null);

    const load = useCallback(async () => {
        setLoading(true);
        try {
            const res = await buyerGetTransferInvitationDetail(id);
            setRow(res ?? null);
            if (res?.transferCaseId) {
                try {
                    const t = await fetchTransferDetail(res.transferCaseId);
                    setTransfer(t ?? null);
                } catch {
                    // Non-fatal; buyer can still see invitation accepted screen.
                    setTransfer(null);
                }
            }
        } finally {
            setLoading(false);
        }
    }, [id]);

    useEffect(() => {
        if (id) void load();
    }, [id, load]);

    if (loading) {
        return (
            <DashboardLayout>
                <div className="flex items-center justify-center min-h-[60vh]">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-base" />
                </div>
            </DashboardLayout>
        );
    }

    return (
        <DashboardLayout>
            <div className="px-4 md:px-8 pt-4 md:pt-12 w-full flex flex-col min-h-[calc(100vh-64px)] pb-20 gap-6">
                <div className="flex-1 flex items-start justify-center">
                    <div className="w-full max-w-[560px]">
                        <div className="rounded-2xl border border-border-subtle bg-card p-6 md:p-8">
                            <div className="flex flex-col items-center text-center gap-3">
                                <Image
                                    src="/assets/Investor-portal/accout-settings/created-success.png"
                                    alt="Success"
                                    width={48}
                                    height={48}
                                    className="h-12 w-12 object-contain"
                                    priority
                                />
                                <div className="flex flex-col gap-1.5">
                                    <h2 className="text-xl md:text-2xl font-bold text-white">Ownership Transfer Completed</h2>
                                    <p className="text-sm text-white/70 leading-relaxed">
                                        The ownership register has been updated and the transfer is now complete.
                                    </p>
                                </div>
                                {transfer?.completedAt ? (
                                    <div className="text-[11px] text-white/50 font-mono">
                                        RECORDED: {new Date(transfer.completedAt).toISOString().replace("T", " ").replace(/\.\d+Z$/, " UTC")}
                                    </div>
                                ) : null}
                            </div>

                            <div className="mt-6 rounded-2xl border border-border-subtle bg-white/5 p-5">
                                <div className="flex items-center justify-between gap-3 mb-4">
                                    <h3 className="text-white font-bold text-sm">Transfer Record</h3>
                                    {transfer?.status ? (
                                        <StatusPill
                                            label={transfer.status === "COMPLETED" ? "Completed" : `Status: ${transfer.status}`}
                                            tone={transfer.status === "COMPLETED" ? "success" : "info"}
                                        />
                                    ) : null}
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    <SummaryItem
                                        label="Holding Name"
                                        value={transfer?.opportunity?.title || row?.opportunityTitle || "—"}
                                    />
                                    <SummaryItem label="SPV / Issuer" value={row?.issuerName || "—"} />
                                    <SummaryItem
                                        label="Units Transferred"
                                        value={transfer?.quantity != null ? String(transfer.quantity) : (row?.units != null ? String(row.units) : "—")}
                                    />
                                    <SummaryItem label="Reference" value={transfer?.reference || row?.reference || "—"} />
                                    <SummaryItem
                                        label="Completion Date"
                                        value={transfer?.completedAt ? new Date(transfer.completedAt).toISOString().slice(0, 10) : "—"}
                                        className="sm:col-span-2"
                                    />
                                </div>
                            </div>

                            <div className="mt-6 flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3">
                                <Button
                                    variant="outline"
                                    className="rounded-xl h-11 px-6"
                                    disabled={!(row?.documents && row.documents.length > 0 && row.documents[0]?.downloadUrl)}
                                    title={
                                        row?.documents && row.documents.length > 0 && row.documents[0]?.downloadUrl
                                            ? "Download transfer confirmation"
                                            : "Transfer confirmation is not available yet."
                                    }
                                    onClick={async () => {
                                        const doc = row?.documents?.find((d) => !!d.downloadUrl) ?? null;
                                        if (!doc?.downloadUrl) return;
                                        const { url } = await fetchSignedDocumentUrl(String(doc.downloadUrl));
                                        window.open(url, "_blank", "noopener,noreferrer");
                                    }}
                                >
                                    Download Transfer Confirmation
                                </Button>
                                <Button
                                    variant="primary"
                                    className="rounded-xl h-11 px-6"
                                    onClick={() => router.push("/portfolio")}
                                >
                                    Go to My Holdings
                                </Button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </DashboardLayout>
    );
}

