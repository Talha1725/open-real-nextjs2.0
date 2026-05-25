"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { PageHeader } from "@/components/dashboard/page-header";
import { KYCBanner } from "@/components/dashboard/kyc-banner";
import { InvitationsTable } from "@/components/buyer/invitations-table";
import { useAuth } from "@/components/auth/auth-provider";

export default function BuyerHomePage() {
    const { user } = useAuth();
    const router = useRouter();
    const firstName = user?.fullName?.split(" ")[0] || "Investor";

    return (
        <DashboardLayout>
            <div className="px-4 md:px-8 pt-4 md:pt-12 w-full flex flex-col min-h-[calc(100vh-64px)]">
                <div className="flex-1 flex flex-col gap-4 md:gap-10 pb-8 md:pb-20 w-full">
                    <PageHeader
                        title={`Welcome, ${firstName}`}
                        description="Review and respond to issuer transfer invitations, complete verification if needed, and track progress until completion."
                    />

                    <KYCBanner 
                        title="Buyer Verification"
                        kycStatus={user?.status}
                        onStartVerification={() => {
                            router.push("/account/verification");
                        }}
                    />

                    <InvitationsTable />
                </div>
            </div>
        </DashboardLayout>
    );
}
