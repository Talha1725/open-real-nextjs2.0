"use client";

import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { RouteGuard } from "@/components/auth/route-guard";
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { PageHeader } from "@/components/dashboard/page-header";
import { Pagination } from "@/components/dashboard/pagination";
import { StatusPill } from "@/components/common/status-pill";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/components/ui/toast";
import { fetchAdminAuditLogs, fetchAdminUserDetail } from "@/lib/api/admin";
import { ApiRequestError } from "@/lib/api/auth-get";
import { exportAuditLogsAsCsv, exportAuditLogsAsPrintablePdf } from "@/lib/utils/admin-audit-export";
import { formatDateTimeUtc, formatEnumLabel } from "@/lib/utils/format";
import type { AuditLogDateFilter, AuditLogRow, AuditLogTone, BackendAuditLogItem } from "@/types/admin";
import { Download, Search, X } from "lucide-react";
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from "@/components/ui/tooltip";

const STATUS_FILTER_OPTIONS = [
    { value: "ALL_STATUS", label: "All Status" },
    { value: "success", label: "Approved" },
    { value: "error", label: "Rejected" },
    { value: "warning", label: "Request Changes" },
    { value: "info", label: "Other" },
] as const;

const DATE_FILTER_OPTIONS: Array<{ value: AuditLogDateFilter; label: string }> = [
    { value: "ALL_TIME", label: "All Date" },
    { value: "LAST_24_HOURS", label: "Last 24 Hours" },
    { value: "LAST_7_DAYS", label: "Last 7 Days" },
    { value: "LAST_30_DAYS", label: "Last 30 Days" },
];

function resolveActionTone(action: string): AuditLogTone {
    const upper = action.toUpperCase();
    if (
        upper.includes("REJECT")
        || upper.includes("FAILED")
        || upper.includes("SUSPENDED")
        || upper.includes("DEACTIVATED")
        || upper.includes("CANCELLED")
    ) {
        return "error";
    }
    if (upper.includes("ESCALATED") || upper.includes("REVIEW")) {
        return "warning";
    }
    if (
        upper.includes("APPROVED")
        || upper.includes("CONFIRMED")
        || upper.includes("CREATED")
        || upper.includes("SUBMITTED")
        || upper.includes("UPDATED")
        || upper.includes("FINALIZED")
        || upper.includes("REACTIVATED")
    ) {
        return "success";
    }
    return "info";
}

type ResolvedUser = { fullName?: string | null; email?: string | null };

function isLikelyUuid(value: string | undefined | null): boolean {
    if (!value) return false;
    return value.includes("-") && value.length > 20;
}

function buildTargetLabel(
    item: BackendAuditLogItem,
    resolvedUsers: Record<string, ResolvedUser>,
): { label: string; raw?: string } {
    const targetType = item.targetType ? formatEnumLabel(item.targetType) : "—";
    if (!item.targetId) return { label: targetType };

    const normalizedType = (item.targetType ?? "").toUpperCase();
    if (normalizedType.includes("USER")) {
        const user = resolvedUsers[item.targetId];
        const display = user?.fullName || user?.email;
        if (display) {
            return { label: `${targetType} (${display})`, raw: item.targetId };
        }
    }

    // If it's a UUID, shorten it for the main label
    const shortId = isLikelyUuid(item.targetId) ? `${item.targetId.slice(0, 8)}...` : item.targetId;

    return {
        label: `${targetType} (${shortId})`,
        raw: item.targetId
    };
}

function mapAuditItem(
    item: BackendAuditLogItem,
    resolvedUsers: Record<string, ResolvedUser>,
): AuditLogRow {
    const targetInfo = buildTargetLabel(item, resolvedUsers);
    const actorId = item.actorId || "System";
    const resolvedActor = actorId !== "System" ? resolvedUsers[actorId] : undefined;
    const actorName =
        item.actor?.fullName
        || item.actor?.email
        || resolvedActor?.fullName
        || resolvedActor?.email;

    // Shorten actorId if it's a UUID and no name is available
    const displayedActor =
        actorName
        || (isLikelyUuid(actorId) ? `User (${actorId.slice(0, 8)}...)` : actorId);

    return {
        id: item.id,
        timestamp: item.createdAt,
        actor: displayedActor,
        actorRaw: actorId !== "System" ? actorId : undefined,
        action: formatEnumLabel(item.action),
        tone: resolveActionTone(item.action),
        target: targetInfo.label,
        targetRaw: targetInfo.raw,
        ipAddress: item.ipAddress || "—",
    };
}

