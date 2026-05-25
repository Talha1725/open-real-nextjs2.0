"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { RouteGuard } from "@/components/auth/route-guard";
import { AccessDeniedState } from "@/components/dashboard/access-denied-state";
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { PageHeader } from "@/components/dashboard/page-header";
import { Pagination } from "@/components/dashboard/pagination";
import { KybViewModal } from "@/components/admin/kyb-view-modal";
import { RejectConfirmModal } from "@/components/admin/reject-confirm-modal";
import { StatusPill } from "@/components/common/status-pill";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/components/ui/toast";
import {
    approveAdminKyb,
    fetchAdminKybDetail,
    fetchAdminKybQueue,
    rejectAdminKyb,
} from "@/lib/api/admin";
import { ApiRequestError } from "@/lib/api/auth-get";
import { exportKybRowsAsCsv, exportKybRowsAsPrintablePdf } from "@/lib/utils/kyb-export";
import { formatDate, formatEnumLabel } from "@/lib/utils/format";
import type { BackendKybDetailResponse, BackendKybStatus, KybQueueRow } from "@/types/admin";
import type { StatusTone } from "@/types/status-pill";
import { Download, Search } from "lucide-react";

const STATUS_FILTER_OPTIONS = [
    { value: "ALL_STATUS", label: "All Status" },
    { value: "SUBMITTED", label: "SUBMITTED" },
    { value: "UNDER_REVIEW", label: "UNDER_REVIEW" },
    { value: "APPROVED", label: "Approved" },
    { value: "REJECTED", label: "Rejected" },
] as const;

function getStatusTone(status: BackendKybStatus): StatusTone {
    if (status === "SUBMITTED" || status === "UNDER_REVIEW") return "warning";
    if (status === "APPROVED") return "success";
    if (status === "REJECTED") return "error";
    return "info";
}

function getCountryRegion(country: string) {
    const regionMap: Record<string, string> = {
        India: "Asia",
        "European Union": "Europe",
        Sweden: "Europe",
        Spain: "Europe",
        Denmark: "Europe",
        UAE: "Middle East",
        Brazil: "South America",
        Singapore: "Asia",
        Uruguay: "South America",
        Egypt: "Africa",
        Malaysia: "Asia",
        Germany: "Europe",
        Mexico: "North America",
    };

    return regionMap[country] ?? "Other";
}

