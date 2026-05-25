"use client";

import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { RouteGuard } from "@/components/auth/route-guard";
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { PageHeader } from "@/components/dashboard/page-header";
import { Pagination } from "@/components/dashboard/pagination";
import { StatusPill } from "@/components/common/status-pill";
import { Button } from "@/components/ui/button";
import { FormModal } from "@/components/ui/form-modal";
import { Select } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/components/ui/toast";
import {
    confirmAdminInvestmentRequest,
    failAdminInvestmentRequest,
    fetchAdminInvestmentRequestDetail,
    fetchAdminInvestmentRequests,
} from "@/lib/api/admin";
import { ApiRequestError } from "@/lib/api/auth-get";
import { exportTableRowsAsCsv, exportTableRowsAsPrintablePdf } from "@/lib/utils/kyc-export";
import { cn } from "@/lib/utils";
import { formatCurrency, formatDateTimeUtc } from "@/lib/utils/format";
import type {
    BackendAdminInvestmentRequestDetail,
    BackendAdminInvestmentRequestListItem,
    DateFilter,
    RequestRow,
    RequestStatus,
    TimelineItem,
} from "@/types/admin";
import type { StatusTone } from "@/types/status-pill";
import { Download, Search } from "lucide-react";

const STATUS_FILTER_OPTIONS = [
    { value: "ALL_STATUS", label: "All Status" },
    { value: "PENDING_PAYMENT_CONFIRMATION", label: "Pending Payment Confirmation" },
    { value: "CONFIRMED", label: "Completed" },
    { value: "REQUEST_CREATED", label: "Created" },
    { value: "FAILED", label: "Failed" },
    { value: "EXPIRED", label: "Expired" },
] as const;

const DATE_FILTER_OPTIONS: Array<{ value: DateFilter; label: string }> = [
    { value: "ALL_DATE", label: "All Date" },
    { value: "LAST_24_HOURS", label: "Last 24 Hours" },
    { value: "LAST_7_DAYS", label: "Last 7 Days" },
    { value: "LAST_30_DAYS", label: "Last 30 Days" },
];

const STATUS_LABELS: Record<RequestStatus, string> = {
    PENDING_PAYMENT_CONFIRMATION: "Pending Payment Confirmation",
    CONFIRMED: "Completed",
    REQUEST_CREATED: "Created",
    FAILED: "Failed",
    EXPIRED: "Expired",
};

function matchesDateFilter(isoTimestamp: string, dateFilter: DateFilter): boolean {
    if (dateFilter === "ALL_DATE") return true;

    const timestamp = new Date(isoTimestamp).getTime();
    if (Number.isNaN(timestamp)) return false;

    const now = Date.now();
    const diff = now - timestamp;
    if (dateFilter === "LAST_24_HOURS") return diff <= 24 * 60 * 60 * 1000;
    if (dateFilter === "LAST_7_DAYS") return diff <= 7 * 24 * 60 * 60 * 1000;
    return diff <= 30 * 24 * 60 * 60 * 1000;
}

function getRequestStatusTone(status: RequestStatus): StatusTone {
    if (status === "PENDING_PAYMENT_CONFIRMATION") return "warning";
    if (status === "CONFIRMED") return "success";
    if (status === "REQUEST_CREATED") return "info";
    if (status === "FAILED") return "neutral";
    return "error";
}

function addMinutes(isoTimestamp: string, minutes: number): string {
    const timestamp = new Date(isoTimestamp).getTime();
    if (Number.isNaN(timestamp)) return isoTimestamp;
    return new Date(timestamp + minutes * 60 * 1000).toISOString();
}

