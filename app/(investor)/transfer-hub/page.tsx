"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { PageHeader } from "@/components/dashboard/page-header";
import { SearchInput } from "@/components/dashboard/search-input";
import { StatCard } from "@/components/dashboard/stat-card";
import { TabNav } from "@/components/dashboard/tab-nav";
import { Select } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useAuth } from "@/components/auth/auth-provider";
import { StatusPill } from "@/components/common/status-pill";
import { formatDateYYYYMMDD } from "@/lib/utils/format";
import {
    activeTransfers,
    priorityNotices,
    pendingActions,
    completedTransfer
} from "@/public/assets/Investor-portal/trnsfer-hub";
import {
    fetchMyTransfers,
    fetchMyPriorityNotices
} from "@/lib/api/investor-transfers";
import type {
    SortFilter,
    StatusFilter,
    TransferRow,
    TransferStatus,
    TransferTab,
    BackendTransferStatus,
    BackendTransferCase,
    BackendPriorityNotice
} from "@/types/transfer-hub";
import type { StatCardProps } from "@/types/overview";



const TRANSFER_TABS: Array<{ key: TransferTab; label: string }> = [
    { key: "requests", label: "My Requests" },
    { key: "notices", label: "Notices" },
    { key: "history", label: "History" },
];

const STATUS_FILTERS: Array<{ value: StatusFilter; label: string }> = [
    { value: "ALL", label: "All Status" },
    { value: "SUBMITTED", label: "Submitted" },
    { value: "PRIORITY_WINDOW", label: "Priority Window" },
    { value: "UNDER_REVIEW", label: "Under Compliance Review" },
    { value: "PENDING_VERIFICATION", label: "Verification Pending" },
    { value: "APPROVED", label: "Approved" },
    { value: "REGISTER_UPDATE", label: "Register Update" },
    { value: "COMPLETED", label: "Completed" },
    { value: "CANCELLED", label: "Cancelled" },
];

const SORT_FILTERS: Array<{ value: SortFilter; label: string }> = [
    { value: "LATEST_ACTIVITY", label: "Latest Activity" },
    { value: "DUE_DATE", label: "Due Date" },
];


const STATUS_UI: Record<TransferStatus, { label: string; tone: "success" | "warning" | "error" | "info" | "neutral" }> = {
    SUBMITTED: { label: "Submitted", tone: "info" },
    PRIORITY_WINDOW: { label: "Priority Window Open", tone: "warning" },
    UNDER_REVIEW: { label: "Under Compliance Review", tone: "info" },
    PENDING_VERIFICATION: { label: "Verification Pending", tone: "warning" },
    APPROVED: { label: "Request Approved", tone: "success" },
    REGISTER_UPDATE: { label: "Register Update In Progress", tone: "info" },
    COMPLETED: { label: "Completed", tone: "success" },
    CANCELLED: { label: "Cancelled", tone: "error" },
};

const BACKEND_STATUS_MAP: Record<BackendTransferStatus, TransferStatus> = {
    DRAFT: "SUBMITTED",
    SUBMITTED: "SUBMITTED",
    RULES_CHECK: "UNDER_REVIEW",
    MANAGER_REVIEW: "UNDER_REVIEW",
    PRIORITY_WINDOW: "PRIORITY_WINDOW",
    ESCALATED: "UNDER_REVIEW",
    KYC_READY: "PENDING_VERIFICATION",
    BUYER_SELECTED: "PENDING_VERIFICATION",
    BUYER_VERIFICATION_PENDING: "PENDING_VERIFICATION",
    COMPLIANCE_REVIEW: "UNDER_REVIEW",
    DOCS_PENDING: "APPROVED",
    PAYMENT_PENDING: "APPROVED",
    PAYMENT_CONFIRMED: "APPROVED",
    REGISTER_UPDATE_IN_PROGRESS: "REGISTER_UPDATE",
    FINALIZING: "REGISTER_UPDATE",
    COMPLETED: "COMPLETED",
    REJECTED: "CANCELLED",
    EXPIRED: "CANCELLED",
    CANCELLED: "CANCELLED",
};

