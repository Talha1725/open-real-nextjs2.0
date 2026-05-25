"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { RouteGuard } from "@/components/auth/route-guard";
import { PageHeader } from "@/components/dashboard/page-header";
import { Select } from "@/components/ui/select";
import { SearchInput } from "@/components/dashboard/search-input";
import { DataTable, Column } from "@/components/issuer/data-table";
import { StatusPill } from "@/components/common/status-pill";
import { UserDetailModal } from "@/components/admin/user-detail-modal";
import { fetchAdminUsers } from "@/lib/api/admin";
import { formatDate, formatEnumLabel } from "@/lib/utils/format";
import type { BackendUserListItem, AdminUserRole, BackendUserStatus } from "@/types/admin";
import type { StatusTone } from "@/types/status-pill";
import { useToast } from "@/components/ui/toast";

const ROLE_FILTER_OPTIONS = [
    { value: "ALL_ROLES", label: "All Roles" },
    { value: "REGISTERED", label: "Registered" },
    { value: "VERIFIED", label: "Verified" },
    { value: "ISSUER", label: "Issuer" },
    { value: "ADMIN", label: "Admin" },
] as const;

const STATUS_FILTER_OPTIONS = [
    { value: "ALL_STATUS", label: "All Status" },
    { value: "ACTIVE", label: "Active" },
    { value: "SUSPENDED", label: "Suspended" },
    { value: "DEACTIVATED", label: "Deactivated" },
] as const;

function getRoleTone(role: AdminUserRole): StatusTone {
    switch (role) {
        case "SUPER_ADMIN": return "error";
        case "ADMIN": return "warning";
        case "ISSUER": return "info";
        case "VERIFIED": return "success";
        default: return "info";
    }
}

function getStatusTone(status: BackendUserStatus): StatusTone {
    switch (status) {
        case "ACTIVE": return "success";
        case "SUSPENDED": return "warning";
        case "DEACTIVATED": return "error";
        default: return "info";
    }
}

export default function AdminUsersPage() {
    const { toast } = useToast();
    const [users, setUsers] = useState<BackendUserListItem[]>([]);
    const [loading, setLoading] = useState(true);

    // Filters & Pagination
    const [searchQuery, setSearchQuery] = useState("");
    const [roleFilter, setRoleFilter] = useState<string>("ALL_ROLES");
    const [statusFilter, setStatusFilter] = useState<string>("ALL_STATUS");
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState(10);
    const [totalItems, setTotalItems] = useState(0);
    const [totalPages, setTotalPages] = useState(1);
    const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
    const [isDetailOpen, setIsDetailOpen] = useState(false);

    const loadUsers = useCallback(async () => {
        setLoading(true);
        try {
            const response = await fetchAdminUsers({
                page: currentPage,
                limit: itemsPerPage,
                search: searchQuery.trim() || undefined,
                role: roleFilter !== "ALL_ROLES" ? (roleFilter as AdminUserRole) : undefined,
                status: statusFilter !== "ALL_STATUS" ? (statusFilter as BackendUserStatus) : undefined,
            });
            setUsers(response.data);
            setTotalItems(response.meta.total);
            setTotalPages(response.meta.totalPages);
        } catch {
            toast({
                variant: "error",
                title: "Error",
                description: "Unable to fetch user list.",
            });
        } finally {
            setLoading(false);
        }
    }, [currentPage, itemsPerPage, roleFilter, statusFilter, searchQuery, toast]);

    useEffect(() => {
        const timer = setTimeout(() => {
            loadUsers();
        }, 300);
        return () => clearTimeout(timer);
    }, [loadUsers]);

    const userColumns: Column<BackendUserListItem>[] = useMemo(() => [
        {
            key: "fullName",
            label: "User",
            render: (_val, row) => (
                <div className="flex flex-col">
                    <span className="font-medium text-white">{row.fullName}</span>
                    <span className="text-[12px] text-txt-muted">{row.email}</span>
                </div>
            )
        },
        {
            key: "role",
            label: "Role",
            render: (val: AdminUserRole) => (
                <StatusPill
                    label={formatEnumLabel(val)}
                    tone={getRoleTone(val)}
                />
            )
        },
        {
            key: "status",
            label: "Status",
            render: (val: BackendUserStatus) => (
                <StatusPill
                    label={formatEnumLabel(val)}
                    tone={getStatusTone(val)}
                />
            )
        },
        {
            key: "mfaEnabled",
            label: "MFA",
            className: "text-center",
            render: (val: boolean) => (
                <span className={val ? "text-success-base" : "text-txt-muted"}>
                    {val ? "Enabled" : "Disabled"}
                </span>
            )
        },
        {
            key: "lastLoginAt",
            label: "Last Login",
            render: (val?: string | null) => val ? formatDate(val) : "Never"
        },
        {
            key: "createdAt",
            label: "Joined",
            render: (val: string) => formatDate(val)
        }
    ], []);

    const handleEdit = (user: BackendUserListItem) => {
        setSelectedUserId(user.id);
        setIsDetailOpen(true);
    };

    const handleDetailClose = (updated?: boolean) => {
        setIsDetailOpen(false);
        setSelectedUserId(null);
        if (updated) {
            loadUsers();
        }
    };

    return (
        <RouteGuard requiredRole="ADMIN">
            <DashboardLayout>
                <div className="px-4 md:px-8 pt-4 md:pt-12 w-full flex flex-col h-full bg-transparent">
                    <section className="flex flex-col gap-6">
                        <PageHeader
                            title="User Management"
                            description="Monitor tenant users, manage roles, and control account status across the platform."
                        />
                        <div className="rounded-2xl border border-border-subtle bg-card p-3 md:p-4 shadow-xl mb-5">
                            <div className="flex flex-col md:flex-row gap-4 items-center w-full mb-6">
                                <div className="flex-1 w-full">
                                    <SearchInput
                                        placeholder="Search by name or email..."
                                        value={searchQuery}
                                        onChange={(val) => {
                                            setSearchQuery(val);
                                            setCurrentPage(1);
                                        }}
                                    />
                                </div>
                                <div className="flex gap-4 w-full md:w-auto">
                                    <Select
                                        options={ROLE_FILTER_OPTIONS.map(o => ({ ...o }))}
                                        value={roleFilter}
                                        onChange={(val) => {
                                            setRoleFilter(val);
                                            setCurrentPage(1);
                                        }}
                                        className="h-11 rounded-xl border-white/20 bg-white/[0.05] text-sm"
                                        containerClassName="md:w-44"
                                    />

                                    <Select
                                        options={STATUS_FILTER_OPTIONS.map(o => ({ ...o }))}
                                        value={statusFilter}
                                        onChange={(val) => {
                                            setStatusFilter(val);
                                            setCurrentPage(1);
                                        }}
                                        className="h-11 rounded-xl border-white/20 bg-white/[0.05] text-sm"
                                        containerClassName="md:w-44"
                                    />
                                </div>
                            </div>
                            <DataTable
                                columns={userColumns}
                                data={users}
                                isLoading={loading}
                                showActions={true}
                                onActionClick={handleEdit}
                                pagination={{
                                    currentPage,
                                    totalPages,
                                    totalEntries: totalItems,
                                    limit: itemsPerPage,
                                    onPageChange: setCurrentPage
                                }}
                            />
                        </div>
                    </section>
                </div>

                <UserDetailModal
                    userId={selectedUserId}
                    open={isDetailOpen}
                    onClose={handleDetailClose}
                />
            </DashboardLayout>
        </RouteGuard>
    );
}