function buildFallbackTimeline(row: RequestRow): TimelineItem[] {
    const base = row.updatedAt;
    if (row.status === "REQUEST_CREATED") {
        return [{
            label: "Created",
            tone: "info",
            timestamp: base,
            note: "Request submitted",
        }];
    }
    if (row.status === "PENDING_PAYMENT_CONFIRMATION") {
        return [
            { label: "Created", tone: "info", timestamp: addMinutes(base, -30), note: "Request submitted" },
            { label: "Pending Payment Confirmation", tone: "warning", timestamp: base, note: "Payment initiated" },
        ];
    }
    if (row.status === "CONFIRMED") {
        return [
            { label: "Created", tone: "info", timestamp: addMinutes(base, -120), note: "Request submitted" },
            { label: "Pending Payment Confirmation", tone: "warning", timestamp: addMinutes(base, -90), note: "Payment initiated" },
            { label: "Payment Confirmed", tone: "success", timestamp: addMinutes(base, -15), note: "Wire received and verified" },
            { label: "Completed", tone: "success", timestamp: base, note: "Request completed" },
        ];
    }
    if (row.status === "FAILED") {
        return [
            { label: "Created", tone: "info", timestamp: addMinutes(base, -90), note: "Request submitted" },
            { label: "Pending Payment Confirmation", tone: "warning", timestamp: addMinutes(base, -40), note: "Payment initiated" },
            { label: "Failed", tone: "neutral", timestamp: base, note: "Verification failed" },
        ];
    }
    return [
        { label: "Created", tone: "info", timestamp: addMinutes(base, -120), note: "Request submitted" },
        { label: "Pending Payment Confirmation", tone: "warning", timestamp: addMinutes(base, -60), note: "Payment initiated" },
        { label: "Expired", tone: "error", timestamp: base, note: "Payment window elapsed" },
    ];
}

function mapApiRequest(item: BackendAdminInvestmentRequestListItem): RequestRow {
    return {
        id: item.id,
        requestId: item.referenceNumber || item.id,
        user: item.user?.fullName || item.user?.email || "Unknown User",
        opportunity: item.opportunityTitle || "Unknown Opportunity",
        amount: Number(item.amount || 0),
        currency: item.currency || "USD",
        status: item.status,
        updatedAt: item.createdAt,
    };
}

function normalizeHistory(statusHistory: unknown): Array<{ status: RequestStatus; timestamp: string; reason?: string }> {
    if (!Array.isArray(statusHistory)) return [];
    return statusHistory.reduce<Array<{ status: RequestStatus; timestamp: string; reason?: string }>>((acc, item) => {
        if (!item || typeof item !== "object") return acc;
        const candidate = item as { status?: unknown; timestamp?: unknown; reason?: unknown };
        const status = candidate.status;
        const timestamp = candidate.timestamp;

        if (
            status !== "REQUEST_CREATED"
            && status !== "PENDING_PAYMENT_CONFIRMATION"
            && status !== "CONFIRMED"
            && status !== "FAILED"
            && status !== "EXPIRED"
        ) {
            return acc;
        }
        if (typeof timestamp !== "string" || !timestamp) return acc;

        acc.push({
            status,
            timestamp,
            reason: typeof candidate.reason === "string" ? candidate.reason : undefined,
        });
        return acc;
    }, []);
}

function buildTimelineFromDetail(detail: BackendAdminInvestmentRequestDetail, fallback: RequestRow): TimelineItem[] {
    const entries = normalizeHistory(detail.statusHistory);
    if (entries.length === 0) {
        return buildFallbackTimeline(fallback);
    }

    const byTime = [...entries].sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());

    return byTime.map((item) => {
        const label = STATUS_LABELS[item.status];
        const tone = getRequestStatusTone(item.status);
        const note = item.reason
            ? item.reason
            : item.status === "REQUEST_CREATED"
                ? "Request submitted"
                : item.status === "PENDING_PAYMENT_CONFIRMATION"
                    ? "Payment initiated"
                    : item.status === "CONFIRMED"
                        ? "Wire received and verified"
                        : item.status === "FAILED"
                            ? "Verification failed"
                            : "Payment window elapsed";

        return {
            label,
            tone,
            timestamp: item.timestamp,
            note,
        };
    });
}

function matchesSearch(row: RequestRow, normalizedQuery: string): boolean {
    if (!normalizedQuery) return true;
    const statusLabel = STATUS_LABELS[row.status].toLowerCase();
    return (
        row.requestId.toLowerCase().includes(normalizedQuery)
        || row.user.toLowerCase().includes(normalizedQuery)
        || row.opportunity.toLowerCase().includes(normalizedQuery)
        || statusLabel.includes(normalizedQuery)
    );
}

