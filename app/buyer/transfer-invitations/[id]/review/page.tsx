"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { PageHeader } from "@/components/dashboard/page-header";
import { BackLinkButton } from "@/components/dashboard/back-link-button";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { buyerAcceptTransferInvitation, buyerGetTransferInvitationDetail } from "@/lib/api/issuer";
import type { BuyerInvitationDetail } from "@/types/transfer-hub";
import { useAuth } from "@/components/auth/auth-provider";
import { fetchSignedDocumentUrl } from "@/lib/api/documents";
import { Section } from "@/components/dashboard/section";
import { SummaryItem } from "@/components/dashboard/summary-item";
import { StatusPill } from "@/components/common/status-pill";

export default function BuyerInvitationReviewPage() {
    const { toast } = useToast();
    const router = useRouter();
    const params = useParams();
    const id = params.id as string;
    const { isVerified } = useAuth();

    const [loading, setLoading] = useState(true);
    const [row, setRow] = useState<BuyerInvitationDetail | null>(null);
    const [busy, setBusy] = useState(false);

    const load = useCallback(async () => {
        setLoading(true);
        try {
            const res = await buyerGetTransferInvitationDetail(id);
            setRow(res ?? null);
        } finally {
            setLoading(false);
        }
    }, [id]);

    useEffect(() => {
        if (id) void load();
    }, [id, load]);

    const isExpired = useMemo(() => {
        if (!row) return false;
        const time = new Date(row.expiresAt).getTime();
        return Number.isFinite(time) ? time <= Date.now() : false;
    }, [row]);
    const canAccept = useMemo(() => row?.status === "PENDING" && !isExpired, [row?.status, isExpired]);

    if (loading) {
        return (
            <DashboardLayout>
                <div className="flex items-center justify-center min-h-[60vh]">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-base" />
                </div>
            </DashboardLayout>
        );
    }

    if (!row) {
        return (
            <DashboardLayout>
                <div className="px-4 md:px-8 pt-6 md:pt-10">
                    <BackLinkButton href="/buyer/transfer-invitations" label="Back" />
                    <div className="mt-10 rounded-2xl border border-white/10 bg-card p-6 text-white/80">
                        Invitation not found (or not visible to this user).
                    </div>
                </div>
            </DashboardLayout>
        );
    }

    return (
        <DashboardLayout>
            <div className="px-4 md:px-8 pt-4 md:pt-12 w-full flex flex-col min-h-[calc(100vh-64px)] pb-20 gap-6">
                <BackLinkButton href={`/buyer/transfer-invitations/${row.id}`} label="Back to invitation" />
                <PageHeader
                    title="Review ownership transfer"
                    description="Confirm you understand the transfer details and accept the invitation."
                />

                <Section
                    title="Invitation Summary"
                    action={(
                        <StatusPill
                            label={row.status === "PENDING" ? "Invitation pending" : row.status}
                            tone={
                                row.status === "ACCEPTED"
                                    ? "success"
                                    : row.status === "DECLINED"
                                      ? "error"
                                      : row.status === "EXPIRED"
                                        ? "warning"
                                        : "info"
                            }
                        />
                    )}
                >
                    {(() => {
                        const sentAt = row.sentAt || (row as any).createdAt;
                        const sentLabel = sentAt ? new Date(sentAt).toISOString().slice(0, 10) : "—";
                        const expiresLabel = row.expiresAt ? new Date(row.expiresAt).toISOString().slice(0, 10) : "—";
                        const summaryItems = [
                            { label: "Transfer Ref", value: row.transferCase?.reference || row.reference },
                            { label: "Holding / SPV", value: row.opportunityTitle },
                            { label: "Issuer", value: row.issuerName || "—" },
                            { label: "Units", value: String(row.transferCase?.quantity ?? row.units ?? "—") },
                            { label: "Sent", value: sentLabel },
                            { label: "Expires", value: expiresLabel },
                        ] as const;
                        return (
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                                {summaryItems.map((it) => (
                                    <SummaryItem key={it.label} label={it.label} value={it.value} />
                                ))}
                            </div>
                        );
                    })()}
                </Section>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div className="rounded-2xl border border-border-subtle bg-card p-6">
                        <h3 className="text-sm font-bold text-white uppercase tracking-widest mb-4">Transfer Details</h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div className="bg-white/5 border border-white/5 rounded-xl p-4">
                                <div className="text-[10px] text-white/40 uppercase tracking-widest font-bold">Transfer Ref</div>
                                <div className="mt-1 text-white font-mono text-sm">{row.transferCase?.reference || row.reference}</div>
                            </div>
                            <div className="bg-white/5 border border-white/5 rounded-xl p-4">
                                <div className="text-[10px] text-white/40 uppercase tracking-widest font-bold">SPV / Issuer</div>
                                <div className="mt-1 text-white font-semibold text-sm">{row.issuerName || "—"}</div>
                            </div>
                            <div className="bg-white/5 border border-white/5 rounded-xl p-4">
                                <div className="text-[10px] text-white/40 uppercase tracking-widest font-bold">Units</div>
                                <div className="mt-1 text-white font-semibold text-sm">{String(row.transferCase?.quantity ?? row.units ?? "—")}</div>
                            </div>
                            <div className="bg-white/5 border border-white/5 rounded-xl p-4">
                                <div className="text-[10px] text-white/40 uppercase tracking-widest font-bold">Current holder</div>
                                <div className="mt-1 text-white font-semibold text-sm">{row.sellerMasked || "—"}</div>
                            </div>
                        </div>

                        <div className="mt-5 rounded-xl border border-border-subtle bg-white/5 p-4 text-sm text-white/70 leading-relaxed">
                            By accepting, you confirm you have reviewed the details and understand the transfer will complete only after issuer approval and register update.
                        </div>
                    </div>

                    <div className="rounded-2xl border border-border-subtle bg-card p-6">
                        <h3 className="text-sm font-bold text-white uppercase tracking-widest mb-4">Documents</h3>
                        {row.documents && row.documents.length > 0 ? (
                            <ul className="flex flex-col gap-2">
                                {row.documents.map((d) => (
                                    <li key={d.id} className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/5 px-4 py-3">
                                        <div className="min-w-0 flex flex-col">
                                            <span className="text-sm text-white/90 font-semibold truncate">{d.title}</span>
                                            <span className="text-[11px] text-white/40 truncate">
                                                {d.category ? String(d.category) : "Document"}{d.createdAt ? ` · ${new Date(d.createdAt).toISOString().slice(0, 10)}` : ""}
                                            </span>
                                        </div>
                                        <div className="flex items-center gap-3 shrink-0">
                                            <span className="text-xs text-white/50">{d.status || "—"}</span>
                                            {d.downloadUrl ? (
                                                <Button
                                                    type="button"
                                                    size="sm"
                                                    variant="outline"
                                                    className="h-8 px-3 text-xs"
                                                    onClick={async () => {
                                                        try {
                                                            const { url } = await fetchSignedDocumentUrl(String(d.downloadUrl));
                                                            window.open(url, "_blank", "noopener,noreferrer");
                                                        } catch (e: any) {
                                                            toast({
                                                                variant: "error",
                                                                title: "Download failed",
                                                                description: e?.message || "Unable to fetch document download link.",
                                                            });
                                                        }
                                                    }}
                                                >
                                                    Download
                                                </Button>
                                            ) : null}
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <div className="rounded-xl border border-border-subtle bg-white/5 px-4 py-5 text-sm text-white/50">
                                No documents attached yet.
                            </div>
                        )}
                    </div>
                </div>

                <div className="flex items-center justify-end gap-3">
                    <Button
                        variant="outline"
                        onClick={() => router.push(`/buyer/transfer-invitations/${row.id}`)}
                        className="rounded-xl"
                    >
                        Back
                    </Button>
                    <Button
                        variant="primary"
                        loading={busy}
                        disabled={!canAccept || busy}
                        onClick={async () => {
                            if (!canAccept) return;
                            if (!isVerified) {
                                toast({
                                    variant: "warning",
                                    title: "Verification required",
                                    description: "Complete verification to accept this invitation.",
                                });
                                router.push("/account/verification");
                                return;
                            }
                            try {
                                setBusy(true);
                                await buyerAcceptTransferInvitation(row.id);
                                toast({ variant: "success", title: "Accepted", description: "Invitation accepted." });
                                router.push(`/buyer/transfer-invitations/${row.id}/completed`);
                            } catch (e: any) {
                                toast({ variant: "error", title: "Accept failed", description: e?.message || "Unable to accept." });
                            } finally {
                                setBusy(false);
                            }
                        }}
                        className="rounded-xl"
                    >
                        Confirm acceptance
                    </Button>
                </div>
            </div>
        </DashboardLayout>
    );
}