const getNextAction = (status: BackendTransferStatus): string => {
    switch (status) {
        case "MANAGER_REVIEW": return "Awaiting Compliance";
        case "PRIORITY_WINDOW": return "ROFR Window Open";
        case "KYC_READY": return "Verification Pending";
        case "DOCS_PENDING": return "Sign Documents";
        case "PAYMENT_PENDING": return "Confirm Payment";
        case "PAYMENT_CONFIRMED": return "Settling";
        case "REGISTER_UPDATE_IN_PROGRESS": return "Settling";
        case "COMPLETED": return "None";
        case "REJECTED": return "None";
        case "EXPIRED": return "None";
        case "CANCELLED": return "None";
        case "ESCALATED": return "Manual Review";
        default: return "Pending";
    }
};


export default function TransferHubPage() {
    const router = useRouter();
    const { user } = useAuth();

    const [activeTab, setActiveTab] = useState<TransferTab>("requests");
    const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
    const [sortFilter, setSortFilter] = useState<SortFilter>("LATEST_ACTIVITY");
    const [searchTerm, setSearchTerm] = useState("");

    const [transfers, setTransfers] = useState<BackendTransferCase[]>([]);
    const [notices, setNotices] = useState<BackendPriorityNotice[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    const role = (user?.role ?? "").toUpperCase();
    const shouldRedirectToHome = Boolean(role && role !== "VERIFIED");

    useEffect(() => {
        if (shouldRedirectToHome) {
            router.replace("/home");
            return;
        }

        async function loadData() {
            try {
                setIsLoading(true);
                const [transfersRes, noticesRes] = await Promise.all([
                    fetchMyTransfers({ limit: 100 }),
                    fetchMyPriorityNotices()
                ]);
                setTransfers(transfersRes.data);
                setNotices(noticesRes);
            } catch (error) {
                console.error("Failed to load transfer data:", error);
            } finally {
                setIsLoading(false);
            }
        }

        loadData();
    }, [router, shouldRedirectToHome]);

    const allRows = useMemo(() => {
        const transferRows: TransferRow[] = transfers.map(t => ({
            id: t.id,
            tab: (t.status === "COMPLETED" || t.status === "CANCELLED") ? "history" : "requests",
            transferCaseId: t.reference,
            holding: t.opportunityTitle,
            quantity: t.quantity,
            status: BACKEND_STATUS_MAP[t.status],
            dueDate: "-",
            nextAction: getNextAction(t.status),
            lastActivity: formatDateYYYYMMDD(t.updatedAt, true),
        }));

        const noticeRows: TransferRow[] = notices.map(n => ({
            id: n.id,
            tab: (n.status === "PENDING") ? "notices" : "history",
            transferCaseId: n.transferCase.reference,
            holding: "Co-holder Offering",
            quantity: n.transferCase.quantity,
            status: n.status === "PENDING" ? "UNDER_REVIEW" : "COMPLETED",
            dueDate: formatDateYYYYMMDD(n.expiresAt),
            nextAction: n.status === "PENDING" ? "Action Required" : "None",
            lastActivity: formatDateYYYYMMDD(n.createdAt, true),
        }));

        return [...transferRows, ...noticeRows];
    }, [transfers, notices]);

    const metrics = useMemo(() => {
        const activeRequests = transfers.filter(t => !["COMPLETED", "CANCELLED"].includes(t.status)).length;
        const activeNotices = notices.filter(n => n.status === "PENDING").length;
        const pending = transfers.filter(t => !["COMPLETED", "CANCELLED", "MANAGER_REVIEW"].includes(t.status)).length + activeNotices;
        const completed = transfers.filter(t => t.status === "COMPLETED").length;

        return [
            { title: "Active Transfer Requests", value: String(activeRequests), icon: activeTransfers },
            { title: "Priority Notices", value: String(activeNotices), icon: priorityNotices },
            { title: "Pending Actions", value: String(pending), icon: pendingActions },
            { title: "Completed Transfers", value: String(completed), icon: completedTransfer },
        ];
    }, [transfers, notices]);

    const filteredRows = useMemo(() => {
        const term = searchTerm.trim().toLowerCase();
        const tabbed = allRows.filter((row) => row.tab === activeTab);
        const byStatus =
            statusFilter === "ALL"
                ? tabbed
                : tabbed.filter((row) => row.status === statusFilter);
        const bySearch = term
            ? byStatus.filter((row) =>
                [
                    row.transferCaseId,
                    row.holding,
                    row.nextAction,
                    row.status,
                    row.lastActivity,
                ]
                    .join(" ")
                    .toLowerCase()
                    .includes(term),
            )
            : byStatus;

        return bySearch.sort((a, b) => {
            if (sortFilter === "DUE_DATE") {
                if (a.dueDate === "-") return 1;
                if (b.dueDate === "-") return -1;
                return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
            }
            return new Date(b.lastActivity).getTime() - new Date(a.lastActivity).getTime();
        });
    }, [activeTab, allRows, searchTerm, sortFilter, statusFilter]);

    if (shouldRedirectToHome) {
        return null;
    }

    return (
        <DashboardLayout>
            <div className="px-4 md:px-8 pt-4 md:pt-12 w-full flex flex-col min-h-[calc(100vh-64px)]">
                <div className="flex-1 flex flex-col gap-4 md:gap-10 pb-8 md:pb-20 w-full">
                    <div className="md:hidden flex flex-col items-center text-center gap-1">
                        <h1 className="text-white text-[22px] font-bold tracking-tight">Transfers Hub</h1>
                        <p className="text-txt-muted text-[11px] leading-[1.4]">
                            View and manage all ownership transfer requests and notices.
                        </p>
                    </div>
                    <div className="hidden md:block">
                        <PageHeader
                            title="Transfers Hub"
                            description="View and manage all ownership transfer requests and notices."
                        />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 md:gap-5">
                        {metrics.map((metric) => (
                            <StatCard
                                key={metric.title}
                                title={metric.title}
                                value={isLoading ? "..." : metric.value}
                                icon={metric.icon}
                                cardClassName="bg-card border-border-subtle rounded-2xl"
                                valueClassName="text-[36px] leading-none font-semibold text-white mt-1"
                                titleClassName="text-[13px] font-semibold text-[#DEE3EA]"
                            />
                        ))}
                    </div>

                    <section className="rounded-2xl border border-border-subtle bg-card overflow-hidden">
                        <div className="border-b border-border-subtle px-4 md:px-6">
                            <TabNav
                                items={TRANSFER_TABS}
                                activeKey={activeTab}
                                onChange={setActiveTab}
                            />
                        </div>

                        <div className="p-4 md:p-6">
                            <div className="flex flex-col xl:flex-row gap-3 mb-4">
                                <SearchInput
                                    value={searchTerm}
                                    onChange={setSearchTerm}
                                    className="flex-1"
                                />

                                <Select
                                    options={STATUS_FILTERS}
                                    value={statusFilter}
                                    onChange={(value) => setStatusFilter(value as StatusFilter)}
                                    containerClassName="w-full xl:w-[180px]"
                                    className="h-10 rounded-lg  border-border-subtle text-[#D6DBE4] focus:border-[#4A7FC1]"
                                />
                                <Select
                                    options={SORT_FILTERS}
                                    value={sortFilter}
                                    onChange={(value) => setSortFilter(value as SortFilter)}
                                    containerClassName="w-full xl:w-[180px]"
                                    className="h-10 rounded-lg border-border-subtle text-[#D6DBE4] focus:border-[#4A7FC1]"
                                />
                            </div>

                            <div className="overflow-hidden rounded-lg border border-border-subtle">
                                <Table className="min-w-[980px]">
                                    <TableHeader>
                                        <TableRow className="bg-[#4A7FC133] text-left text-[11px] uppercase tracking-wide text-white/90 border-b border-white/40 hover:bg-[#4A7FC133] transition-colors">
                                            <TableHead className="px-4 py-3 font-semibold text-[#E4E8EF] border-b border-white/40">TRANSFER CASE ID</TableHead>
                                            <TableHead className="px-4 py-3 font-semibold text-[#E4E8EF] border-b border-white/40">HOLDING / SPV</TableHead>
                                            <TableHead className="px-4 py-3 font-semibold text-[#E4E8EF] border-b border-white/40">QUANTITY</TableHead>
                                            <TableHead className="px-4 py-3 font-semibold text-[#E4E8EF] border-b border-white/40">STATUS</TableHead>
                                            <TableHead className="px-4 py-3 font-semibold text-[#E4E8EF] border-b border-white/40">DUE DATE</TableHead>
                                            <TableHead className="px-4 py-3 font-semibold text-[#E4E8EF] border-b border-white/40">NEXT ACTION</TableHead>
                                            <TableHead className="px-4 py-3 font-semibold text-[#E4E8EF] border-b border-white/40">LAST ACTIVITY</TableHead>
                                            <TableHead className="px-4 py-3 font-semibold text-[#E4E8EF] border-b border-white/40 text-right">ACTION</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody className="bg-card">
                                        {filteredRows.length === 0 ? (
                                            <TableRow className="border-t border-border-subtle/80 hover:bg-transparent">
                                                <TableCell colSpan={8} className="py-10 px-4 text-center text-sm text-[#A9B0BA]">
                                                    No records found for the selected filters.
                                                </TableCell>
                                            </TableRow>
                                        ) : (
                                            filteredRows.map((row) => {
                                                const statusUi = STATUS_UI[row.status];
                                                return (
                                                    <TableRow key={row.id} className="border-t border-border-subtle/80 hover:bg-transparent">
                                                        <TableCell className="px-4 py-3 text-[13px] text-[#E8ECF2]">{row.transferCaseId}</TableCell>
                                                        <TableCell className="px-4 py-3 text-[13px] text-[#E8ECF2]">{row.holding}</TableCell>
                                                        <TableCell className="px-4 py-3 text-[13px] text-[#E8ECF2]">{row.quantity}</TableCell>
                                                        <TableCell className="px-4 py-3 text-[13px] text-[#E8ECF2]">
                                                            <StatusPill label={statusUi.label} tone={statusUi.tone} />
                                                        </TableCell>
                                                        <TableCell className="px-4 py-3 text-[13px] text-[#E8ECF2]">{row.dueDate}</TableCell>
                                                        <TableCell className="px-4 py-3 text-[13px] text-[#E8ECF2]">{row.nextAction}</TableCell>
                                                        <TableCell className="px-4 py-3 text-[13px] text-[#E8ECF2]">{row.lastActivity}</TableCell>
                                                        <TableCell className="px-4 py-3 text-[13px] text-[#E8ECF2] text-right">
                                                            <Link
                                                                href={`/transfer-hub/${row.id}`}
                                                                className="inline-flex h-7 px-4 items-center justify-center rounded-md border border-[#4A7FC1] text-[#A9CBF4] text-xs font-semibold hover:bg-[#4A7FC1]/15 transition-colors"
                                                            >
                                                                View
                                                            </Link>
                                                        </TableCell>
                                                    </TableRow>
                                                );
                                            })
                                        )}
                                    </TableBody>
                                </Table>
                            </div>
                        </div>
                    </section>
                </div>
            </div>
        </DashboardLayout>
    );
}