function getDateFilterStart(dateFilter: AuditLogDateFilter): string | undefined {
    if (dateFilter === "ALL_TIME") return undefined;
    const now = Date.now();
    const ms = dateFilter === "LAST_24_HOURS"
        ? 24 * 60 * 60 * 1000
        : dateFilter === "LAST_7_DAYS"
            ? 7 * 24 * 60 * 60 * 1000
            : 30 * 24 * 60 * 60 * 1000;
    return new Date(now - ms).toISOString();
}

export default function AdminAuditLogsPage() {
    const { toast } = useToast();
    const requestIdRef = useRef(0);
    const resolvedUsersRef = useRef<Record<string, ResolvedUser>>({});
    const [searchQuery, setSearchQuery] = useState("");
    const [statusFilter, setStatusFilter] = useState<(typeof STATUS_FILTER_OPTIONS)[number]["value"]>("ALL_STATUS");
    const [dateFilter, setDateFilter] = useState<AuditLogDateFilter>("ALL_TIME");
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState(10);
    const [rows, setRows] = useState<AuditLogRow[]>([]);
    const [exportRows, setExportRows] = useState<AuditLogRow[]>([]);
    const [totalItems, setTotalItems] = useState(0);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const hasLoadedOnceRef = useRef(false);
    const deferredSearchQuery = useDeferredValue(searchQuery);

    useEffect(() => {
        let isMounted = true;
        const requestId = ++requestIdRef.current;

        const loadAuditLogs = async () => {
            if (!hasLoadedOnceRef.current) {
                setLoading(true);
            } else {
                setRefreshing(true);
            }
            setError(null);
            const normalizedSearch = deferredSearchQuery.trim();
            const startDate = getDateFilterStart(dateFilter);
            const category = statusFilter !== "ALL_STATUS" ? statusFilter : undefined;

            try {
                const response = await fetchAdminAuditLogs({
                    page: currentPage,
                    limit: itemsPerPage,
                    search: normalizedSearch || undefined,
                    startDate,
                    category,
                });

                if (!isMounted || requestId !== requestIdRef.current) return;
                const items = Array.isArray(response.data) ? response.data : [];

                // Resolve missing actor/target display names with lightweight, cached lookups.
                const idsToResolve = new Set<string>();
                for (const item of items) {
                    if (item.actorId && item.actorId !== "System" && !resolvedUsersRef.current[item.actorId] && isLikelyUuid(item.actorId)) {
                        if (!item.actor?.fullName && !item.actor?.email) idsToResolve.add(item.actorId);
                    }
                    if (item.targetId && !resolvedUsersRef.current[item.targetId] && isLikelyUuid(item.targetId)) {
                        const type = (item.targetType ?? "").toUpperCase();
                        if (type.includes("USER")) idsToResolve.add(item.targetId);
                    }
                }

                if (idsToResolve.size > 0) {
                    const ids = Array.from(idsToResolve).slice(0, 20);
                    const results = await Promise.all(
                        ids.map(async (id) => {
                            try {
                                const detail = await fetchAdminUserDetail(id);
                                return { id, fullName: detail.fullName, email: detail.email } satisfies ResolvedUser & { id: string };
                            } catch {
                                return null;
                            }
                        }),
                    );
                    if (!isMounted || requestId !== requestIdRef.current) return;
                    for (const r of results) {
                        if (!r) continue;
                        resolvedUsersRef.current[r.id] = { fullName: r.fullName, email: r.email };
                    }
                }

                const mappedAll = items.map((item) => mapAuditItem(item, resolvedUsersRef.current));
                const needle = normalizedSearch.toLowerCase();
                const mapped = needle
                    ? mappedAll.filter((row) => {
                        const blob = [row.actor, row.action, row.target, row.ipAddress]
                            .filter(Boolean)
                            .join(" ")
                            .toLowerCase();
                        return blob.includes(needle);
                    })
                    : mappedAll;
                setRows(mapped);
                setExportRows(mapped);
                setTotalItems(response.meta?.total ?? mapped.length);
                hasLoadedOnceRef.current = true;
            } catch (err) {
                if (!isMounted || requestId !== requestIdRef.current) return;
                if (err instanceof ApiRequestError && err.status === 403) {
                    setError("You do not have permission to access audit logs.");
                } else {
                    setError("Unable to load audit logs right now.");
                }
                setRows([]);
                setExportRows([]);
                setTotalItems(0);
                hasLoadedOnceRef.current = true;
            } finally {
                if (isMounted && requestId === requestIdRef.current) {
                    setLoading(false);
                    setRefreshing(false);
                }
            }
        };

        void loadAuditLogs();

        return () => {
            isMounted = false;
        };
    }, [currentPage, dateFilter, deferredSearchQuery, itemsPerPage, statusFilter]);

    const totalPages = useMemo(() => Math.max(1, Math.ceil(totalItems / itemsPerPage)), [itemsPerPage, totalItems]);
    const safePage = Math.min(currentPage, totalPages);
    const pagedRows = rows;

    const handlePdfExport = () => {
        const didOpen = exportAuditLogsAsPrintablePdf(exportRows);
        toast({
            variant: didOpen ? "info" : "warning",
            title: didOpen ? "PDF export" : "Popup blocked",
            description: didOpen
                ? "Print dialog opened for the filtered audit log."
                : "Allow popups in your browser to print the audit log.",
        });
    };

    const handleCsvExport = () => {
        exportAuditLogsAsCsv(exportRows);
        toast({
            variant: "success",
            title: "CSV exported",
            description: `${exportRows.length} audit log rows exported.`,
        });
    };

    return (
        <RouteGuard requiredRole="ADMIN">
            <DashboardLayout>
                <div className="px-4 md:px-8 pt-4 md:pt-12 pb-20 md:pb-24 w-full flex flex-col min-h-[calc(100vh-64px)]">
                    <TooltipProvider>
                        <section className="rounded-2xl">
                            <PageHeader
                                title="Audit Log"
                                description="Compliance and traceability"
                                action={(
                                    <div className="flex items-center gap-3">
                                        <Button
                                            variant="outline"
                                            className="h-10 rounded-xl border-primary-base/60 px-4 text-primary-base hover:bg-primary-base/10"
                                            onClick={handlePdfExport}
                                        >
                                            <Download size={14} />
                                            PDF
                                        </Button>
                                        <Button
                                            variant="outline"
                                            className="h-10 rounded-xl border-primary-base/60 px-4 text-primary-base hover:bg-primary-base/10"
                                            onClick={handleCsvExport}
                                        >
                                            <Download size={14} />
                                            CSV
                                        </Button>
                                    </div>
                                )}
                            />

                            <div className="mt-6 rounded-[24px] border border-border-subtle bg-card p-3 md:p-4">
                                <div className="flex flex-col gap-3 md:flex-row md:items-center">
                                    <div className="relative flex-1">
                                        <span className="sr-only">Search audit log</span>
                                        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-txt-muted" />
                                        <input
                                            value={searchQuery}
                                            onChange={(event) => {
                                                setCurrentPage(1);
                                                setSearchQuery(event.target.value);
                                            }}
                                            placeholder="Search actor, action or target"
                                            className="h-11 w-full rounded-lg border border-white/20 bg-input-bg pl-10 pr-10 text-sm text-white placeholder:text-txt-muted outline-none transition focus:border-border-focus"
                                        />
                                        {searchQuery ? (
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    setSearchQuery("");
                                                    setCurrentPage(1);
                                                }}
                                                className="absolute right-3 top-1/2 -translate-y-1/2 text-txt-muted hover:text-white transition"
                                            >
                                                <X size={16} />
                                            </button>
                                        ) : null}
                                    </div>

                                    <Select
                                        options={STATUS_FILTER_OPTIONS.map((option) => ({ ...option }))}
                                        value={statusFilter}
                                        onChange={(value) => {
                                            setCurrentPage(1);
                                            setStatusFilter(value as (typeof STATUS_FILTER_OPTIONS)[number]["value"]);
                                        }}
                                        className="h-11 rounded-lg border-white/20 text-sm text-txt-secondary"
                                        containerClassName="md:w-40"
                                    />

                                    <Select
                                        options={DATE_FILTER_OPTIONS}
                                        value={dateFilter}
                                        onChange={(value) => {
                                            setCurrentPage(1);
                                            setDateFilter(value as AuditLogDateFilter);
                                        }}
                                        className="h-11 rounded-lg border-white/20 text-sm text-txt-secondary"
                                        containerClassName="md:w-44"
                                    />
                                </div>

                                <div className="relative mt-3 overflow-hidden rounded-[18px] border border-white/10">
                                    {refreshing ? (
                                        <div className="pointer-events-none absolute inset-x-0 top-1/2 z-10 flex -translate-y-1/2 justify-center px-4">
                                            <span
                                                aria-live="polite"
                                                className="rounded-full border border-white/10 bg-surface/95 px-3 py-1 text-xs text-txt-muted shadow-sm backdrop-blur-sm"
                                            >
                                                Updating...
                                            </span>
                                        </div>
                                    ) : null}
                                    <Table className="min-w-[920px] border-collapse">
                                        <TableHeader className="[&_tr]:border-b-0">
                                            <TableRow className="bg-primary-base/25 text-left text-[11px] uppercase tracking-wide text-txt-secondary hover:bg-primary-base/25">
                                                <TableHead className="h-auto px-4 py-3 font-semibold">Timestamp</TableHead>
                                                <TableHead className="h-auto px-4 py-3 font-semibold">Actor</TableHead>
                                                <TableHead className="h-auto px-4 py-3 font-semibold">Action</TableHead>
                                                <TableHead className="h-auto px-4 py-3 font-semibold">Target</TableHead>
                                                <TableHead className="h-auto px-4 py-3 font-semibold">IP</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {loading && pagedRows.length === 0 ? (
                                                <TableRow className="border-t border-white/10 hover:bg-transparent">
                                                    <TableCell colSpan={5} className="px-4 py-12 text-center text-sm text-txt-muted">
                                                        Loading audit records...
                                                    </TableCell>
                                                </TableRow>
                                            ) : null}
                                            {error ? (
                                                <TableRow className="border-t border-white/10 hover:bg-transparent">
                                                    <TableCell colSpan={5} className="px-4 py-12 text-center text-sm text-error-base">
                                                        {error}
                                                    </TableCell>
                                                </TableRow>
                                            ) : null}
                                            {pagedRows.map((row: AuditLogRow) => (
                                                <TableRow
                                                    key={row.id}
                                                    className="border-t border-white/10 text-sm text-white/90 hover:bg-white/[0.03]"
                                                >
                                                    <TableCell className="px-4 py-4 font-medium text-white/80">
                                                        {formatDateTimeUtc(row.timestamp)}
                                                    </TableCell>
                                                    <TableCell className="px-4 py-4 font-medium text-white">
                                                        {row.actorRaw ? (
                                                            <Tooltip>
                                                                <TooltipTrigger asChild>
                                                                    <span className="cursor-default border-b border-dotted border-white/20">{row.actor}</span>
                                                                </TooltipTrigger>
                                                                <TooltipContent side="top">
                                                                    {row.actorRaw}
                                                                </TooltipContent>
                                                            </Tooltip>
                                                        ) : (
                                                            row.actor
                                                        )}
                                                    </TableCell>
                                                    <TableCell className="px-4 py-4">
                                                        <StatusPill label={row.action} tone={row.tone} />
                                                    </TableCell>
                                                    <TableCell className="px-4 py-4 text-white/80">
                                                        {row.targetRaw ? (
                                                            <Tooltip>
                                                                <TooltipTrigger asChild>
                                                                    <span className="cursor-default border-b border-dotted border-white/20">{row.target}</span>
                                                                </TooltipTrigger>
                                                                <TooltipContent side="top">
                                                                    {row.targetRaw}
                                                                </TooltipContent>
                                                            </Tooltip>
                                                        ) : (
                                                            row.target
                                                        )}
                                                    </TableCell>
                                                    <TableCell className="px-4 py-4 text-white/80">
                                                        {row.ipAddress}
                                                    </TableCell>
                                                </TableRow>
                                            ))}
                                            {pagedRows.length === 0 && !loading && !error ? (
                                                <TableRow className="border-t border-white/10 hover:bg-transparent">
                                                    <TableCell colSpan={5} className="px-4 py-12 text-center text-sm text-txt-muted">
                                                        No audit records match the current filters.
                                                    </TableCell>
                                                </TableRow>
                                            ) : null}
                                        </TableBody>
                                    </Table>
                                </div>

                                <Pagination
                                    totalItems={totalItems}
                                    itemsPerPage={itemsPerPage}
                                    currentPage={safePage}
                                    onPageChange={setCurrentPage}
                                    onItemsPerPageChange={(count) => {
                                        setItemsPerPage(count);
                                        setCurrentPage(1);
                                    }}
                                    itemsLabel="Audit Log"
                                    className="mt-5 border-t border-white/10 pt-5 text-xs"
                                />
                            </div>
                        </section>
                    </TooltipProvider>
                </div>
            </DashboardLayout>
        </RouteGuard>
    );
}
