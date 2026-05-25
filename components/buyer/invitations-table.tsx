"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { buyerListTransferInvitations } from "@/lib/api/issuer";
import type { BuyerInvitationListItem } from "@/types/transfer-hub";
import { ApiError } from "@/lib/api/auth";
import { StatusPill } from "@/components/common/status-pill";
import { DataTable, type Column } from "@/components/issuer/data-table";

export function InvitationsTable() {
    const router = useRouter();
    const [rows, setRows] = useState<BuyerInvitationListItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        let cancelled = false;
        void (async () => {
            setLoading(true);
            setError(null);
            try {
                const res = await buyerListTransferInvitations();
                if (!cancelled) setRows(Array.isArray(res.data) ? res.data : []);
            } catch (e) {
                if (!cancelled) setError(e instanceof ApiError ? e.message : "Unable to load invitations.");
                if (!cancelled) setRows([]);
            } finally {
                if (!cancelled) setLoading(false);
            }
        })();
        return () => {
            cancelled = true;
        };
    }, []);

    const activeCount = useMemo(() => rows.filter((r) => r.status === "PENDING").length, [rows]);
    const nowMs = Date.now();

    const columns: Column<BuyerInvitationListItem>[] = useMemo(() => {
        return [
            {
                key: "opportunityTitle",
                label: "ASSET NAME",
                className: "min-w-[220px]",
                render: (val: any) => <span className="text-white font-semibold text-sm">{String(val || "—")}</span>,
            },
            {
                key: "reference",
                label: "REFERENCE",
                className: "min-w-[180px]",
                render: (val: any) => <span className="text-txt-muted text-sm font-mono">{String(val || "—")}</span>,
            },
            {
                key: "units",
                label: "UNITS",
                className: "min-w-[90px]",
                render: (val: any) => <span className="text-white font-bold text-sm">{String(val ?? "—")}</span>,
            },
            {
                key: "sentAt",
                label: "SENT",
                className: "min-w-[110px]",
                render: (val: any) => (
                    <span className="text-txt-muted text-sm font-mono">
                        {val ? new Date(String(val)).toISOString().slice(0, 10) : "—"}
                    </span>
                ),
            },
            {
                key: "expiresAt",
                label: "EXPIRES",
                className: "min-w-[110px]",
                render: (val: any) => (
                    <span className="text-txt-muted text-sm font-mono">
                        {val ? new Date(String(val)).toISOString().slice(0, 10) : "—"}
                    </span>
                ),
            },
            {
                key: "status",
                label: "STATUS",
                className: "min-w-[190px]",
                cellClassName: "overflow-visible",
                render: (_Val: any, invitation) => {
                    const isExpired =
                        new Date(invitation.expiresAt).getTime() <= nowMs || invitation.status === "EXPIRED";
                    const status = isExpired ? "EXPIRED" : invitation.status;
                    const tone =
                        status === "ACCEPTED"
                            ? "success"
                            : status === "DECLINED"
                              ? "error"
                              : status === "EXPIRED"
                                ? "warning"
                                : "info";
                    const label =
                        status === "PENDING"
                            ? "Invitation pending"
                            : status === "ACCEPTED"
                              ? "Accepted"
                              : status === "DECLINED"
                                ? "Declined"
                                : "Expired";
                    return <StatusPill label={label} tone={tone as any} />;
                },
            },
        ];
    }, [nowMs]);

    return (
        <div className="bg-card border border-border-subtle rounded-2xl md:rounded-3xl p-4 md:p-8 flex flex-col gap-4 md:gap-6 shadow-sm overflow-hidden">
            <div className="flex items-center justify-between">
                <h3 className="text-white font-bold text-lg md:text-xl">Invitations</h3>
                <div className="px-3 py-1 rounded-lg bg-white/5 border border-white/10 text-txt-muted text-[11px] font-bold">
                    {loading ? "…" : `${activeCount} Active`}
                </div>
            </div>

            {error ? (
                <div className="rounded-xl border border-error-base/30 bg-error-base/10 px-4 py-3 text-sm text-white/90" role="alert">
                    {error}
                </div>
            ) : null}

            <div className="rounded-xl border border-border-subtle overflow-hidden">
                <DataTable
                    columns={columns}
                    data={rows}
                    isLoading={loading}
                    showActions
                    onActionClick={(invitation) => router.push(`/buyer/transfer-invitations/${invitation.id}`)}
                    emptyMessage="No invitations yet."
                    tbodyCellClassName="py-5"
                    tableClassName="lg:table-auto"
                    scrollAreaClassName="px-0"
                />
            </div>
        </div>
    );
}
