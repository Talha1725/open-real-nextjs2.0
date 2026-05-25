"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { RouteGuard } from "@/components/auth/route-guard";
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { PageHeader } from "@/components/dashboard/page-header";
import { Pagination } from "@/components/dashboard/pagination";
import { RejectConfirmModal } from "@/components/admin/reject-confirm-modal";
import { StatusPill } from "@/components/common/status-pill";
import { Button } from "@/components/ui/button";
import { FormModal } from "@/components/ui/form-modal";
import { Select } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/components/ui/toast";
import {
    approveAdminKyc,
    fetchAdminKycDetail,
    fetchAdminKycQueue,
    rejectAdminKyc,
} from "@/lib/api/admin";
import { ApiRequestError } from "@/lib/api/auth-get";
import { exportRowsAsCsv, exportRowsAsPrintablePdf } from "@/lib/utils/kyc-export";
import { formatDate, formatEnumLabel } from "@/lib/utils/format";
import type { BackendKycDetailResponse, BackendKycStatus, KycQueueRow } from "@/types/admin";
import type { StatusTone } from "@/types/status-pill";
import { Download, Search } from "lucide-react";

const STATUS_FILTER_OPTIONS = [
    { value: "ALL_STATUS", label: "All Status" },
    { value: "NOT_STARTED", label: "NOT_STARTED" },
    { value: "IN_PROGRESS", label: "IN_PROGRESS" },
    { value: "PENDING_REVIEW", label: "PENDING_REVIEW" },
    { value: "APPROVED", label: "APPROVED" },
    { value: "REJECTED", label: "REJECTED" },
] as const;

function getStatusTone(status: BackendKycStatus): StatusTone {
    if (status === "APPROVED") return "success";
    if (status === "REJECTED") return "error";
    if (status === "PENDING_REVIEW") return "warning";
    return "info";
}

function getCountryRegion(country: string) {
    if (!country || country === "—") return "Unknown";

    const regionMap: Record<string, string> = {
        India: "Asia",
        Portugal: "Europe",
        UAE: "Middle East",
        Malaysia: "Asia",
        Egypt: "Africa",
        Belgium: "Europe",
        Singapore: "Asia",
        Namibia: "Africa",
        Mexico: "North America",
        Poland: "Europe",
        Brazil: "South America",
        Germany: "Europe",
    };

    return regionMap[country] ?? "Unknown";
}

function mapUiStatusToBackend(
    status: (typeof STATUS_FILTER_OPTIONS)[number]["value"],
): BackendKycStatus | undefined {
    if (status === "ALL_STATUS") return undefined;
    return status;
}

