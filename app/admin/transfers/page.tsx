"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Download, Eye, RefreshCw, Search } from "lucide-react";
import { RouteGuard } from "@/components/auth/route-guard";
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { PageHeader } from "@/components/dashboard/page-header";
import { Pagination } from "@/components/dashboard/pagination";
import { StatCard } from "@/components/dashboard/stat-card";
import { TabNav } from "@/components/dashboard/tab-nav";
import { DataTable, type Column } from "@/components/issuer/data-table";
import { StatusPill } from "@/components/common/status-pill";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import {
    ADMIN_TRANSFERS_LIST_MAX_LIMIT,
    adminTransferEscalate,
    adminTransferResolveException,
    fetchAdminTransfers,
} from "@/lib/api/admin-transfers";
import { ApiRequestError } from "@/lib/api/auth-get";
import { useToast } from "@/components/ui/toast";
import { exportTableRowsAsCsv, exportTableRowsAsPrintablePdf } from "@/lib/utils/kyc-export";
import {
    isCompletedThisMonth,
    isTransferInFlight,
    maskPartyName,
    matchesTransferDateFilter,
    transferCurrentStageLabel,
    type TransferDateFilter,
} from "@/lib/utils/admin-transfer-monitor";
import { getTransferStatusUI } from "@/lib/utils/transfer-status";
import type { ExportColumn } from "@/types/admin";
import type { AdminTransferListItem } from "@/types/admin-transfer";
import type { BackendTransferStatus } from "@/types/transfer-hub";
import { ResolveEscalationModal } from "@/components/admin/resolve-escalation-modal";
import {
    EscalateTransferModal,
    ESCALATE_ACTION_OPTIONS,
} from "@/components/admin/escalate-transfer-modal";

const STATUS_OPTIONS: Array<{ value: string; label: string }> = [
    { value: "ALL", label: "All status" },
    { value: "MANAGER_REVIEW", label: "Manager review" },
    { value: "PRIORITY_WINDOW", label: "Priority window" },
    { value: "KYC_READY", label: "KYC ready" },
    { value: "DOCS_PENDING", label: "Docs pending" },
    { value: "PAYMENT_PENDING", label: "Payment pending" },
    { value: "FINALIZING", label: "Finalizing" },
    { value: "COMPLETED", label: "Completed" },
    { value: "CANCELLED", label: "Cancelled" },
    { value: "ESCALATED", label: "Escalated" },
];

const DATE_OPTIONS: Array<{ value: TransferDateFilter; label: string }> = [
    { value: "ALL_DATE", label: "All date" },
    { value: "LAST_24_HOURS", label: "Last 24 hours" },
    { value: "LAST_7_DAYS", label: "Last 7 days" },
    { value: "LAST_30_DAYS", label: "Last 30 days" },
];

/** KPI sample: max allowed list page size (API rejects limit above 100). */
const STATS_SAMPLE_LIMIT = ADMIN_TRANSFERS_LIST_MAX_LIMIT;
const MONITOR_TABS = [
    { key: "monitor" as const, label: "Transfer Monitor" },
    { key: "exceptions" as const, label: "Exception Queue" },
];

function qty(v: number | string | undefined) {
    const n = Number(v ?? 0);
    return Number.isFinite(n) ? n.toLocaleString() : String(v ?? "—");
}

function lastActivityIso(row: AdminTransferListItem): string {
    return row.updatedAt ?? row.createdAt;
}

function formatMonitorTimestamp(iso: string | undefined): string {
    if (!iso) return "—";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "—";
    return new Intl.DateTimeFormat("en-US", {
        month: "2-digit",
        day: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false,
    }).format(d);
}