export default function AdminKybQueuePage() {
    const { toast } = useToast();
    const [searchQuery, setSearchQuery] = useState("");
    const [statusFilter, setStatusFilter] = useState<(typeof STATUS_FILTER_OPTIONS)[number]["value"]>("ALL_STATUS");
    const [regionFilter, setRegionFilter] = useState("All Regions");
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState(10);
    const [rows, setRows] = useState<KybQueueRow[]>([]);
    const [totalItems, setTotalItems] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [permissionDenied, setPermissionDenied] = useState(false);
    const [reloadTick, setReloadTick] = useState(0);

    const [selectedKybId, setSelectedKybId] = useState<string | null>(null);
    const [kybDetail, setKybDetail] = useState<BackendKybDetailResponse | null>(null);
    const [detailLoading, setDetailLoading] = useState(false);
    const [detailError, setDetailError] = useState<string | null>(null);
    const [decisionComment, setDecisionComment] = useState("");
    const [isRejectConfirmOpen, setIsRejectConfirmOpen] = useState(false);
    const [actionLoading, setActionLoading] = useState<"approve" | "reject" | null>(null);

    const prefetchedDetailsRef = useRef<Record<string, BackendKybDetailResponse>>({});
    const detailPromisesRef = useRef<Record<string, Promise<BackendKybDetailResponse>>>({});

    const regions = useMemo(
        () => ["All Regions", ...Array.from(new Set(rows.map((row) => getCountryRegion(row.country))))],
        [rows],
    );

    const preloadKybDetail = (id: string): Promise<BackendKybDetailResponse> => {
        const prefetched = prefetchedDetailsRef.current[id];
        if (prefetched) return Promise.resolve(prefetched);

        const activePromise = detailPromisesRef.current[id];
        if (activePromise) return activePromise;

        const nextPromise = fetchAdminKybDetail(id)
            .then((detail) => {
                prefetchedDetailsRef.current[id] = detail;
                return detail;
            })
            .finally(() => {
                delete detailPromisesRef.current[id];
            });

        detailPromisesRef.current[id] = nextPromise;
        return nextPromise;
    };

    useEffect(() => {
        let isMounted = true;

        const loadQueue = async () => {
            setLoading(true);
            setError(null);
            setPermissionDenied(false);

            try {
                const response = await fetchAdminKybQueue({
                    page: currentPage,
                    limit: itemsPerPage,
                    status: statusFilter === "ALL_STATUS" ? undefined : statusFilter,
                    search: searchQuery.trim() || undefined,
                });
                if (!isMounted) return;

                const mappedRows: KybQueueRow[] = response.data.map((item) => ({
                    id: item.id,
                    entityName: item.issuerOrg?.name || item.representative?.email || "Unknown",
                    country: item.issuerOrg?.countryOfIncorporation || "Other",
                    submitted: item.createdAt,
                    type: "SPV",
                    status: item.status,
                }));

                setRows(mappedRows);
                setTotalItems(response.meta?.total ?? mappedRows.length);
                void Promise.allSettled(mappedRows.map((row) => preloadKybDetail(row.id)));
            } catch (err) {
                if (!isMounted) return;
                if (err instanceof ApiRequestError && err.status === 403) {
                    setPermissionDenied(true);
                    setRows([]);
                    setTotalItems(0);
                    return;
                }
                setError("Unable to load KYB queue right now.");
                setRows([]);
                setTotalItems(0);
            } finally {
                if (isMounted) setLoading(false);
            }
        };

        void loadQueue();
        return () => {
            isMounted = false;
        };
    }, [currentPage, itemsPerPage, reloadTick, searchQuery, statusFilter]);

    useEffect(() => {
        if (!selectedKybId) return;

        const prefetched = prefetchedDetailsRef.current[selectedKybId];
        if (prefetched) {
            setKybDetail(prefetched);
            setDetailError(null);
            setDetailLoading(false);
            return;
        }

        let isMounted = true;

        const loadDetail = async () => {
            setDetailLoading(true);
            setDetailError(null);
            try {
                const detail = await preloadKybDetail(selectedKybId);
                if (!isMounted) return;
                setKybDetail(detail);
            } catch (err) {
                if (!isMounted) return;
                if (err instanceof ApiRequestError && err.status === 403) {
                    setDetailError("You do not have permission to view this KYB detail.");
                } else {
                    setDetailError("Unable to load KYB detail right now.");
                }
                setKybDetail(null);
            } finally {
                if (isMounted) setDetailLoading(false);
            }
        };

        void loadDetail();
        return () => {
            isMounted = false;
        };
    }, [selectedKybId]);

    const filteredRows = useMemo(() => {
        const normalizedSearch = searchQuery.trim().toLowerCase();

        return rows.filter((row) => {
            const matchSearch = !normalizedSearch
                || row.entityName.toLowerCase().includes(normalizedSearch)
                || row.country.toLowerCase().includes(normalizedSearch)
                || row.type.toLowerCase().includes(normalizedSearch);

            const matchStatus = statusFilter === "ALL_STATUS" || row.status === statusFilter;
            const matchRegion = regionFilter === "All Regions" || getCountryRegion(row.country) === regionFilter;

            return matchSearch && matchStatus && matchRegion;
        });
    }, [regionFilter, rows, searchQuery, statusFilter]);

    const totalFilteredItems = regionFilter === "All Regions" ? totalItems : filteredRows.length;
    const totalPages = Math.max(1, Math.ceil(totalFilteredItems / itemsPerPage));
    const safePage = Math.min(currentPage, totalPages);
    const pagedRows = filteredRows;

    const closeKybModal = () => {
        setSelectedKybId(null);
        setKybDetail(null);
        setDetailLoading(false);
        setDetailError(null);
        setDecisionComment("");
        setIsRejectConfirmOpen(false);
        setActionLoading(null);
    };

    const openRejectConfirmModal = () => {
        setIsRejectConfirmOpen(true);
    };

    const handleApprove = async () => {
        if (!selectedKybId) return;
        setActionLoading("approve");
        try {
            await approveAdminKyb(selectedKybId);
            delete prefetchedDetailsRef.current[selectedKybId];
            toast({ variant: "success", title: "KYB approved", description: "Issuer verification has been approved." });
            closeKybModal();
            setReloadTick((value) => value + 1);
        } catch (err) {
            const message = err instanceof Error ? err.message : "Unable to approve KYB.";
            toast({ variant: "error", title: "Approve failed", description: message });
        } finally {
            setActionLoading(null);
        }
    };

    const handleReject = async () => {
        if (!selectedKybId) return;
        const reason = decisionComment.trim();
        if (reason.length < 5) {
            toast({ variant: "warning", title: "Reason required", description: "Please add at least 5 characters to reject KYB." });
            return;
        }

        setActionLoading("reject");
        try {
            await rejectAdminKyb(selectedKybId, reason);
            delete prefetchedDetailsRef.current[selectedKybId];
            toast({ variant: "success", title: "KYB rejected", description: "Rejection has been submitted with your reason." });
            closeKybModal();
            setReloadTick((value) => value + 1);
        } catch (err) {
            const message = err instanceof Error ? err.message : "Unable to reject KYB.";
            toast({ variant: "error", title: "Reject failed", description: message });
        } finally {
            setActionLoading(null);
        }
    };

    return (
        <RouteGuard requiredRole="ADMIN">
            <DashboardLayout>
                <div className="px-4 md:px-8 pt-4 md:pt-12 w-full flex flex-col h-full">
                    <section className="rounded-2xl">
                        <PageHeader
                            title="KYB Queue"
                            description="Review issuers and entities"
                            action={(
                                <div className="flex items-center gap-3">
                                    <Button
                                        variant="outline"
                                        className="h-10 rounded-xl border-primary-base/60 px-4 text-primary-base hover:bg-primary-base/10"
                                        onClick={() => {
                                            exportKybRowsAsPrintablePdf(pagedRows);
                                            toast({ variant: "info", title: "PDF export", description: "Print dialog opened for KYB queue." });
                                        }}
                                    >
                                        <Download size={14} />
                                        PDF
                                    </Button>
                                    <Button
                                        variant="outline"
                                        className="h-10 rounded-xl border-primary-base/60 px-4 text-primary-base hover:bg-primary-base/10"
                                        onClick={() => {
                                            exportKybRowsAsCsv(pagedRows);
                                            toast({ variant: "success", title: "CSV exported", description: `${pagedRows.length} KYB rows exported.` });
                                        }}
                                    >
                                        <Download size={14} />
                                        CSV
                                    </Button>
                                </div>
                            )}
                        />

                        {permissionDenied ? (
                            <AccessDeniedState
                                className="mt-6"
                                message="You do not have permission to access KYB queue."
                                ctaLabel="Go to Home"
                                ctaHref="/home"
                            />
                        ) : null}

                        {!permissionDenied ? (
                            <div className="mt-6 rounded-2xl border border-border-subtle bg-card p-3 md:p-4">
                                <div className="flex flex-col gap-3 md:flex-row md:items-center">
                                    <div className="relative flex-1">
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
                                    </div>

                                    <Select
                                        options={STATUS_FILTER_OPTIONS.map((item) => ({ ...item }))}
                                        value={statusFilter}
                                        onChange={(value) => {
                                            setCurrentPage(1);
                                            setStatusFilter(value as (typeof STATUS_FILTER_OPTIONS)[number]["value"]);
                                        }}
                                        className="h-11 rounded-lg border-white/20 text-sm text-txt-secondary"
                                        containerClassName="md:w-44"
                                    />

                                    <Select
                                        options={regions.map((region) => ({ value: region, label: region }))}
                                        value={regionFilter}
                                        onChange={(value) => {
                                            setCurrentPage(1);
                                            setRegionFilter(value);
                                        }}
                                        className="h-11 rounded-lg border-white/20 text-sm text-txt-secondary"
                                        containerClassName="md:w-44"
                                    />
                                </div>

                                <div className="mt-3 rounded-xl border border-white/10">
                                    <Table className="min-w-[760px] border-collapse">
                                        <TableHeader className="[&_tr]:border-b-0">
                                            <TableRow className="bg-primary-base/25 text-left text-[11px] uppercase tracking-wide text-txt-secondary hover:bg-primary-base/25">
                                                <TableHead className="h-auto px-4 py-3 font-semibold">Entity Name</TableHead>
                                                <TableHead className="h-auto px-4 py-3 font-semibold">Countries</TableHead>
                                                <TableHead className="h-auto px-4 py-3 font-semibold">Submitted</TableHead>
                                                <TableHead className="h-auto px-4 py-3 font-semibold">Type</TableHead>
                                                <TableHead className="h-auto px-4 py-3 font-semibold">Status</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {loading ? (
                                                <TableRow className="border-t border-white/10 hover:bg-transparent">
                                                    <TableCell colSpan={5} className="px-4 py-12 text-center text-sm text-txt-muted">Loading KYB records...</TableCell>
                                                </TableRow>
                                            ) : null}
                                            {error ? (
                                                <TableRow className="border-t border-white/10 hover:bg-transparent">
                                                    <TableCell colSpan={5} className="px-4 py-12 text-center text-sm text-error-base">{error}</TableCell>
                                                </TableRow>
                                            ) : null}
                                            {pagedRows.map((row) => (
                                                <TableRow
                                                    key={row.id}
                                                    className="border-t border-white/10 text-sm text-white/90 cursor-pointer hover:bg-white/[0.03]"
                                                    onClick={() => {
                                                        setSelectedKybId(row.id);
                                                        const prefetched = prefetchedDetailsRef.current[row.id];
                                                        if (prefetched) {
                                                            setKybDetail(prefetched);
                                                            setDetailLoading(false);
                                                        } else {
                                                            setKybDetail(null);
                                                            setDetailLoading(true);
                                                        }
                                                        setDetailError(null);
                                                        setDecisionComment("");
                                                    }}
                                                >
                                                    <TableCell className="px-4 py-3 font-medium">{row.entityName}</TableCell>
                                                    <TableCell className="px-4 py-3">{row.country}</TableCell>
                                                    <TableCell className="px-4 py-3">{formatDate(row.submitted)}</TableCell>
                                                    <TableCell className="px-4 py-3">{row.type}</TableCell>
                                                    <TableCell className="px-4 py-3">
                                                        <StatusPill label={formatEnumLabel(row.status)} tone={getStatusTone(row.status)} />
                                                    </TableCell>
                                                </TableRow>
                                            ))}
                                            {pagedRows.length === 0 && !loading && !error ? (
                                                <TableRow className="border-t border-white/10 hover:bg-transparent">
                                                    <TableCell colSpan={5} className="px-4 py-12 text-center text-sm text-txt-muted">
                                                        {searchQuery.trim() || statusFilter !== "ALL_STATUS" || regionFilter !== "All Regions"
                                                            ? "No KYB records match the current filters."
                                                            : "No KYB applications submitted yet."}
                                                    </TableCell>
                                                </TableRow>
                                            ) : null}
                                        </TableBody>
                                    </Table>
                                </div>

                                <Pagination
                                    totalItems={totalFilteredItems}
                                    itemsPerPage={itemsPerPage}
                                    currentPage={safePage}
                                    onPageChange={setCurrentPage}
                                    onItemsPerPageChange={(count) => {
                                        setItemsPerPage(count);
                                        setCurrentPage(1);
                                    }}
                                    itemsLabel="KYB Queue"
                                    className="mt-5 border-t border-white/10 pt-5 text-xs"
                                />
                            </div>
                        ) : null}
                    </section>
                </div>

                <KybViewModal
                    open={Boolean(selectedKybId) && !isRejectConfirmOpen}
                    onClose={closeKybModal}
                    detailLoading={detailLoading}
                    detailError={detailError}
                    kybDetail={kybDetail}
                    decisionComment={decisionComment}
                    onDecisionCommentChange={setDecisionComment}
                    onReject={openRejectConfirmModal}
                    onApprove={handleApprove}
                    actionLoading={actionLoading}
                />

                <RejectConfirmModal
                    open={isRejectConfirmOpen}
                    onClose={() => setIsRejectConfirmOpen(false)}
                    title="KYB Reject"
                    description={`Are you sure to reject ${kybDetail?.issuerOrg.name || "this issuer"}?`}
                    reasonValue={decisionComment}
                    onReasonChange={setDecisionComment}
                    onConfirm={handleReject}
                    isLoading={actionLoading === "reject"}
                />
            </DashboardLayout>
        </RouteGuard>
    );
}
