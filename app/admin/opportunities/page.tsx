"use client";

import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { RouteGuard } from "@/components/auth/route-guard";
import { OpportunityViewModal } from "@/components/admin/opportunity-view-modal";
import { RejectConfirmModal } from "@/components/admin/reject-confirm-modal";
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { PageHeader } from "@/components/dashboard/page-header";
import { Pagination } from "@/components/dashboard/pagination";
import { StatusPill } from "@/components/common/status-pill";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/components/ui/toast";
import {
    approveAdminOpportunity,
    fetchAdminOpportunities,
    fetchAdminOpportunityDetail,
    rejectAdminOpportunity,
    requestChangesAdminOpportunity,
} from "@/lib/api/admin";
import { ApiRequestError } from "@/lib/api/auth-get";
import { exportOpportunityReviewAsCsv, exportOpportunityReviewAsPrintablePdf } from "@/lib/utils/admin-opportunity-export";
import { formatDate, formatEnumLabel } from "@/lib/utils/format";
import type {
    BackendAdminOpportunityListItem,
    BackendAdminOpportunityDetail,
    OpportunityReviewRow,
    OpportunityReviewStatus,
} from "@/types/admin";
import type { StatusTone } from "@/types/status-pill";
import { Download, Search } from "lucide-react";

const STATUS_FILTER_OPTIONS = [
    { value: "ALL_STATUS", label: "All Status" },
    { value: "SUBMITTED", label: "Submitted" },
    { value: "UNDER_REVIEW", label: "Under Review" },
    { value: "CHANGES_REQUESTED", label: "Changes Requested" },
    { value: "LIVE", label: "Approved" },
    { value: "REJECTED", label: "Rejected" },
] as const;

function getAssetClassOptions(rows: OpportunityReviewRow[]) {
    return [
        { value: "ALL_ASSET_CLASS", label: "All Assets Class" },
        ...Array.from(new Set(rows.map((row) => row.assetClass))).map((assetClass) => ({
            value: assetClass,
            label: formatEnumLabel(assetClass),
        })),
    ];
}

function getStatusTone(status: OpportunityReviewStatus): StatusTone {
    if (status === "APPROVED" || status === "LIVE" || status === "CLOSED") return "success";
    if (status === "SUBMITTED" || status === "UNDER_REVIEW" || status === "CHANGES_REQUESTED") return "warning";
    return "error";
}

function getStatusLabel(status: OpportunityReviewStatus): string {
    if (status === "UNDER_REVIEW") return "Under Review";
    if (status === "LIVE") return "Approved";
    if (status === "CHANGES_REQUESTED") return "Changes Requested";
    return status.charAt(0) + status.slice(1).toLowerCase();
}

function mapApiOpportunity(item: BackendAdminOpportunityListItem): OpportunityReviewRow {
    return {
        id: item.id,
        title: item.title,
        issuer: item.issuerOrg?.name || "Unknown Issuer",
        assetClass: item.assetClass || "N/A",
        submittedAt: item.submittedAt || item.createdAt,
        status: item.status,
    };
}