export default function AdminTransfersPage() {
    const { toast } = useToast();
    const [rows, setRows] = useState<AdminTransferListItem[]>([]);
    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(10);
    const [totalPages, setTotalPages] = useState(1);
    const [total, setTotal] = useState(0);
    const [status, setStatus] = useState("ALL");
    const [search, setSearch] = useState("");
    const [dateFilter, setDateFilter] = useState<TransferDateFilter>("ALL_DATE");
    const [activeTab, setActiveTab] = useState<(typeof MONITOR_TABS)[number]["key"]>("monitor");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const [statsTotal, setStatsTotal] = useState(0);
    const [statsCounts, setStatsCounts] = useState({
        inFlight: 0,
        exceptions: 0,
        pendingApprovals: 0,
        transferCaseReview: 0,
        completedThisMonth: 0,
    });
    const [statsLoading, setStatsLoading] = useState(true);
    const [statsError, setStatsError] = useState<string | null>(null);

    const [isResolveModalOpen, setIsResolveModalOpen] = useState(false);
    const [selectedCaseForResolve, setSelectedCaseForResolve] =
        useState<AdminTransferListItem | null>(null);
    const [resolveSubmitting, setResolveSubmitting] = useState(false);

    const [isEscalateModalOpen, setIsEscalateModalOpen] = useState(false);
    const [selectedCaseForEscalate, setSelectedCaseForEscalate] =
        useState<AdminTransferListItem | null>(null);
    const [escalateSubmitting, setEscalateSubmitting] = useState(false);
    const [refreshingRowId, setRefreshingRowId] = useState<string | null>(null);

    const effectiveStatus = status === "ALL" ? undefined : status;

    const loadStats = useCallback(async () => {
        setStatsLoading(true);
        setStatsError(null);
        try {
            // Production-ready KPIs: use backend totals (meta.total) rather than sampling rows.
            // The list endpoint already returns accurate totals regardless of pagination limit.
            const [
                totalRes,
                escalatedRes,
                priorityWindowRes,
                managerReviewRes,
            ] = await Promise.all([
                fetchAdminTransfers({ page: 1, limit: 1 }),
                fetchAdminTransfers({ page: 1, limit: 1, status: "ESCALATED" }),
                fetchAdminTransfers({ page: 1, limit: 1, status: "PRIORITY_WINDOW" }),
                fetchAdminTransfers({ page: 1, limit: 1, status: "MANAGER_REVIEW" }),
            ]);

            const totalAll = totalRes.meta?.total ?? 0;
            const completedTotal = (await fetchAdminTransfers({ page: 1, limit: 1, status: "COMPLETED" })).meta?.total ?? 0;
            const cancelledTotal = (await fetchAdminTransfers({ page: 1, limit: 1, status: "CANCELLED" })).meta?.total ?? 0;
            const rejectedTotal = (await fetchAdminTransfers({ page: 1, limit: 1, status: "REJECTED" })).meta?.total ?? 0;
            const expiredTotal = (await fetchAdminTransfers({ page: 1, limit: 1, status: "EXPIRED" })).meta?.total ?? 0;

            // In-flight = all non-terminal-ish statuses. We treat completed/cancelled/rejected/expired as terminal.
            const inFlight = Math.max(
                0,
                totalAll - (completedTotal + cancelledTotal + rejectedTotal + expiredTotal),
            );

            // Completed this month: page through completed cases until we pass the month boundary.
            // This avoids pulling the full dataset while staying accurate.
            const monthStart = new Date();
            monthStart.setDate(1);
            monthStart.setHours(0, 0, 0, 0);
            let completedThisMonth = 0;
            let page = 1;
            let shouldContinue = true;

            while (shouldContinue) {
                const pageRes = await fetchAdminTransfers({
                    page,
                    limit: STATS_SAMPLE_LIMIT,
                    status: "COMPLETED",
                });
                const rows = Array.isArray(pageRes.data) ? pageRes.data : [];
                if (!rows.length) break;

                for (const r of rows) {
                    const iso = lastActivityIso(r);
                    const d = new Date(iso);
                    if (Number.isNaN(d.getTime())) continue;
                    if (d >= monthStart) completedThisMonth += 1;
                }

                const lastRow = rows[rows.length - 1];
                const lastIso = lastActivityIso(lastRow);
                const lastDate = new Date(lastIso);
                // If the last row on this page is older than monthStart, we've covered all relevant rows.
                if (!Number.isNaN(lastDate.getTime()) && lastDate < monthStart) {
                    shouldContinue = false;
                } else {
                    const totalPages = pageRes.meta?.totalPages ?? 1;
                    if (page >= totalPages) shouldContinue = false;
                    page += 1;
                }
            }

            setStatsTotal(totalAll);
            setStatsCounts({
                inFlight,
                exceptions: escalatedRes.meta?.total ?? 0,
                pendingApprovals: priorityWindowRes.meta?.total ?? 0,
                transferCaseReview: managerReviewRes.meta?.total ?? 0,
                completedThisMonth,
            });
        } catch (e) {
            setStatsTotal(0);
            setStatsCounts({
                inFlight: 0,
                exceptions: 0,
                pendingApprovals: 0,
                transferCaseReview: 0,
                completedThisMonth: 0,
            });
            setStatsError(
                e instanceof ApiRequestError
                    ? e.message
                    : "Unable to load KPI summary.",
            );
        } finally {
            setStatsLoading(false);
        }
    }, []);

    const loadTable = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const res = await fetchAdminTransfers({
                page,
                limit,
                status: effectiveStatus,
            });
            setRows(Array.isArray(res.data) ? res.data : []);
            setTotalPages(res.meta?.totalPages ?? 1);
            setTotal(res.meta?.total ?? 0);
        } catch (e) {
            setError(
                e instanceof ApiRequestError
                    ? e.message
                    : "Unable to load transfers.",
            );
            setRows([]);
        } finally {
            setLoading(false);
        }
    }, [page, limit, effectiveStatus]);

    const handleConfirmResolve = useCallback(
        (targetStatus: string, notes: string) => {
            const row = selectedCaseForResolve;
            if (!row?.id || !targetStatus || notes.trim().length < 5) return;

            void (async () => {
                setResolveSubmitting(true);
                try {
                    await adminTransferResolveException(row.id, {
                        targetStatus,
                        notes: notes.trim(),
                    });
                    toast({
                        variant: "success",
                        title: "Exception resolved",
                        description: `Case ${row.reference} was updated successfully.`,
                    });
                    setIsResolveModalOpen(false);
                    setSelectedCaseForResolve(null);
                    await Promise.all([loadTable(), loadStats()]);
                } catch (e) {
                    const description =
                        e instanceof ApiRequestError
                            ? e.message
                            : "Unable to resolve exception. Try again.";
                    toast({
                        variant: "error",
                        title: "Resolve failed",
                        description,
                    });
                } finally {
                    setResolveSubmitting(false);
                }
            })();
        },
        [selectedCaseForResolve, toast, loadTable, loadStats],
    );

    const handleConfirmEscalate = useCallback(
        (action: string, reason: string) => {
            const row = selectedCaseForEscalate;
            if (!row?.id || !action || reason.trim().length < 5) return;

            void (async () => {
                setEscalateSubmitting(true);
                try {
                    const label =
                        ESCALATE_ACTION_OPTIONS.find((o) => o.value === action)?.label ?? action;
                    const payload = `[Manual override — ${label}] ${reason.trim()}`;
                    await adminTransferEscalate(row.id, payload);
                    toast({
                        variant: "success",
                        title: "Escalated",
                        description: `Case ${row.reference} was escalated.`,
                    });
                    setIsEscalateModalOpen(false);
                    setSelectedCaseForEscalate(null);
                    await Promise.all([loadTable(), loadStats()]);
                } catch (e) {
                    const description =
                        e instanceof ApiRequestError
                            ? e.message
                            : "Unable to escalate case. Try again.";
                    toast({
                        variant: "error",
                        title: "Escalation failed",
                        description,
                    });
                } finally {
                    setEscalateSubmitting(false);
                }
            })();
        },
        [selectedCaseForEscalate, toast, loadTable, loadStats],
    );

    const refreshRow = useCallback(
        async (rowId: string) => {
            setRefreshingRowId(rowId);
            try {
                await loadTable();
            } finally {
                setRefreshingRowId((current) => (current === rowId ? null : current));
            }
        },
        [loadTable],
    );

    useEffect(() => {
        loadTable();
    }, [loadTable]);

    useEffect(() => {
        loadStats();
    }, [loadStats]);

    const kpis = useMemo(() => statsCounts, [statsCounts]);

    const statItems = [
        {
            title: "In-Flight Transfers",
            value: statsLoading ? "…" : String(kpis.inFlight),
        },
        {
            title: "Exceptions / Blockers",
            value: statsLoading ? "…" : String(kpis.exceptions),
        },
        {
            title: "Pending Approvals",
            value: statsLoading ? "…" : String(kpis.pendingApprovals),
        },
        {
            title: "Completed This Month",
            value: statsLoading ? "…" : String(kpis.completedThisMonth),
        },
        {
            title: "Transfer Case Review",
            value: statsLoading ? "…" : String(kpis.transferCaseReview),
        },
    ] as const;

    const filtered = useMemo(() => {
        let r = rows;
        r = r.filter((row) =>
            matchesTransferDateFilter(lastActivityIso(row), dateFilter),
        );
        const term = search.trim().toLowerCase();
        if (!term) return r;
        return r.filter((row) => {
            const blob = [
                row.reference,
                row.opportunityTitle,
                row.seller?.fullName,
                row.buyer?.fullName,
            ]
                .filter(Boolean)
                .join(" ")
                .toLowerCase();
            return blob.includes(term);
        });
    }, [rows, search, dateFilter]);

    const exportColumns: ExportColumn<AdminTransferListItem>[] = useMemo(
        () => [
            { header: "Case ID", accessor: (row) => row.reference },
            { header: "Holding / SPV", accessor: (row) => row.opportunityTitle },
            {
                header: "Seller",
                accessor: (row) => maskPartyName(row.seller?.fullName),
            },
            {
                header: "Buyer",
                accessor: (row) =>
                    row.buyer?.fullName ? maskPartyName(row.buyer.fullName) : "Pending",
            },
            { header: "Qty", accessor: (row) => qty(row.quantity) },
            {
                header: "Current stage",
                accessor: (row) =>
                    transferCurrentStageLabel(row.status as BackendTransferStatus),
            },
            {
                header: "Status",
                accessor: (row) =>
                    getTransferStatusUI(row.status as BackendTransferStatus).label,
            },
            {
                header: "Last activity",
                accessor: (row) => formatMonitorTimestamp(lastActivityIso(row)),
            },
        ],
        [],
    );

    const columns: Column<AdminTransferListItem>[] = useMemo(
        () => [
            {
                key: "reference",
                label: "Case ID",
                width: activeTab === "exceptions" ? 240 : 210,
                render: (_, row) => (
                    <div className="flex min-w-0 max-w-full flex-col gap-0.5">
                        <span className="block truncate font-mono text-sm text-[#E8ECF2]">{row.reference}</span>
                        {activeTab === "exceptions" && row.escalatedReason?.trim() ? (
                            <span
                                className="block truncate text-xs text-txt-muted"
                                title={row.escalatedReason ?? undefined}
                            >
                                {row.escalatedReason.trim()}
                            </span>
                        ) : null}
                    </div>
                ),
            },
            {
                key: "opportunityTitle",
                label: "Holding / SPV",
                width: 220,
                render: (_, row) => (
                    <span className="block min-w-0 max-w-full truncate text-[#E8ECF2]" title={row.opportunityTitle}>
                        {row.opportunityTitle}
                    </span>
                ),
            },
            {
                key: "parties",
                label: "Seller → buyer",
                width: 280,
                render: (_, row) => {
                    const seller = maskPartyName(row.seller?.fullName);
                    const buyer = row.buyer?.fullName
                        ? maskPartyName(row.buyer.fullName)
                        : "Pending";
                    const line = `${seller} → ${buyer}`;

                    return (
                        <div
                            className="flex min-w-0 max-w-full items-baseline gap-x-1 text-[13px] text-[#E8ECF2]"
                            title={line}
                        >
                            <span className="min-w-0 truncate text-white/80">{seller}</span>
                            <span className="shrink-0 text-white/40">→</span>
                            <span
                                className={
                                    row.buyer?.fullName
                                        ? "min-w-0 truncate text-white/80"
                                        : "shrink-0 text-warning-base/90"
                                }
                            >
                                {buyer}
                            </span>
                        </div>
                    );
                },
            },
            {
                key: "quantity",
                label: "Qty",
                width: 72,
                render: (_, row) => <span className="text-[#E8ECF2]">{qty(row.quantity)}</span>,
            },
            {
                key: "stage",
                label: "Current stage",
                width: 190,
                render: (_, row) => {
                    const stage = transferCurrentStageLabel(row.status as BackendTransferStatus);
                    return (
                        <span className="block min-w-0 max-w-full truncate text-[13px] text-[#E8ECF2]" title={stage}>
                            {stage}
                        </span>
                    );
                },
            },
            {
                key: "status",
                label: "Status",
                width: 200,
                render: (_, row) => {
                    const { label, tone } = getTransferStatusUI(row.status as BackendTransferStatus);
                    return <StatusPill label={label} tone={tone} />;
                },
            },
            {
                key: "lastActivity",
                label: "Last activity",
                width: 200,
                render: (_, row) => {
                    const ts = formatMonitorTimestamp(lastActivityIso(row));
                    return (
                        <span
                            className="block min-w-0 max-w-full truncate font-mono text-xs tabular-nums text-txt-muted"
                            title={ts}
                        >
                            {ts}
                        </span>
                    );
                },
            },
            {
                key: "actions",
                label: "Action",
                className: "text-right",
                width: activeTab === "exceptions" ? 148 : 96,
                render: (_, row) => {
                    const rowBusy = refreshingRowId === row.id;

                    if (activeTab === "exceptions") {
                        return (
                            <div className="inline-flex w-full min-w-[132px] items-center justify-end gap-2">
                                <Button
                                    type="button"
                                    variant="primary"
                                    size="sm"
                                    className="h-8 shrink-0 rounded-lg px-3 text-xs font-semibold"
                                    disabled={resolveSubmitting || escalateSubmitting}
                                    onClick={() => {
                                        setSelectedCaseForResolve(row);
                                        setIsResolveModalOpen(true);
                                    }}
                                >
                                    Resolve
                                </Button>
                                <Button
                                    type="button"
                                    size="icon"
                                    variant="ghost"
                                    className="h-8 w-8 shrink-0 rounded-lg border border-[#4A7FC1] bg-transparent text-white/60 transition-all hover:bg-[#4A7FC1]/20 hover:text-white"
                                    aria-label="Escalate this case"
                                    disabled={resolveSubmitting || escalateSubmitting}
                                    onClick={() => {
                                        setSelectedCaseForEscalate(row);
                                        setIsEscalateModalOpen(true);
                                    }}
                                >
                                    <RefreshCw className="h-3.5 w-3.5" />
                                </Button>
                            </div>
                        );
                    }

                    return (
                        <div className="inline-flex w-full items-center justify-end gap-1.5">
                            <Button
                                asChild
                                size="icon"
                                variant="ghost"
                                className="h-8 w-8 rounded-lg border border-[#4A7FC1] bg-transparent text-white/60 transition-all hover:bg-[#4A7FC1]/20 hover:text-white"
                                aria-label="View transfer case"
                            >
                                <Link href={`/admin/transfers/${row.id}`}>
                                    <Eye className="h-3.5 w-3.5" />
                                </Link>
                            </Button>
                            <Button
                                type="button"
                                size="icon"
                                variant="ghost"
                                className="h-8 w-8 rounded-lg border border-[#4A7FC1] bg-transparent text-white/60 transition-all hover:bg-[#4A7FC1]/20 hover:text-white"
                                aria-label="Escalate this case"
                                disabled={resolveSubmitting || escalateSubmitting}
                                onClick={() => {
                                    setSelectedCaseForEscalate(row);
                                    setIsEscalateModalOpen(true);
                                }}
                            >
                                <RefreshCw className="h-3.5 w-3.5" />
                            </Button>
                        </div>
                    );
                },
            },
        ],
        [activeTab, loading, resolveSubmitting, escalateSubmitting, refreshingRowId, refreshRow],
    );

    const handleExportCsv = () => {
        if (!filtered.length) return;
        exportTableRowsAsCsv(filtered, exportColumns, "compliance-transfer-monitor");
    };

    const handleExportPdf = () => {
        if (!filtered.length) return;
        exportTableRowsAsPrintablePdf(
            filtered,
            exportColumns,
            "Compliance Transfer Monitor",
        );
    };

    return (
        <RouteGuard requiredRole="ADMIN">
            <DashboardLayout>
                <div className="px-4 md:px-8 pt-4 md:pt-12 pb-20 md:pb-24 w-full flex flex-col min-h-[calc(100vh-64px)]">
                    <section className="rounded-2xl flex flex-col gap-6">
                        <PageHeader
                            title="Compliance transfer monitor"
                            description="Internal dashboard for operations and compliance oversight."
                            action={
                                <div className="flex items-center gap-3">
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="md"
                                        className="h-10 rounded-xl border-primary-base/60 px-4 text-primary-base hover:bg-primary-base/10"
                                        disabled={!filtered.length || loading}
                                        onClick={handleExportPdf}
                                    >
                                        <Download size={14} />
                                        PDF
                                    </Button>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        size="md"
                                        className="h-10 rounded-xl border-primary-base/60 px-4 text-primary-base hover:bg-primary-base/10"
                                        disabled={!filtered.length || loading}
                                        onClick={handleExportCsv}
                                    >
                                        <Download size={14} />
                                        CSV
                                    </Button>
                                </div>
                            }
                        />

                        <div className="flex flex-col gap-0">
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
                                {statItems.map((item) => (
                                    <StatCard
                                        key={item.title}
                                        title={item.title}
                                        value={item.value}
                                        hideIcon
                                        showInfoIcon={false}
                                        cardClassName="rounded-2xl border border-white/10 bg-card shadow-none hover:border-white/15"
                                        contentClassName="p-5 md:p-6 gap-2"
                                        valueClassName="text-[32px] font-bold text-white tracking-tight tabular-nums break-words max-w-full min-h-[2.5rem]"
                                        titleClassName="text-sm font-medium text-white leading-snug"
                                    />
                                ))}
                            </div>

                            {statsError ? (
                                <p className="mt-3 px-0.5 text-xs" role="status">
                                    <span className="block font-medium text-warning-base">
                                        {statsError.trim()}
                                        {!statsError.trim().endsWith(".") ? "." : null}
                                    </span>
                                    <span className="mt-1 block text-txt-muted">
                                        KPI cards above may show zero until this request succeeds. The
                                        transfer table below loads separately.
                                    </span>
                                </p>
                            ) : null}

                            {/* KPI totals are derived from backend meta.total (not a limited sample). */}
                        </div>

                        <section className="rounded-2xl border border-border-subtle bg-card overflow-hidden">
                            <div className="p-4 md:p-6 flex flex-col gap-4">
                                <div className="flex flex-col xl:flex-row gap-3 xl:items-center">
                                    <div className="relative min-w-0 flex-1">
                                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-txt-muted" />
                                        <Input
                                            value={search}
                                            onChange={(e) => setSearch(e.target.value)}
                                            placeholder="Search case ID, asset, or party"
                                            className="w-full pl-10 h-10 rounded-[10px] bg-white/[0.02] border-white/10"
                                        />
                                    </div>
                                    <Select
                                        options={STATUS_OPTIONS}
                                        value={status}
                                        onChange={(v) => {
                                            setStatus(v);
                                            setPage(1);
                                        }}
                                        containerClassName="w-full xl:w-52 shrink-0"
                                        className="h-10 rounded-[10px]"
                                    />
                                    <Select
                                        options={DATE_OPTIONS}
                                        value={dateFilter}
                                        onChange={(v) => setDateFilter(v as TransferDateFilter)}
                                        containerClassName="w-full xl:w-44 shrink-0"
                                        className="h-10 rounded-[10px]"
                                    />
                                </div>

                                <div className="border-b border-border-subtle -mx-4 md:-mx-6 px-4 md:px-6">
                                    <TabNav
                                        items={MONITOR_TABS}
                                        activeKey={activeTab}
                                        onChange={(key) => {
                                            setActiveTab(key);
                                            setPage(1);
                                        }}
                                        className="justify-center gap-8 md:gap-10"
                                    />
                                </div>

                                {activeTab === "exceptions" && (
                                    <p className="text-xs text-txt-muted">
                                        Same data as the monitor; use the status filter to narrow (for example
                                        Escalated). Resolve attempts a backend “un-escalate” route when available;
                                        if the API returns 404, the case cannot be cleared from UI until backend adds
                                        `POST /admin/transfers/:id/resolve-escalation` (or equivalent).
                                    </p>
                                )}

                                {error && (
                                    <div
                                        className="rounded-xl border border-error-base/30 bg-error-base/10 px-4 py-3 text-sm text-white/90"
                                        role="alert"
                                    >
                                        {error}
                                    </div>
                                )}

                                <div className="overflow-x-auto rounded-lg border border-border-subtle custom-scrollbar">
                                    <DataTable
                                        data={filtered}
                                        columns={columns}
                                        isLoading={loading}
                                        rowKey={(row) => row.id}
                                        emptyMessage={
                                            error
                                                ? "Could not load rows. Fix the error above and the list will refresh."
                                                : "No transfers match the current filters."
                                        }
                                        className="gap-0 min-w-[1280px]"
                                    />
                                </div>

                                {!loading && total > 0 ? (
                                    <Pagination
                                        totalItems={total}
                                        itemsPerPage={limit}
                                        currentPage={page}
                                        onPageChange={setPage}
                                        onItemsPerPageChange={(n) => {
                                            setLimit(n);
                                            setPage(1);
                                        }}
                                        itemsLabel={
                                            activeTab === "monitor" ? "Transfer Monitor" : "Exception Queue"
                                        }
                                        className="mt-2 pt-6 border-t border-border-subtle"
                                    />
                                ) : null}
                            </div>
                        </section>
                    </section>
                </div>
            </DashboardLayout>
            <ResolveEscalationModal
                open={isResolveModalOpen}
                onClose={() => {
                    if (resolveSubmitting) return;
                    setIsResolveModalOpen(false);
                    setSelectedCaseForResolve(null);
                }}
                caseReference={selectedCaseForResolve?.reference || ""}
                onConfirm={handleConfirmResolve}
                isSubmitting={resolveSubmitting}
            />
            <EscalateTransferModal
                open={isEscalateModalOpen}
                onClose={() => {
                    if (escalateSubmitting) return;
                    setIsEscalateModalOpen(false);
                    setSelectedCaseForEscalate(null);
                }}
                caseReference={selectedCaseForEscalate?.reference || ""}
                onConfirm={handleConfirmEscalate}
                isSubmitting={escalateSubmitting}
            />
        </RouteGuard>
    );
}
