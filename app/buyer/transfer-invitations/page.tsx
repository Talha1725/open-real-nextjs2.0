"use client";

import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { PageHeader } from "@/components/dashboard/page-header";
import { InvitationsTable } from "@/components/buyer/invitations-table";

export default function BuyerInvitationsListPage() {
    return (
        <DashboardLayout>
            <div className="px-4 md:px-8 pt-4 md:pt-12 w-full flex flex-col min-h-[calc(100vh-64px)] pb-20 gap-6">
                <PageHeader
                    title="Transfer invitations"
                    description="Open an invitation, review the details, and accept or decline."
                />
                <InvitationsTable />
            </div>
        </DashboardLayout>
    );
}

