"use client";

import { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { Button } from "@/components/ui/button";
import { Column, DataTable } from "@/components/issuer/data-table";
import { StatusPill } from "@/components/common/status-pill";
import { DashboardOpportunity, PaginatedOpportunityList } from "@/types/issuer";
import { StatusTone } from "@/types/status-pill";
import { Plus } from "lucide-react";
import Link from "next/link";
import { getIssuerOpportunities } from "@/lib/api/issuer";
import { formatEnum } from "@/lib/utils/format";

const STATUS_TONES: Record<string, StatusTone> = {
    LIVE: "success",
    APPROVED: "success",
    DRAFT: "warning",
    SUBMITTED: "info",
    UNDER_REVIEW: "info",
    CHANGES_REQUESTED: "warning",
    REJECTED: "error",
    CLOSED: "info",
};

const columns: Column<DashboardOpportunity>[] = [
    {
        key: "title",
        label: "Opportunity Title",
        className: "min-w-[200px] max-md:min-w-[10rem]",
        cellClassName:
            "max-md:whitespace-normal max-md:break-words max-md:overflow-visible max-md:[text-overflow:clip] font-medium align-top",
    },
    {
        key: "assetClass",
        label: "Asset Class",
        className: "font-medium",
        render: (val) => formatEnum(val),
    },
    {
        key: "status",
        label: "Status",
        className: "font-medium",
        render: (value) => {
            const tone = STATUS_TONES[value] || "info";
            return <StatusPill label={formatEnum(value)} tone={tone} />;
        }
    },
    {
        key: "createdAt",
        label: "Created At",
        className: "font-medium",
        render: (val) => (val ? new Date(val).toLocaleDateString() : "-"),
    },
    {
        key: "updatedAt",
        label: "Updated At",
        className: "font-medium",
        render: (val) => (val ? new Date(val).toLocaleDateString() : "-"),
    },
];

export default function OpportunitiesPage() {
    const [data, setData] = useState<PaginatedOpportunityList | null>(null);
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(1);
    const [limit] = useState(10);

    const fetchOpportunities = (currentPage: number) => {
        setLoading(true);
        getIssuerOpportunities({ page: currentPage, limit })
            .then(setData)
            .catch(console.error)
            .finally(() => setLoading(false));
    };

    useEffect(() => {
        fetchOpportunities(page);
    }, [page, limit]);

    return (
        <DashboardLayout>
            <div className="flex h-full w-full flex-col px-4 pt-4 md:px-8 md:pt-12">
                <div className="flex min-w-0 flex-col gap-6 md:gap-8">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div>
                            <h1 className="text-2xl md:text-3xl font-semibold text-white">Opportunities</h1>
                            <p className="text-sm text-white/70">Manage your investment opportunities</p>
                        </div>
                        <Button asChild variant="primary" className="rounded-xl text-sm md:text-base px-4 md:px-5 gap-2">
                            <Link href="/issuer/opportunities/new">
                                <Plus size={18} />
                                New Opportunity
                            </Link>
                        </Button>
                    </div>

                    <section className="w-full min-w-0 overflow-hidden rounded-2xl border border-border-subtle bg-card p-5 shadow-lg shadow-black/10 backdrop-blur-sm md:p-6">
                        <div className="mb-4 flex items-center justify-between md:mb-6">
                            <h2 className="text-lg font-semibold text-white md:text-xl">Managed Opportunities</h2>
                        </div>

                        <div className="-mx-5 min-w-0 overflow-x-auto overscroll-x-contain md:-mx-6">
                            <div className="min-w-0 px-5 md:px-6">
                                <DataTable
                                    className="gap-0"
                                    columns={columns}
                                    data={data?.data || []}
                                    showActions
                                    isLoading={loading}
                                    actionHref={(row) => `/issuer/opportunities/${row.id}`}
                                    scrollAreaClassName="overflow-x-visible px-0 lg:overflow-x-visible"
                                    tbodyCellClassName="align-top"
                                    pagination={{
                                        currentPage: page,
                                        totalPages: data?.meta.totalPages || 1,
                                        totalEntries: data?.meta.total || 0,
                                        limit: limit,
                                        onPageChange: (newPage) => setPage(newPage),
                                    }}
                                />
                            </div>
                        </div>
                    </section>
                </div>
            </div>
        </DashboardLayout>
    );
}