export default function AdminRequestsMonitorPage() {
    const { toast } = useToast();
    const [searchQuery, setSearchQuery] = useState("");
    const [statusFilter, setStatusFilter] = useState<(typeof STATUS_FILTER_OPTIONS)[number]["value"]>("ALL_STATUS");
    const [dateFilter, setDateFilter] = useState<DateFilter>("ALL_DATE");
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState(10);
    const [rows, setRows] = useState<RequestRow[]>([]);
    const [filteredRows, setFilteredRows] = useState<RequestRow[]>([]);
    const [totalItems, setTotalItems] = useState(0);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [selectedRow, setSelectedRow] = useState<RequestRow | null>(null);
    const [selectedDetail, setSelectedDetail] = useState<BackendAdminInvestmentRequestDetail | null>(null);
    const [detailLoading, setDetailLoading] = useState(false);
    const [detailError, setDetailError] = useState<string | null>(null);
    const [requestAction, setRequestAction] = useState<"confirm" | "fail" | null>(null);
    const hasLoadedServerModeRef = useRef(false);
    const hasLoadedClientModeRef = useRef(false);
    const prefetchedDetailsRef = useRef<Record<string, BackendAdminInvestmentRequestDetail>>({});
    const detailPromisesRef = useRef<Record<string, Promise<BackendAdminInvestmentRequestDetail>>>({});
    const deferredSearchQuery = useDeferredValue(searchQuery);
    const isClientFilterMode = Boolean(deferredSearchQuery.trim()) || dateFilter !== "ALL_DATE";

    const preloadDetail = (requestId: string): Promise<BackendAdminInvestmentRequestDetail> => {
        const prefetched = prefetchedDetailsRef.current[requestId];
        if (prefetched) return Promise.resolve(prefetched);

        const activePromise = detailPromisesRef.current[requestId];
        if (activePromise) return activePromise;

        const nextPromise = fetchAdminInvestmentRequestDetail(requestId)
            .then((detail) => {
                prefetchedDetailsRef.current[requestId] = detail;
                return detail;
            })
            .finally(() => {
                delete detailPromisesRef.current[requestId];
            });

        detailPromisesRef.current[requestId] = nextPromise;
        return nextPromise;
    };

    useEffect(() => {
        if (isClientFilterMode) return;
        let isMounted = true;

        const loadServerPage = async () => {
            if (!hasLoadedServerModeRef.current) {
                setLoading(true);
            } else {
                setRefreshing(true);
            }
            setError(null);

            try {
                const response = await fetchAdminInvestmentRequests({
                    page: currentPage,
                    limit: itemsPerPage,
                    status: statusFilter === "ALL_STATUS" ? undefined : statusFilter,
                });

                if (!isMounted) return;
                const mapped = response.data.map(mapApiRequest);
                setRows(mapped);
                setFilteredRows([]);
                setTotalItems(response.meta?.total ?? mapped.length);
                void Promise.allSettled(mapped.map((item) => preloadDetail(item.id)));
                hasLoadedServerModeRef.current = true;
            } catch (err) {
                if (!isMounted) return;
                if (err instanceof ApiRequestError && err.status === 403) {
                    setError("You do not have permission to access investment requests.");
                } else {
                    setError("Unable to load investment requests right now.");
                }
                setRows([]);
                setFilteredRows([]);
                setTotalItems(0);
            } finally {
                if (isMounted) {
                    setLoading(false);
                    setRefreshing(false);
                }
            }
        };

        void loadServerPage();

        return () => {
            isMounted = false;
        };
    }, [currentPage, isClientFilterMode, itemsPerPage, statusFilter]);

    useEffect(() => {
        if (!isClientFilterMode) return;
        let isMounted = true;

        const loadFilteredDataset = async () => {
            if (!hasLoadedClientModeRef.current) {
                setLoading(true);
            } else {
                setRefreshing(true);
            }
            setError(null);

            try {
                const pageSize = 100;
                const firstPage = await fetchAdminInvestmentRequests({
                    page: 1,
                    limit: pageSize,
                    status: statusFilter === "ALL_STATUS" ? undefined : statusFilter,
                });
                let allItems = [...firstPage.data];
                const pageCount = Math.min(firstPage.meta?.totalPages ?? 1, 20);

                for (let page = 2; page <= pageCount; page += 1) {
                    const nextPage = await fetchAdminInvestmentRequests({
                        page,
                        limit: pageSize,
                        status: statusFilter === "ALL_STATUS" ? undefined : statusFilter,
                    });
                    allItems = allItems.concat(nextPage.data);
                }

                if (!isMounted) return;

                const normalizedQuery = deferredSearchQuery.trim().toLowerCase();
                const mappedRows = allItems.map(mapApiRequest);
                const result = mappedRows.filter((row) => {
                    if (!matchesDateFilter(row.updatedAt, dateFilter)) return false;
                    return matchesSearch(row, normalizedQuery);
                });

                setRows([]);
                setFilteredRows(result);
                setTotalItems(result.length);
                void Promise.allSettled(result.slice(0, itemsPerPage).map((item) => preloadDetail(item.id)));
                hasLoadedClientModeRef.current = true;
            } catch (err) {
                if (!isMounted) return;
                if (err instanceof ApiRequestError && err.status === 403) {
                    setError("You do not have permission to access investment requests.");
                } else {
                    setError("Unable to load investment requests right now.");
                }
                setRows([]);
                setFilteredRows([]);
                setTotalItems(0);
            } finally {
                if (isMounted) {
                    setLoading(false);
                    setRefreshing(false);
                }
            }
        };

        void loadFilteredDataset();

        return () => {
            isMounted = false;
        };
    }, [dateFilter, deferredSearchQuery, isClientFilterMode, itemsPerPage, statusFilter]);

    useEffect(() => {
        if (!selectedRow) return;
        const prefetched = prefetchedDetailsRef.current[selectedRow.id];
        if (prefetched) {
            setSelectedDetail(prefetched);
            setDetailLoading(false);
            setDetailError(null);
            return;
        }

        let isMounted = true;
        const loadDetail = async () => {
            setDetailLoading(true);
            setDetailError(null);
            try {
                const detail = await preloadDetail(selectedRow.id);
                if (!isMounted) return;
                setSelectedDetail(detail);
            } catch (err) {
                if (!isMounted) return;
                if (err instanceof ApiRequestError && err.status === 403) {
                    setDetailError("You do not have permission to view request details.");
                } else {
                    setDetailError("Unable to load request detail right now.");
                }
                setSelectedDetail(null);
            } finally {
                if (isMounted) setDetailLoading(false);
            }
        };

        void loadDetail();

        return () => {
            isMounted = false;
        };
    }, [selectedRow]);

    const totalPages = useMemo(() => Math.max(1, Math.ceil(totalItems / itemsPerPage)), [itemsPerPage, totalItems]);
    const safePage = Math.min(currentPage, totalPages);
    const pagedRows = useMemo(() => {
        if (!isClientFilterMode) return rows;
        const start = (safePage - 1) * itemsPerPage;
        return filteredRows.slice(start, start + itemsPerPage);
    }, [filteredRows, isClientFilterMode, itemsPerPage, rows, safePage]);
    const exportRows = useMemo(() => (isClientFilterMode ? filteredRows : rows), [filteredRows, isClientFilterMode, rows]);
    const selectedTimeline = useMemo(() => {
        if (!selectedRow) return [];
        if (selectedDetail) {
            return buildTimelineFromDetail(selectedDetail, selectedRow);
        }
        return buildFallbackTimeline(selectedRow);
    }, [selectedDetail, selectedRow]);
    const selectedRequestCanBeReviewed = selectedRow
        ? selectedRow.status !== "CONFIRMED" && selectedRow.status !== "FAILED" && selectedRow.status !== "EXPIRED"
        : false;

    const handleCsvExport = () => {
        const csvRows = exportRows.map((row) => ({
            requestId: row.requestId,
            user: row.user,
            opportunity: row.opportunity,
            amount: formatCurrency(row.amount, row.currency, 2),
            status: STATUS_LABELS[row.status],
            updatedAt: formatDateTimeUtc(row.updatedAt),
        }));

        exportTableRowsAsCsv(
            csvRows,
            [
                { header: "Request ID", accessor: (row) => row.requestId },
                { header: "User", accessor: (row) => row.user },
                { header: "Opportunity", accessor: (row) => row.opportunity },
                { header: "Amount", accessor: (row) => row.amount },
                { header: "Status", accessor: (row) => row.status },
                { header: "Last Updated", accessor: (row) => row.updatedAt },
            ],
            "requests-monitor",
        );

        toast({
            variant: "success",
            title: "CSV exported",
            description: `${exportRows.length} request rows exported.`,
        });
    };

    const handlePdfExport = () => {
        const pdfRows = exportRows.map((row) => ({
            requestId: row.requestId,
            user: row.user,
            opportunity: row.opportunity,
            amount: formatCurrency(row.amount, row.currency, 2),
            status: STATUS_LABELS[row.status],
            updatedAt: formatDateTimeUtc(row.updatedAt),
        }));

        const didOpen = exportTableRowsAsPrintablePdf(
            pdfRows,
            [
                { header: "Request ID", accessor: (row) => row.requestId },
                { header: "User", accessor: (row) => row.user },
                { header: "Opportunity", accessor: (row) => row.opportunity },
                { header: "Amount", accessor: (row) => row.amount },
                { header: "Status", accessor: (row) => row.status },
                { header: "Last Updated", accessor: (row) => row.updatedAt },
            ],
            "Requests Monitor",
        );

        toast({
            variant: didOpen ? "info" : "warning",
            title: didOpen ? "PDF export" : "Popup blocked",
            description: didOpen
                ? "Print dialog opened for the filtered requests."
                : "Allow popups in your browser to print the requests monitor.",
        });
    };

    const refreshSelectedRequest = async (requestId: string) => {
        const detail = await fetchAdminInvestmentRequestDetail(requestId);
        prefetchedDetailsRef.current[requestId] = detail;

        const nextRow: RequestRow = {
            id: detail.id,
            requestId: detail.referenceNumber || detail.id,
            user: detail.user?.fullName || detail.user?.email || "Unknown User",
            opportunity: detail.opportunity?.title || "Unknown Opportunity",
            amount: Number(detail.amount || 0),
            currency: detail.currency || "USD",
            status: detail.status,
            updatedAt: detail.updatedAt || detail.createdAt,
        };

        setSelectedRow(nextRow);
        setSelectedDetail(detail);
        setRows((current) => current.map((row) => (row.id === requestId ? nextRow : row)));
        setFilteredRows((current) => current.map((row) => (row.id === requestId ? nextRow : row)));
    };

    const handleRequestAction = async (action: "confirm" | "fail") => {
        if (!selectedRow) return;

        const reason = action === "fail"
            ? window.prompt("Enter rejection reason")
            : null;

        if (action === "fail" && !reason?.trim()) return;

        setRequestAction(action);
        try {
            if (action === "confirm") {
                await confirmAdminInvestmentRequest(selectedRow.id);
            } else {
                await failAdminInvestmentRequest(selectedRow.id, reason!.trim());
            }

            await refreshSelectedRequest(selectedRow.id);
            toast({
                variant: "success",
                title: action === "confirm" ? "Payment confirmed" : "Request rejected",
                description: action === "confirm"
                    ? "The investment request was confirmed successfully."
                    : "The investment request was rejected with the provided reason.",
            });
        } catch (err) {
            toast({
                variant: "error",
                title: action === "confirm" ? "Confirm failed" : "Reject failed",
                description: err instanceof Error ? err.message : "Unable to update this request right now.",
            });
        } finally {
            setRequestAction(null);
        }
    };

    return (
        <RouteGuard requiredRole="ADMIN">
            <DashboardLayout>
                <div className="px-4 md:px-8 pt-4 md:pt-12 pb-20 md:pb-24 w-full flex flex-col min-h-[calc(100vh-64px)]">
                    <section className="rounded-2xl">
                        <PageHeader
                            title="Requests Monitor"
                            description="Track investment request lifecycle"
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
                                <label className="relative flex-1">
                                    <span className="sr-only">Search requests monitor</span>
                                    <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-txt-muted" />
                                    <input
                                        value={searchQuery}
                                        onChange={(event) => {
                                            setCurrentPage(1);
                                            setSearchQuery(event.target.value);
                                        }}
                                        placeholder="Search"
                                        className="h-11 w-full rounded-lg border border-white/20 bg-input-bg pl-10 pr-3 text-sm text-white placeholder:text-txt-muted outline-none transition focus:border-border-focus"
                                    />
                                </label>

                                <Select
                                    options={STATUS_FILTER_OPTIONS.map((option) => ({ ...option }))}
                                    value={statusFilter}
                                    onChange={(value) => {
                                        setCurrentPage(1);
                                        setStatusFilter(value as (typeof STATUS_FILTER_OPTIONS)[number]["value"]);
                                    }}
                                    className="h-11 rounded-lg border-white/20 text-sm text-txt-secondary"
                                    containerClassName="md:w-56"
                                />

                                <Select
                                    options={DATE_FILTER_OPTIONS}
                                    value={dateFilter}
                                    onChange={(value) => {
                                        setCurrentPage(1);
                                        setDateFilter(value as DateFilter);
                                    }}
                                    className="h-11 rounded-lg border-white/20 text-sm text-txt-secondary"
                                    containerClassName="md:w-44"
                                />
                                {refreshing ? (
                                    <span className="text-xs text-txt-muted">Updating...</span>
                                ) : null}
                            </div>

                            <div className="mt-3 overflow-hidden rounded-[18px] border border-white/10">
                                <Table className="min-w-[960px] border-collapse">
                                    <TableHeader className="[&_tr]:border-b-0">
                                        <TableRow className="bg-primary-base/25 text-left text-[11px] uppercase tracking-wide text-txt-secondary hover:bg-primary-base/25">
                                            <TableHead className="h-auto px-4 py-3 font-semibold">Request ID</TableHead>
                                            <TableHead className="h-auto px-4 py-3 font-semibold">User</TableHead>
                                            <TableHead className="h-auto px-4 py-3 font-semibold">Opportunity</TableHead>
                                            <TableHead className="h-auto px-4 py-3 font-semibold">Amount</TableHead>
                                            <TableHead className="h-auto px-4 py-3 font-semibold">Status</TableHead>
                                            <TableHead className="h-auto px-4 py-3 font-semibold">Last Updated</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {loading && pagedRows.length === 0 ? (
                                            <TableRow className="border-t border-white/10 hover:bg-transparent">
                                                <TableCell colSpan={6} className="px-4 py-12 text-center text-sm text-txt-muted">
                                                    Loading investment requests...
                                                </TableCell>
                                            </TableRow>
                                        ) : null}
                                        {error ? (
                                            <TableRow className="border-t border-white/10 hover:bg-transparent">
                                                <TableCell colSpan={6} className="px-4 py-12 text-center text-sm text-error-base">
                                                    {error}
                                                </TableCell>
                                            </TableRow>
                                        ) : null}
                                        {pagedRows.map((row) => (
                                            <TableRow
                                                key={row.id}
                                                className="border-t border-white/10 text-sm text-white/90 hover:bg-white/[0.03] cursor-pointer"
                                                onClick={() => {
                                                    setSelectedRow(row);
                                                    setSelectedDetail(prefetchedDetailsRef.current[row.id] || null);
                                                    setDetailError(null);
                                                }}
                                                onKeyDown={(event) => {
                                                    if (event.key === "Enter" || event.key === " ") {
                                                        event.preventDefault();
                                                        setSelectedRow(row);
                                                        setSelectedDetail(prefetchedDetailsRef.current[row.id] || null);
                                                        setDetailError(null);
                                                    }
                                                }}
                                                tabIndex={0}
                                                role="button"
                                            >
                                                <TableCell className="px-4 py-4 font-semibold text-white/90">
                                                    {row.requestId}
                                                </TableCell>
                                                <TableCell className="px-4 py-4 font-medium text-white/90">
                                                    {row.user}
                                                </TableCell>
                                                <TableCell className="px-4 py-4 text-white/85">
                                                    {row.opportunity}
                                                </TableCell>
                                                <TableCell className="px-4 py-4 font-medium text-white/90">
                                                    {formatCurrency(row.amount, row.currency, 2)}
                                                </TableCell>
                                                <TableCell className="px-4 py-4">
                                                    <StatusPill label={STATUS_LABELS[row.status]} tone={getRequestStatusTone(row.status)} />
                                                </TableCell>
                                                <TableCell className="px-4 py-4 text-white/80">
                                                    {formatDateTimeUtc(row.updatedAt)}
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                        {pagedRows.length === 0 && !loading && !error ? (
                                            <TableRow className="border-t border-white/10 hover:bg-transparent">
                                                <TableCell colSpan={6} className="px-4 py-12 text-center text-sm text-txt-muted">
                                                    No requests match the current filters.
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
                                itemsLabel="Requests Monitor"
                                className="mt-5 border-t border-white/10 pt-5 text-xs"
                            />
                        </div>
                    </section>
                </div>

                <FormModal
                    open={Boolean(selectedRow)}
                    title="Request View"
                    onClose={() => {
                        setSelectedRow(null);
                        setSelectedDetail(null);
                        setDetailError(null);
                    }}
                    footer={selectedRequestCanBeReviewed ? (
                        <>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => void handleRequestAction("fail")}
                                loading={requestAction === "fail"}
                                disabled={requestAction !== null}
                            >
                                Reject
                            </Button>
                            <Button
                                type="button"
                                onClick={() => void handleRequestAction("confirm")}
                                loading={requestAction === "confirm"}
                                disabled={requestAction !== null}
                            >
                                Confirm Payment
                            </Button>
                        </>
                    ) : undefined}
                >
                    {selectedRow ? (
                        <>
                            <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
                                <StatusPill
                                    label={STATUS_LABELS[selectedRow.status]}
                                    tone={getRequestStatusTone(selectedRow.status)}
                                />
                                <p className="mt-2 text-xl font-semibold text-white">{selectedRow.requestId}</p>
                                <p className="mt-1 text-sm text-white/65">
                                    {selectedDetail?.opportunity?.title || selectedRow.opportunity}
                                    {" • "}
                                    {formatCurrency(
                                        Number(selectedDetail?.amount ?? selectedRow.amount),
                                        selectedDetail?.currency || selectedRow.currency,
                                        2,
                                    )}
                                    {" • Last Updated "}
                                    {formatDateTimeUtc(selectedDetail?.updatedAt || selectedRow.updatedAt)}
                                </p>
                                {selectedDetail?.user ? (
                                    <p className="mt-2 text-xs text-white/55">
                                        {selectedDetail.user.fullName || selectedDetail.user.email}
                                    </p>
                                ) : null}
                            </div>

                            <section className="mt-1 rounded-xl border border-white/10 bg-white/[0.02] p-4">
                                <h3 className="text-xl font-bold text-white">Status Timeline</h3>
                                {detailLoading ? (
                                    <p className="mt-3 text-sm text-txt-muted">Loading request details...</p>
                                ) : null}
                                {detailError ? (
                                    <p className="mt-3 text-sm text-error-base">{detailError}</p>
                                ) : null}
                                <div className="mt-4 space-y-3">
                                    {selectedTimeline.map((item, index) => (
                                        <div key={`${item.label}-${item.timestamp}`} className="relative pl-7">
                                            {index < selectedTimeline.length - 1 ? (
                                                <div className="absolute left-[8px] top-5 h-[calc(100%-4px)] w-px bg-white/15" />
                                            ) : null}
                                            <span className={cn("absolute left-0 top-2 size-4 rounded-full border-2 border-card", item.tone === "error" ? "bg-error-base" : item.tone === "warning" ? "bg-warning-base" : item.tone === "success" ? "bg-success-base" : item.tone === "neutral" ? "bg-white/70" : "bg-info-base")} />
                                            <div className="flex flex-wrap items-center gap-2">
                                                <StatusPill label={item.label} tone={item.tone} />
                                                <span className="text-sm font-semibold text-white/75">{formatDateTimeUtc(item.timestamp)}</span>
                                            </div>
                                            <p className="mt-1 text-sm text-white/65">{item.note}</p>
                                        </div>
                                    ))}
                                </div>
                            </section>
                        </>
                    ) : null}
                </FormModal>
            </DashboardLayout>
        </RouteGuard>
    );
}