export default function AdminOpportunityReviewPage() {
    const { toast } = useToast();
    const [rows, setRows] = useState<OpportunityReviewRow[]>([]);
    const [searchQuery, setSearchQuery] = useState("");
    const [statusFilter, setStatusFilter] = useState<(typeof STATUS_FILTER_OPTIONS)[number]["value"]>("ALL_STATUS");
    const [assetClassFilter, setAssetClassFilter] = useState("ALL_ASSET_CLASS");
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState(10);
    const [selectedRow, setSelectedRow] = useState<OpportunityReviewRow | null>(null);
    const [isOpportunityModalOpen, setIsOpportunityModalOpen] = useState(false);
    const [selectedDetail, setSelectedDetail] = useState<BackendAdminOpportunityDetail | null>(null);
    const [detailLoading, setDetailLoading] = useState(false);
    const [detailError, setDetailError] = useState<string | null>(null);
    const [decisionComment, setDecisionComment] = useState("");
    const [actionReason, setActionReason] = useState("");
    const [requestChangesModalOpen, setRequestChangesModalOpen] = useState(false);
    const [rejectConfirmModalOpen, setRejectConfirmModalOpen] = useState(false);
    const [actionLoading, setActionLoading] = useState<"reject" | "request_changes" | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [totalItems, setTotalItems] = useState(0);
    const deferredSearchQuery = useDeferredValue(searchQuery);
    const isClientAssetFilterMode = assetClassFilter !== "ALL_ASSET_CLASS";

    useEffect(() => {
        let isMounted = true;
        const loadRows = async () => {
            setLoading(true);
            setError(null);
            try {
                if (!isClientAssetFilterMode) {
                    const response = await fetchAdminOpportunities({
                        page: currentPage,
                        limit: itemsPerPage,
                        search: deferredSearchQuery.trim() || undefined,
                        status: statusFilter === "ALL_STATUS" ? undefined : statusFilter,
                    });
                    if (!isMounted) return;
                    const mapped = response.data.map(mapApiOpportunity);
                    setRows(mapped);
                    setTotalItems(response.meta?.total ?? mapped.length);
                } else {
                    const pageSize = 100;
                    const firstPage = await fetchAdminOpportunities({
                        page: 1,
                        limit: pageSize,
                        search: deferredSearchQuery.trim() || undefined,
                        status: statusFilter === "ALL_STATUS" ? undefined : statusFilter,
                    });
                    let allItems = [...firstPage.data];
                    const pageCount = Math.min(firstPage.meta?.totalPages ?? 1, 20);
                    for (let page = 2; page <= pageCount; page += 1) {
                        const nextPage = await fetchAdminOpportunities({
                            page,
                            limit: pageSize,
                            search: deferredSearchQuery.trim() || undefined,
                            status: statusFilter === "ALL_STATUS" ? undefined : statusFilter,
                        });
                        allItems = allItems.concat(nextPage.data);
                    }
                    if (!isMounted) return;
                    const mapped = allItems
                        .map(mapApiOpportunity)
                        .filter((row) => row.assetClass === assetClassFilter);
                    setRows(mapped);
                    setTotalItems(mapped.length);
                }
            } catch (err) {
                if (!isMounted) return;
                if (err instanceof ApiRequestError && err.status === 403) {
                    setError("You do not have permission to access opportunities.");
                } else {
                    setError("Unable to load opportunity review right now.");
                }
                setRows([]);
                setTotalItems(0);
            } finally {
                if (isMounted) setLoading(false);
            }
        };
        void loadRows();
        return () => {
            isMounted = false;
        };
    }, [assetClassFilter, currentPage, deferredSearchQuery, isClientAssetFilterMode, itemsPerPage, statusFilter]);

    useEffect(() => {
        if (!selectedRow) return;
        let isMounted = true;
        const loadDetail = async () => {
            setDetailLoading(true);
            setDetailError(null);
            try {
                const detail = await fetchAdminOpportunityDetail(selectedRow.id);
                if (!isMounted) return;
                setSelectedDetail(detail);
            } catch (err) {
                if (!isMounted) return;
                setSelectedDetail(null);
                if (err instanceof ApiRequestError && err.status === 403) {
                    setDetailError("You do not have permission to view this opportunity.");
                } else {
                    setDetailError("Unable to load opportunity detail.");
                }
            } finally {
                if (isMounted) setDetailLoading(false);
            }
        };
        void loadDetail();
        return () => {
            isMounted = false;
        };
    }, [selectedRow]);

    const filteredRows = useMemo(() => rows, [rows]);

    const totalPages = Math.max(1, Math.ceil(totalItems / itemsPerPage));
    const safePage = Math.min(currentPage, totalPages);
    const pageStart = (safePage - 1) * itemsPerPage;
    const pagedRows = isClientAssetFilterMode ? filteredRows.slice(pageStart, pageStart + itemsPerPage) : filteredRows;

    const assetClassOptions = useMemo(() => getAssetClassOptions(rows), [rows]);

    const handlePdfExport = () => {
        const didOpen = exportOpportunityReviewAsPrintablePdf(filteredRows);
        toast({
            variant: didOpen ? "info" : "warning",
            title: didOpen ? "PDF export" : "Popup blocked",
            description: didOpen
                ? "Print dialog opened for the filtered opportunity review."
                : "Allow popups in your browser to print the opportunity review.",
        });
    };

    const handleCsvExport = () => {
        exportOpportunityReviewAsCsv(filteredRows);
        toast({
            variant: "success",
            title: "CSV exported",
            description: `${filteredRows.length} opportunity review rows exported.`,
        });
    };

    const refreshCurrentPage = async () => {
        const response = await fetchAdminOpportunities({
            page: currentPage,
            limit: itemsPerPage,
            search: deferredSearchQuery.trim() || undefined,
            status: statusFilter === "ALL_STATUS" ? undefined : statusFilter,
        });
        const mapped = response.data.map(mapApiOpportunity);
        setRows(mapped);
        setTotalItems(response.meta?.total ?? mapped.length);
    };

    const canModerateSelected = () => {
        if (!selectedRow) return false;
        return selectedRow.status === "SUBMITTED" || selectedRow.status === "UNDER_REVIEW";
    };

    const handleApprove = async () => {
        if (!selectedRow) return;
        if (!canModerateSelected()) {
            toast({ variant: "warning", title: "Action not allowed", description: "Only submitted or under-review opportunities can be approved." });
            return;
        }
        try {
            await approveAdminOpportunity(selectedRow.id);
            await refreshCurrentPage();
            setSelectedRow((prev) => (prev ? { ...prev, status: "LIVE" } : prev));
            setSelectedDetail((prev) => (prev ? { ...prev, status: "LIVE" } : prev));
            setIsOpportunityModalOpen(false);
            toast({ variant: "success", title: "Opportunity approved", description: "Opportunity has been approved successfully." });
        } catch (err) {
            if (err instanceof ApiRequestError) {
                toast({ variant: "error", title: "Approval failed", description: err.message });
            } else {
                toast({ variant: "error", title: "Approval failed", description: "Unable to approve opportunity right now." });
            }
        }
    };

    const handleRejectConfirm = async () => {
        if (!selectedRow) return;
        const feedback = actionReason.trim() || "Rejected by admin review.";
        setActionLoading("reject");
        try {
            await rejectAdminOpportunity(selectedRow.id, feedback);
            await refreshCurrentPage();
            setSelectedRow((prev) => (prev ? { ...prev, status: "REJECTED" } : prev));
            setSelectedDetail((prev) => (prev ? { ...prev, status: "REJECTED", adminFeedback: feedback } : prev));
            setRejectConfirmModalOpen(false);
            setIsOpportunityModalOpen(false);
            toast({ variant: "error", title: "Opportunity rejected", description: "Rejection submitted with feedback." });
        } catch (err) {
            if (err instanceof ApiRequestError) {
                toast({ variant: "error", title: "Rejection failed", description: err.message });
            } else {
                toast({ variant: "error", title: "Rejection failed", description: "Unable to reject opportunity right now." });
            }
        } finally {
            setActionLoading(null);
        }
    };

    const handleRequestChangesConfirm = async () => {
        if (!selectedRow) return;
        const feedback = actionReason.trim() || "Please update the submission and resubmit.";
        setActionLoading("request_changes");
        try {
            await requestChangesAdminOpportunity(selectedRow.id, feedback);
            await refreshCurrentPage();
            setSelectedRow((prev) => (prev ? { ...prev, status: "CHANGES_REQUESTED" } : prev));
            setSelectedDetail((prev) => (prev ? { ...prev, status: "CHANGES_REQUESTED", adminFeedback: feedback } : prev));
            setRequestChangesModalOpen(false);
            setIsOpportunityModalOpen(false);
            toast({ variant: "info", title: "Request changes sent", description: "Feedback was sent to issuer for revision." });
        } catch (err) {
            if (err instanceof ApiRequestError) {
                toast({ variant: "error", title: "Action failed", description: err.message });
            } else {
                toast({ variant: "error", title: "Action failed", description: "Unable to submit request changes right now." });
            }
        } finally {
            setActionLoading(null);
        }
    };

    return (
        <RouteGuard requiredRole="ADMIN">
            <DashboardLayout>
                <div className="px-4 md:px-8 pt-4 md:pt-12 pb-20 md:pb-24 w-full flex flex-col min-h-[calc(100vh-64px)]">
                    <section className="rounded-2xl">
                        <PageHeader
                            title="Opportunity Review"
                            description="Approve or reject issuer-submitted opportunities"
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
                                    <span className="sr-only">Search opportunity review</span>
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
                                    containerClassName="md:w-44"
                                />

                                <Select
                                    options={assetClassOptions}
                                    value={assetClassFilter}
                                    onChange={(value) => {
                                        setCurrentPage(1);
                                        setAssetClassFilter(value);
                                    }}
                                    className="h-11 rounded-lg border-white/20 text-sm text-txt-secondary"
                                    containerClassName="md:w-48"
                                />
                            </div>

                            <div className="mt-3 overflow-hidden rounded-[18px] border border-white/10">
                                <Table className="min-w-[920px] border-collapse">
                                    <TableHeader className="[&_tr]:border-b-0">
                                        <TableRow className="bg-primary-base/25 text-left text-[11px] uppercase tracking-wide text-txt-secondary hover:bg-primary-base/25">
                                            <TableHead className="h-auto px-4 py-3 font-semibold">Opportunity</TableHead>
                                            <TableHead className="h-auto px-4 py-3 font-semibold">Issuer</TableHead>
                                            <TableHead className="h-auto px-4 py-3 font-semibold">Asset Class</TableHead>
                                            <TableHead className="h-auto px-4 py-3 font-semibold">Submitted</TableHead>
                                            <TableHead className="h-auto px-4 py-3 font-semibold">Status</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {loading ? (
                                            <TableRow className="border-t border-white/10 hover:bg-transparent">
                                                <TableCell colSpan={5} className="px-4 py-12 text-center text-sm text-txt-muted">
                                                    Loading opportunities...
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
                                        {!loading && !error ? pagedRows.map((row) => (
                                            <TableRow
                                                key={row.id}
                                                className="border-t border-white/10 text-sm text-white/90 hover:bg-white/[0.03] cursor-pointer"
                                                onClick={() => {
                                                    setSelectedRow(row);
                                                    setSelectedDetail(null);
                                                    setDecisionComment("");
                                                    setActionReason("");
                                                    setIsOpportunityModalOpen(true);
                                                }}
                                                onKeyDown={(event) => {
                                                    if (event.key === "Enter" || event.key === " ") {
                                                        event.preventDefault();
                                                        setSelectedRow(row);
                                                        setSelectedDetail(null);
                                                        setDecisionComment("");
                                                        setActionReason("");
                                                        setIsOpportunityModalOpen(true);
                                                    }
                                                }}
                                                tabIndex={0}
                                                role="button"
                                            >
                                                <TableCell className="px-4 py-4 font-medium text-white">
                                                    {row.title}
                                                </TableCell>
                                                <TableCell className="px-4 py-4 text-white/85">
                                                    {row.issuer}
                                                </TableCell>
                                                <TableCell className="px-4 py-4 text-white/85">
                                                    {formatEnumLabel(row.assetClass)}
                                                </TableCell>
                                                <TableCell className="px-4 py-4 text-white/85">
                                                    {formatDate(row.submittedAt)}
                                                </TableCell>
                                                <TableCell className="px-4 py-4">
                                                    <StatusPill label={getStatusLabel(row.status)} tone={getStatusTone(row.status)} />
                                                </TableCell>
                                            </TableRow>
                                        )) : null}
                                        {!loading && !error && pagedRows.length === 0 ? (
                                            <TableRow className="border-t border-white/10 hover:bg-transparent">
                                                <TableCell colSpan={5} className="px-4 py-12 text-center text-sm text-txt-muted">
                                                    {deferredSearchQuery.trim() || statusFilter !== "ALL_STATUS" || assetClassFilter !== "ALL_ASSET_CLASS"
                                                        ? "No opportunity records match the current filters."
                                                        : "No opportunities submitted for review yet."}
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
                                itemsLabel="Opportunity Review"
                                className="mt-5 border-t border-white/10 pt-5 text-xs"
                            />
                        </div>
                    </section>
                </div>

                <OpportunityViewModal
                    open={isOpportunityModalOpen && Boolean(selectedRow)}
                    row={selectedRow}
                    detail={selectedDetail}
                    detailLoading={detailLoading}
                    detailError={detailError}
                    decisionComment={decisionComment}
                    onDecisionCommentChange={setDecisionComment}
                    onClose={() => {
                        setIsOpportunityModalOpen(false);
                        setDecisionComment("");
                        setActionReason("");
                    }}
                    onApprove={handleApprove}
                    onReject={() => {
                        if (!canModerateSelected()) {
                            toast({ variant: "warning", title: "Action not allowed", description: "Only submitted or under-review opportunities can be rejected." });
                            return;
                        }
                        setActionReason(decisionComment);
                        setIsOpportunityModalOpen(false);
                        setRejectConfirmModalOpen(true);
                    }}
                    onRequestChanges={() => {
                        if (!canModerateSelected()) {
                            toast({ variant: "warning", title: "Action not allowed", description: "Only submitted or under-review opportunities can request changes." });
                            return;
                        }
                        setActionReason(decisionComment);
                        setIsOpportunityModalOpen(false);
                        setRequestChangesModalOpen(true);
                    }}
                />

                <RejectConfirmModal
                    open={requestChangesModalOpen}
                    onClose={() => {
                        setRequestChangesModalOpen(false);
                    }}
                    title="Opportunity Request Changes"
                    description="Please provide the reason for the change."
                    reasonLabel="Reason"
                    reasonPlaceholder="Comments"
                    reasonValue={actionReason}
                    onReasonChange={setActionReason}
                    onConfirm={handleRequestChangesConfirm}
                    isLoading={actionLoading === "request_changes"}
                    confirmLabel="Request Changes"
                    confirmVariant="primary"
                />

                <RejectConfirmModal
                    open={rejectConfirmModalOpen}
                    onClose={() => setRejectConfirmModalOpen(false)}
                    title="Opportunity Reject"
                    description={selectedRow ? `Are you sure to reject ${selectedRow.title}?` : "Are you sure to reject this opportunity?"}
                    reasonLabel="Reason"
                    reasonPlaceholder="Comments"
                    reasonValue={actionReason}
                    onReasonChange={setActionReason}
                    onConfirm={handleRejectConfirm}
                    isLoading={actionLoading === "reject"}
                />
            </DashboardLayout>
        </RouteGuard>
    );
}