export default function AdminKycQueuePage() {
    const { toast } = useToast();
    const [searchQuery, setSearchQuery] = useState("");
    const [statusFilter, setStatusFilter] = useState<(typeof STATUS_FILTER_OPTIONS)[number]["value"]>("ALL_STATUS");
    const [regionFilter, setRegionFilter] = useState("All Regions");
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState(10);
    const [rows, setRows] = useState<KycQueueRow[]>([]);
    const [totalItems, setTotalItems] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [reloadTick, setReloadTick] = useState(0);
    const [selectedKycId, setSelectedKycId] = useState<string | null>(null);
    const [kycDetail, setKycDetail] = useState<BackendKycDetailResponse | null>(null);
    const [detailLoading, setDetailLoading] = useState(false);
    const [detailError, setDetailError] = useState<string | null>(null);
    const [isRejectConfirmOpen, setIsRejectConfirmOpen] = useState(false);
    const [decisionComment, setDecisionComment] = useState("");
    const [actionLoading, setActionLoading] = useState<"approve" | "reject" | null>(null);
    const prefetchedDetailsRef = useRef<Record<string, BackendKycDetailResponse>>({});
    const detailPromisesRef = useRef<Record<string, Promise<BackendKycDetailResponse>>>({});

    const regions = useMemo(
        () => ["All Regions", ...Array.from(new Set(rows.map((row) => getCountryRegion(row.country))))],
        [rows],
    );
    const showRegionFilter = regions.length > 2;

    const preloadKycDetail = (id: string): Promise<BackendKycDetailResponse> => {
        const prefetched = prefetchedDetailsRef.current[id];
        if (prefetched) {
            return Promise.resolve(prefetched);
        }

        const activePromise = detailPromisesRef.current[id];
        if (activePromise) {
            return activePromise;
        }

        const nextPromise = fetchAdminKycDetail(id)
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

            try {
                const response = await fetchAdminKycQueue({
                    page: currentPage,
                    limit: itemsPerPage,
                    status: mapUiStatusToBackend(statusFilter),
                    search: searchQuery.trim() || undefined,
                });
                if (!isMounted) return;

                const mappedRows: KycQueueRow[] = response.data.map((item) => ({
                    id: item.id,
                    name: item.user?.fullName || item.user?.email || "Unknown",
                    // Backend queue payload currently has no country field.
                    // Use an explicit placeholder instead of a misleading region mapping.
                    country: "—",
                    submitted: formatDate(item.createdAt),
                    reviewer: "—",
                    status: item.status,
                }));

                setRows(mappedRows);
                setTotalItems(response.meta?.total ?? mappedRows.length);
                void Promise.allSettled(mappedRows.map((row) => preloadKycDetail(row.id)));
            } catch (err) {
                if (!isMounted) return;
                if (err instanceof ApiRequestError && err.status === 403) {
                    setError("You do not have permission to access KYC queue.");
                } else {
                    setError("Unable to load KYC queue right now.");
                }
                setRows([]);
                setTotalItems(0);
            } finally {
                if (isMounted) {
                    setLoading(false);
                }
            }
        };

        void loadQueue();

        return () => {
            isMounted = false;
        };
    }, [currentPage, itemsPerPage, reloadTick, searchQuery, statusFilter]);

    useEffect(() => {
        if (!selectedKycId) return;
        const prefetched = prefetchedDetailsRef.current[selectedKycId];
        if (prefetched) {
            setKycDetail(prefetched);
            setDetailError(null);
            setDetailLoading(false);
            return;
        }
        let isMounted = true;

        const loadDetail = async () => {
            setDetailLoading(true);
            setDetailError(null);
            setDecisionComment("");
            try {
                const detail = await preloadKycDetail(selectedKycId);
                if (!isMounted) return;
                setKycDetail(detail);
            } catch (err) {
                if (!isMounted) return;
                if (err instanceof ApiRequestError && err.status === 403) {
                    setDetailError("You do not have permission to view this KYC detail.");
                } else {
                    setDetailError("Unable to load KYC detail right now.");
                }
                setKycDetail(null);
            } finally {
                if (isMounted) setDetailLoading(false);
            }
        };

        void loadDetail();

        return () => {
            isMounted = false;
        };
    }, [selectedKycId]);

    const filteredRows = useMemo(() => {
        const normalizedSearch = searchQuery.trim().toLowerCase();

        return rows.filter((row) => {
            const matchSearch = !normalizedSearch
                || row.name.toLowerCase().includes(normalizedSearch)
                || row.country.toLowerCase().includes(normalizedSearch)
                || row.reviewer.toLowerCase().includes(normalizedSearch);

            const matchStatus = statusFilter === "ALL_STATUS" || row.status === statusFilter;
            const matchRegion = regionFilter === "All Regions" || getCountryRegion(row.country) === regionFilter;

            return matchSearch && matchStatus && matchRegion;
        });
    }, [regionFilter, rows, searchQuery, statusFilter]);

    const paginationTotalItems =
        regionFilter === "All Regions" ? totalItems : filteredRows.length;
    const totalPages = Math.max(1, Math.ceil(paginationTotalItems / itemsPerPage));
    const safePage = Math.min(currentPage, totalPages);
    const pagedRows = filteredRows;

    const closeKycModal = () => {
        setSelectedKycId(null);
        setKycDetail(null);
        setDetailError(null);
        setIsRejectConfirmOpen(false);
        setDecisionComment("");
        setActionLoading(null);
    };

    const handleApprove = async () => {
        if (!selectedKycId) return;
        setActionLoading("approve");
        try {
            await approveAdminKyc(selectedKycId);
            delete prefetchedDetailsRef.current[selectedKycId];
            toast({
                variant: "success",
                title: "KYC approved",
                description: "Investor verification has been approved.",
            });
            closeKycModal();
            setReloadTick((value) => value + 1);
        } catch (err) {
            const message = err instanceof Error ? err.message : "Unable to approve KYC.";
            toast({
                variant: "error",
                title: "Approve failed",
                description: message,
            });
        } finally {
            setActionLoading(null);
        }
    };

    const handleReject = async () => {
        if (!selectedKycId) return;
        const reason = decisionComment.trim();
        if (reason.length < 5) {
            toast({
                variant: "warning",
                title: "Reason required",
                description: "Please add at least 5 characters to reject KYC.",
            });
            return;
        }

        setActionLoading("reject");
        try {
            await rejectAdminKyc(selectedKycId, reason);
            delete prefetchedDetailsRef.current[selectedKycId];
            toast({
                variant: "success",
                title: "KYC rejected",
                description: "Rejection has been submitted with your reason.",
            });
            closeKycModal();
            setReloadTick((value) => value + 1);
        } catch (err) {
            const message = err instanceof Error ? err.message : "Unable to reject KYC.";
            toast({
                variant: "error",
                title: "Reject failed",
                description: message,
            });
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
                            title="KYC Queue"
                            description="Review and approve individual investors"
                            action={(
                                <div className="flex items-center gap-3">
                                    <Button
                                        variant="outline"
                                        className="h-10 rounded-xl border-primary-base/60 px-4 text-primary-base hover:bg-primary-base/10"
                                        onClick={() => {
                                            exportRowsAsPrintablePdf(filteredRows);
                                            toast({
                                                variant: "info",
                                                title: "PDF export",
                                                description: "Print dialog opened for KYC queue.",
                                            });
                                        }}
                                    >
                                        <Download size={14} />
                                        PDF
                                    </Button>
                                    <Button
                                        variant="outline"
                                        className="h-10 rounded-xl border-primary-base/60 px-4 text-primary-base hover:bg-primary-base/10"
                                        onClick={() => {
                                            exportRowsAsCsv(filteredRows);
                                            toast({
                                                variant: "success",
                                                title: "CSV exported",
                                                description: `${filteredRows.length} KYC rows exported.`,
                                            });
                                        }}
                                    >
                                        <Download size={14} />
                                        CSV
                                    </Button>
                                </div>
                            )}
                        />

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

                                {showRegionFilter ? (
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
                                ) : null}
                            </div>

                            <div className="mt-3 rounded-xl border border-white/10">
                                <Table className="min-w-[760px] border-collapse">
                                    <TableHeader className="[&_tr]:border-b-0">
                                        <TableRow className="bg-primary-base/25 text-left text-[11px] uppercase tracking-wide text-txt-secondary hover:bg-primary-base/25">
                                            <TableHead className="h-auto px-4 py-3 font-semibold">Name</TableHead>
                                            <TableHead className="h-auto px-4 py-3 font-semibold">Countries</TableHead>
                                            <TableHead className="h-auto px-4 py-3 font-semibold">Submitted</TableHead>
                                            <TableHead className="h-auto px-4 py-3 font-semibold">Reviewer</TableHead>
                                            <TableHead className="h-auto px-4 py-3 font-semibold">Status</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {loading ? (
                                            <TableRow className="border-t border-white/10 hover:bg-transparent">
                                                <TableCell colSpan={5} className="px-4 py-12 text-center text-sm text-txt-muted">
                                                    Loading KYC records...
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
                                        {pagedRows.map((row) => (
                                            <TableRow
                                                key={row.id}
                                                className="border-t border-white/10 text-sm text-white/90 cursor-pointer hover:bg-white/[0.03]"
                                                onClick={() => {
                                                    setSelectedKycId(row.id);
                                                    setDecisionComment("");
                                                    setDetailError(null);
                                                    const prefetched = prefetchedDetailsRef.current[row.id];
                                                    if (prefetched) {
                                                        setKycDetail(prefetched);
                                                        setDetailLoading(false);
                                                    } else {
                                                        setKycDetail(null);
                                                        setDetailLoading(true);
                                                    }
                                                }}
                                            >
                                                <TableCell className="px-4 py-3 font-medium">{row.name}</TableCell>
                                                <TableCell className="px-4 py-3">{row.country}</TableCell>
                                                <TableCell className="px-4 py-3">{row.submitted}</TableCell>
                                                <TableCell className="px-4 py-3">{row.reviewer}</TableCell>
                                                <TableCell className="px-4 py-3">
                                                    <StatusPill label={row.status} tone={getStatusTone(row.status)} />
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                        {pagedRows.length === 0 && !loading && !error ? (
                                            <TableRow className="border-t border-white/10 hover:bg-transparent">
                                                <TableCell colSpan={5} className="px-4 py-12 text-center text-sm text-txt-muted">
                                                    No KYC records match the current filters.
                                                </TableCell>
                                            </TableRow>
                                        ) : null}
                                    </TableBody>
                                </Table>
                            </div>

                            <Pagination
                                totalItems={paginationTotalItems}
                                itemsPerPage={itemsPerPage}
                                currentPage={safePage}
                                onPageChange={setCurrentPage}
                                onItemsPerPageChange={(count) => {
                                    setItemsPerPage(count);
                                    setCurrentPage(1);
                                }}
                                itemsLabel="KYC Queue"
                                className="mt-5 border-t border-white/10 pt-5 text-xs"
                            />
                        </div>
                    </section>
                </div>

                <FormModal
                    open={Boolean(selectedKycId) && !isRejectConfirmOpen}
                    onClose={closeKycModal}
                    title="KYC View"
                    description="Review verification detail and submit your decision."
                    footer={(
                        <>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setIsRejectConfirmOpen(true)}
                                disabled={detailLoading || Boolean(detailError) || !kycDetail}
                            >
                                Reject
                            </Button>
                            <Button
                                type="button"
                                variant="primary"
                                onClick={handleApprove}
                                loading={actionLoading === "approve"}
                                disabled={detailLoading || Boolean(detailError) || !kycDetail}
                            >
                                Approve
                            </Button>
                        </>
                    )}
                >
                    {detailLoading ? (
                        <p className="text-sm text-txt-muted">Loading KYC detail...</p>
                    ) : detailError ? (
                        <p className="text-sm text-error-base">{detailError}</p>
                    ) : kycDetail ? (
                        <>
                            <div className="rounded-xl border border-border-subtle bg-card/40 p-4 flex flex-col gap-2">
                                <div className="flex items-center gap-2">
                                    <StatusPill label={kycDetail.status} tone={getStatusTone(kycDetail.status)} />
                                    <StatusPill
                                        label={kycDetail.eligibilityStatus}
                                        tone={kycDetail.eligibilityStatus === "ELIGIBLE" ? "success" : kycDetail.eligibilityStatus === "NOT_ELIGIBLE" ? "error" : "info"}
                                    />
                                </div>
                                <p className="text-white font-semibold text-base">
                                    {kycDetail.user.fullName || "Unknown user"}
                                </p>
                                <p className="text-xs text-txt-muted">
                                    {kycDetail.user.email} • Submitted {formatDate(kycDetail.createdAt)}
                                </p>
                                <p className="text-xs text-txt-muted">
                                    Provider: {formatEnumLabel(kycDetail.provider)}{kycDetail.providerRef ? ` • Ref: ${kycDetail.providerRef}` : ""}
                                </p>
                                {kycDetail.jurisdiction ? (
                                    <p className="text-xs text-txt-muted">Jurisdiction: {kycDetail.jurisdiction}</p>
                                ) : null}
                                {kycDetail.rejectionReason ? (
                                    <p className="text-xs text-warning-base">Previous rejection: {kycDetail.rejectionReason}</p>
                                ) : null}
                            </div>

                            <div className="rounded-xl border border-border-subtle bg-card/40 p-4">
                                <p className="text-xs uppercase tracking-wide text-txt-muted mb-2">Decision</p>
                                <textarea
                                    value={decisionComment}
                                    onChange={(event) => setDecisionComment(event.target.value)}
                                    placeholder="Comments or rejection reason"
                                    className="w-full min-h-[92px] rounded-lg border border-white/15 bg-input-bg p-3 text-sm text-white placeholder:text-txt-muted outline-none focus:border-border-focus"
                                />
                            </div>
                        </>
                    ) : (
                        <p className="text-sm text-txt-muted">No KYC detail available.</p>
                    )}
                </FormModal>

                <RejectConfirmModal
                    open={isRejectConfirmOpen}
                    onClose={() => setIsRejectConfirmOpen(false)}
                    title="KYC Reject"
                    description={`Are you sure to reject ${kycDetail?.user.fullName || "this applicant"}?`}
                    reasonValue={decisionComment}
                    onReasonChange={setDecisionComment}
                    onConfirm={handleReject}
                    isLoading={actionLoading === "reject"}
                />
            </DashboardLayout>
        </RouteGuard>
    );
}
