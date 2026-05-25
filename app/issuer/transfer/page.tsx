"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { PageHeader } from "@/components/dashboard/page-header";
import { DataTable } from "@/components/issuer/data-table";
import { StatusPill } from "@/components/common/status-pill";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { getIssuerTransfers } from "@/lib/api/issuer";
import { AlertCircle, RefreshCcw, Search } from "lucide-react";
import { FetchTransfersResponse, BackendTransferCase } from "@/types/transfer-hub";
import { getTransferStatusUI } from "@/lib/utils/transfer-status";
import {
    formatBuyerVerificationForTable,
    formatPriorityStateForTable,
    formatTransferPartyName,
} from "@/lib/utils/issuer-transfer-actions";


export default function TransferQueuePage() {
    const router = useRouter();
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("ALL");
    const [opportunityId, setOpportunityId] = useState("");
    const [assignedToUserId, setAssignedToUserId] = useState("");
    const [dueAfter, setDueAfter] = useState("");
    const [dueBefore, setDueBefore] = useState("");
    const [priorityState, setPriorityState] = useState("ALL");
    const [buyerVerificationState, setBuyerVerificationState] = useState("ALL");
    const [data, setData] = useState<FetchTransfersResponse | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [page, setPage] = useState(1);
    const [limit] = useState(10);

    const fetchData = useCallback(async () => {
        setIsLoading(true);
        try {
            const response = await getIssuerTransfers({
                status: statusFilter,
                opportunityId: opportunityId.trim() || undefined,
                assignedToUserId: assignedToUserId.trim() || undefined,
                dueAfter: dueAfter ? new Date(dueAfter).toISOString() : undefined,
                dueBefore: dueBefore ? new Date(dueBefore).toISOString() : undefined,
                priorityState: priorityState === "ALL" ? undefined : priorityState,
                buyerVerificationState: buyerVerificationState === "ALL" ? undefined : buyerVerificationState,
                referenceContains: search.trim() || undefined,
                page,
                limit,
            });
            setData(response);
        } catch (error) {
            console.error("Failed to fetch transfers:", error);
        } finally {
            setIsLoading(false);
        }
    }, [
        statusFilter,
        opportunityId,
        assignedToUserId,
        dueAfter,
        dueBefore,
        priorityState,
        buyerVerificationState,
        search,
        page,
        limit,
    ]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const columns = [
        {
            key: "reference",
            label: "CASE ID",
            className: "min-w-[140px]",
            render: (val: string) => (
                <div className="truncate max-w-[130px]" title={val}>
                    <span className="text-white/90">{val || "—"}</span>
                </div>
            )
        },
        {
            key: "opportunity",
            label: "SPV / ASSET",
            className: "min-w-[220px]",
            render: (_Value: any, row: BackendTransferCase) => (
                <div className="flex flex-col">
                    <span className="font-semibold text-white truncate" title={row.opportunity?.title || row.opportunityTitle}>
                        {row.opportunity?.title || row.opportunityTitle || "—"}
                    </span>
                    {row.opportunity?.region && (
                        <span className="text-[10px] text-white/50 truncate">
                            {row.opportunity.region}
                        </span>
                    )}
                </div>
            )
        },
        {
            key: "seller",
            label: "SELLER",
            className: "min-w-[150px]",
            render: (_Val: any, row: BackendTransferCase) => {
                const sellerName = formatTransferPartyName(row.seller?.fullName, row.seller?.email);
                return (
                    <div className="truncate" title={sellerName}>
                        {sellerName}
                    </div>
                );
            }
        },
        {
            key: "quantity",
            label: "QTY",
            className: "min-w-[80px]",
            render: (val: number) => val?.toLocaleString() || "0"
        },
        {
            key: "priority",
            label: "PRIORITY",
            className: "min-w-[100px]",
            render: (_Val: any, row: BackendTransferCase) => {
                const escalated = row.status === "ESCALATED";
                const ps = formatPriorityStateForTable(row.priorityState);
                return (
                    <span className={escalated ? "text-error-base" : "text-white/70"}>
                        {escalated ? `Escalated · ${ps}` : ps}
                    </span>
                );
            },
        },
        {
            key: "buyerKyc",
            label: "BUYER KYC",
            className: "min-w-[110px]",
            render: (_Val: any, row: BackendTransferCase) => {
                const { label, className } = formatBuyerVerificationForTable(row.buyerVerificationState);
                return <span className={className}>{label}</span>;
            },
        },
        {
            key: "createdAt",
            label: "DATE",
            className: "min-w-[110px]",
            render: (val: string) => val ? new Date(val).toLocaleDateString() : "—"
        },
        {
            key: "flag",
            label: "FLAG",
            className: "min-w-[60px]",
            render: (_Val: any, row: BackendTransferCase) => row.status === "ESCALATED" ? (
                <AlertCircle className="w-4 h-4 text-error-base fill-error-base/10" />
            ) : null
        },
        {
            key: "buyer",
            label: "BUYER",
            className: "min-w-[150px]",
            render: (_Val: any, row: BackendTransferCase) => {
                const buyerName = formatTransferPartyName(row.buyer?.fullName, row.buyer?.email);
                return (
                    <div className="truncate" title={buyerName}>
                        {buyerName}
                    </div>
                );
            }
        },
        {
            key: "status",
            label: "STATUS",
            className: "min-w-[12rem] w-[12rem]",
            cellClassName: "overflow-visible whitespace-normal min-w-[12rem]",
            render: (value: string) => {
                const { label, tone } = getTransferStatusUI(value as any);
                return <StatusPill label={label} tone={tone} />;
            },
        },
    ];

    const tableRows = data?.data ?? [];

    return (
        <DashboardLayout>
            <div className="px-4 md:px-8 pt-4 md:pt-12 w-full flex flex-col h-full gap-8 mb-12">
                {/* Header section */}
                <PageHeader
                    title="Transfer Queue"
                    description="Manage ownership transfer requests and approval workflows across all SPVs."
                    action={
                        <Button
                            variant="ghost"
                            onClick={fetchData}
                            disabled={isLoading}
                            className="bg-white/5 border border-white/10 hover:bg-white/10 text-white rounded-[10px] px-6 h-11 transition-all flex items-center gap-2"
                        >
                            <RefreshCcw className={`w-4 h-4 ${isLoading ? "animate-spin" : ""}`} />
                            Refresh
                        </Button>
                    }
                />

                {/* Main section */}
                <section className="w-full rounded-2xl border border-border-subtle bg-card backdrop-blur-sm p-5 md:p-6 shadow-lg shadow-black/10">
                    <h2 className="text-lg font-semibold text-white mb-6">Transfer cases</h2>

                    <div className="flex flex-col lg:flex-row items-center gap-4 mb-8">
                        <div className="w-full lg:flex-1">
                            <Input
                                placeholder="Search Case ID or Asset"
                                value={search}
                                onChange={(e) => {
                                    setSearch(e.target.value);
                                    setPage(1);
                                }}
                                leftIcon={<Search className="w-4 h-4" />}
                                className="bg-white/[0.02] border-white/10 h-10 rounded-[10px]"
                            />
                        </div>
                        <div className="w-full lg:w-[200px]">
                            <Select
                                placeholder="All Status"
                                options={[
                                    { label: "All Status", value: "ALL" },
                                    { label: "Draft", value: "DRAFT" },
                                    { label: "Submitted", value: "SUBMITTED" },
                                    { label: "Rules check", value: "RULES_CHECK" },
                                    { label: "Manager Review", value: "MANAGER_REVIEW" },
                                    { label: "Priority window", value: "PRIORITY_WINDOW" },
                                    { label: "KYC Ready", value: "KYC_READY" },
                                    { label: "Buyer selected", value: "BUYER_SELECTED" },
                                    { label: "Buyer verification pending", value: "BUYER_VERIFICATION_PENDING" },
                                    { label: "Compliance review", value: "COMPLIANCE_REVIEW" },
                                    { label: "Docs Pending", value: "DOCS_PENDING" },
                                    { label: "Payment pending", value: "PAYMENT_PENDING" },
                                    { label: "Payment confirmed", value: "PAYMENT_CONFIRMED" },
                                    { label: "Register update", value: "REGISTER_UPDATE_IN_PROGRESS" },
                                    { label: "Completed", value: "COMPLETED" },
                                    { label: "Rejected", value: "REJECTED" },
                                    { label: "Expired", value: "EXPIRED" },
                                    { label: "Cancelled", value: "CANCELLED" },
                                    { label: "Escalated", value: "ESCALATED" },
                                ]}
                                value={statusFilter}
                                onChange={(v) => {
                                    setStatusFilter(v);
                                    setPage(1);
                                }}
                                className="bg-white/[0.02] border-white/10 h-10 rounded-[10px]"
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-8">
                        <Input
                            label="SPV / opportunityId (optional)"
                            placeholder="uuid"
                            value={opportunityId}
                            onChange={(e) => {
                                setOpportunityId(e.target.value);
                                setPage(1);
                            }}
                            className="bg-white/[0.02] border-white/10 h-10 rounded-[10px]"
                        />
                        <Input
                            label="Assigned to userId (optional)"
                            placeholder="uuid"
                            value={assignedToUserId}
                            onChange={(e) => {
                                setAssignedToUserId(e.target.value);
                                setPage(1);
                            }}
                            className="bg-white/[0.02] border-white/10 h-10 rounded-[10px]"
                        />
                        <div className="grid grid-cols-2 gap-4 min-w-0 [&_.flex.flex-col]:min-w-0">
                            <Input
                                label="Due after"
                                type="date"
                                value={dueAfter}
                                onChange={(e) => {
                                    setDueAfter(e.target.value);
                                    setPage(1);
                                }}
                                className="bg-white/[0.02] border-white/10 h-10 rounded-[10px]"
                            />
                            <Input
                                label="Due before"
                                type="date"
                                value={dueBefore}
                                onChange={(e) => {
                                    setDueBefore(e.target.value);
                                    setPage(1);
                                }}
                                className="bg-white/[0.02] border-white/10 h-10 rounded-[10px]"
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-8">
                        <Select
                            label="Priority state"
                            placeholder="All"
                            options={[
                                { label: "All", value: "ALL" },
                                { label: "None", value: "NONE" },
                                { label: "Open", value: "OPEN" },
                                { label: "Closed", value: "CLOSED" },
                            ]}
                            value={priorityState}
                            onChange={(v) => {
                                setPriorityState(v);
                                setPage(1);
                            }}
                            className="bg-white/[0.02] border-white/10 h-10 rounded-[10px]"
                        />
                        <Select
                            label="Buyer verification state"
                            placeholder="All"
                            options={[
                                { label: "All", value: "ALL" },
                                { label: "None", value: "NONE" },
                                { label: "Pending", value: "PENDING" },
                                { label: "Verified", value: "VERIFIED" },
                            ]}
                            value={buyerVerificationState}
                            onChange={(v) => {
                                setBuyerVerificationState(v);
                                setPage(1);
                            }}
                            className="bg-white/[0.02] border-white/10 h-10 rounded-[10px]"
                        />
                    </div>

                    <div className="w-full overflow-x-auto custom-scrollbar">
                        <div className="min-w-[1200px]">
                            <DataTable
                                columns={columns}
                                data={tableRows}
                                isLoading={isLoading}
                                className="border-none"
                                tableClassName="lg:table-auto"
                                pagination={data ? {
                                    currentPage: data.meta.page,
                                    totalPages: data.meta.totalPages,
                                    totalEntries: data.meta.total,
                                    limit: data.meta.limit,
                                    onPageChange: (newPage) => setPage(newPage)
                                } : undefined}
                                showActions
                                actionHref={(row: BackendTransferCase) => `/issuer/transfer/${row.id}`}
                            />
                        </div>
                    </div>
                </section>
            </div>
        </DashboardLayout>
    );
}
