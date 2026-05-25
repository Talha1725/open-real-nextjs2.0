"use client";

import { useEffect, useState } from "react";
import { getIssuerDashboard } from "@/lib/api/issuer";
import { DashboardOpportunity, IssuerDashboardData } from "@/types/issuer";
import { Column, DataTable } from "./data-table";
import { StatusTone } from "@/types/status-pill";
import { StatusPill } from "../common/status-pill";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { formatEnum } from "@/lib/utils/format";

const columns: Column<DashboardOpportunity>[] = [
    {
        key: "title",
        label: "Opportunity Title",
        className: "min-w-[200px] max-md:min-w-[10rem]",
        cellClassName:
            "max-md:whitespace-normal max-md:break-words max-md:overflow-visible max-md:[text-overflow:clip] text-white font-medium align-top",
    },
    {
        key: "assetClass",
        label: "Asset Class",
        className: "text-white font-medium",
        render: (value) => formatEnum(value),
    },
    {
        key: "status",
        label: "Status",
        className: "text-white font-medium",
        render: (value) => {
            const tone: StatusTone =
                value === "LIVE" ? "success" : 
                (value === "DRAFT" || value === "CHANGES_REQUESTED") ? "warning" : 
                value === "REJECTED" ? "error" : "info";
            return <StatusPill label={formatEnum(value)} tone={tone} />;
        }
    },
    {
        key: "createdAt",
        label: "Created At",
        className: "text-white font-medium",
        render: (v) => v ? new Date(v).toLocaleDateString() : "-",
    },
    {
        key: "updatedAt",
        label: "Updated At",
        className: "text-white font-medium",
        render: (v) => v ? new Date(v).toLocaleDateString() : "-",
    },
];

export function RecentOpportunities() {
    const [opportunities, setOpportunities] = useState<DashboardOpportunity[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        getIssuerDashboard()
            .then((data: IssuerDashboardData) => {
                setOpportunities(data.recentOpportunities || []);
            })
            .catch(console.error)
            .finally(() => setLoading(false));
    }, []);

    return (
        <section className="w-full min-w-0 overflow-hidden rounded-2xl border border-border-subtle bg-card p-5 shadow-lg shadow-black/10 backdrop-blur-sm md:p-6">
            <div className="mb-4 flex min-w-0 flex-col gap-3 sm:mb-6 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                <h2 className="min-w-0 text-lg font-semibold text-white md:text-xl">
                    Recent Opportunities
                </h2>
                <Link href="/issuer/opportunities/new" className="inline-flex shrink-0 self-start sm:self-auto">
                    <Button
                        variant="primary"
                        className="h-9 whitespace-nowrap rounded-lg px-3 text-xs sm:h-10 sm:rounded-xl sm:px-4 sm:text-sm md:h-11 md:px-5 md:text-base"
                    >
                        Create new opportunity
                    </Button>
                </Link>
            </div>
            {/* Full-bleed scroll: aligns with section padding; table keeps min width so all columns stay reachable */}
            <div className="-mx-5 min-w-0 overflow-x-auto overscroll-x-contain md:-mx-6">
                <div className="min-w-0 px-5 md:px-6">
                    <DataTable
                        className="gap-0"
                        columns={columns}
                        data={opportunities}
                        showActions
                        isLoading={loading}
                        actionHref={(row) => `/issuer/opportunities/${row.id}`}
                        scrollAreaClassName="overflow-x-visible px-0 lg:overflow-x-visible"
                        tbodyCellClassName="align-top"
                    />
                </div>
            </div>
        </section>
    );
}
