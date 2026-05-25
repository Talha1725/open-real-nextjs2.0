"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { PageHeader } from "@/components/dashboard/page-header";
import { BackLinkButton } from "@/components/dashboard/back-link-button";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { buyerDeclineTransferInvitation, buyerGetTransferInvitationDetail } from "@/lib/api/issuer";
import type { BuyerInvitationDetail } from "@/types/transfer-hub";
import { useAuth } from "@/components/auth/auth-provider";
import { fetchSignedDocumentUrl } from "@/lib/api/documents";
import { TransferProcessCard } from "@/components/buyer/transfer-process-card";
import { Section } from "@/components/dashboard/section";
import { SummaryItem } from "@/components/dashboard/summary-item";
import { StatusPill } from "@/components/common/status-pill";

export default function BuyerInvitationDetailPage() {
    const { toast } = useToast();
    const router = useRouter();
    const params = useParams();
    const id = params.id as string;
    const { isVerified } = useAuth();

    const [loading, setLoading] = useState(true);
    const [row, setRow] = useState<BuyerInvitationDetail | null>(null);
    const [busy, setBusy] = useState<"decline" | null>(null);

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
    const canAct = useMemo(() => row?.status === "PENDING" && !isExpired, [row?.status, isExpired]);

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
                    <BackLinkButton href="/buyer/home" label="Back" />
                    <div className="mt-10 rounded-2xl border border-white/10 bg-card p-6 text-white/80">
                        Invitation not found (or not visible to this user).
                    </div>
                </div>
            </DashboardLayout>
        );
    }

    return (
        <DashboardLayout>
            <div className="px-4 md:px-8 pt-4 md:pt-12 w-full flex flex-col min-h-[calc(100vh-64px)] pb-20">
                <BackLinkButton href="/buyer/transfer-invitations" label="Back to invitations" />
                <div className="mt-6 flex flex-col gap-6">
                    <PageHeader
                        title="Ownership Transfer Invitation"
                        description="You have been invited to receive an ownership transfer. Review the details and accept or decline."
                    />

                    <Section
                        title="Invitation Summary"
                        action={(() => {
                            const sentAt = row.sentAt || (row as any).createdAt;
                            const sentLabel = sentAt ? new Date(sentAt).toISOString().slice(0, 10) : "—";
                            const expiresLabel = row.expiresAt ? new Date(row.expiresAt).toISOString().slice(0, 10) : "—";
                            void sentLabel;
                            void expiresLabel;
                            return (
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
                            );
                        })()}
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
                        <TransferProcessCard />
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
                            type="button"
                            variant="outline"
                            disabled={!canAct || busy !== null}
                            onClick={async () => {
                                if (!canAct) return;
                                setBusy("decline");
                                try {
                                    await buyerDeclineTransferInvitation(row.id);
                                    toast({ variant: "success", title: "Declined", description: "Invitation declined." });
                                    await load();
                                } catch (e: any) {
                                    toast({ variant: "error", title: "Decline failed", description: e?.message || "Unable to decline." });
                                } finally {
                                    setBusy(null);
                                }
                            }}
                        >
                            Decline
                        </Button>
                        <Button
                            type="button"
                            variant="primary"
                            disabled={!canAct}
                            onClick={async () => {
                                if (!canAct) return;
                                if (!isVerified) {
                                    toast({
                                        variant: "warning",
                                        title: "Verification required",
                                        description: "Complete verification to accept this ownership transfer invitation.",
                                    });
                                    router.push("/account/verification");
                                    return;
                                }
                                router.push(`/buyer/transfer-invitations/${row.id}/review`);
                            }}
                        >
                            Review Ownership Transfer
                        </Button>
                    </div>
                </div>
            </div>
        </DashboardLayout>
    );
}

