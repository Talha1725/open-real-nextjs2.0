"use client";

import { OpportunityCard } from "@/components/dashboard/opportunity-card";
import { EligibilityStatus, ListingDetailSidebarProps } from "@/types/overview";

const eligibilityConfig: Record<
    EligibilityStatus,
    {
        label: string;
        className: string;
        helperText: string;
        showSubmit: boolean;
        helperBelowActions?: boolean;
    }
> = {
    not_eligible: {
        label: "You're not eligible for this opportunity",
        className:
            "border-[#B39244] bg-[#4B432F]/55 text-[#F1C75B]",
        helperText: "Eligibility required to view terms and submit a request.",
        showSubmit: false,
        helperBelowActions: true,
    },
    eligible: {
        label: "Eligibility confirmed for this opportunity.",
        className:
            "border-success-base/40 bg-success-base/10 text-success-base ",
        helperText:
            "Submit an investment request to begin the process. Our team will guide you through the next steps.",
        showSubmit: true,
    },
    pending: {
        label: "Eligibility check in progress",
        className: "border-info-base/40 bg-info-base/10 text-info-base",
        helperText: "Eligibility required to view terms and submit a request.",
        showSubmit: false,
    },
};

export function ListingDetailSidebar({
    eligibilityStatus = "not_eligible",
    similarOpportunities,
    onRequestInformation,
    onSubmitInvestmentRequest,
}: ListingDetailSidebarProps) {
    const badge = eligibilityConfig[eligibilityStatus];

    return (
        <div className="flex flex-col gap-6 lg:sticky lg:top-6">
            <div className="rounded-2xl border border-border-subtle bg-card/60 p-5 flex flex-col gap-4">
                <h2 className="text-base font-semibold text-white">
                    Interested in this opportunity?
                </h2>
                <div
                    className={`w-full rounded-lg border px-4 py-2 text-center text-xs font-medium leading-5 ${badge.className}`}
                >
                    {badge.label}
                </div>
                {!badge.helperBelowActions ? (
                    <p className="text-[11px] text-txt-muted text-center leading-relaxed">
                        {badge.helperText}
                    </p>
                ) : null}
                {badge.showSubmit && (
                    <button
                        onClick={onSubmitInvestmentRequest}
                        className="w-full rounded-lg bg-primary-base hover:bg-primary-hover active:bg-primary-active transition-colors px-4 py-2.5 text-sm font-semibold text-white"
                    >
                        Submit Investment Request
                    </button>
                )}
                <button
                    onClick={onRequestInformation}
                    className="w-full rounded-lg border border-white/20 bg-transparent hover:bg-white/5 transition-colors px-4 py-2.5 text-sm font-semibold text-white"
                >
                    Request Information
                </button>
                {badge.helperBelowActions ? (
                    <p className="text-[11px] text-txt-muted text-center leading-relaxed">
                        {badge.helperText}
                    </p>
                ) : null}


            </div>
            {similarOpportunities.length > 0 && (
                <div className="rounded-2xl border border-border-subtle bg-card p-5 flex flex-col gap-4 lg:flex-1">
                    <h2 className="text-base font-semibold text-white">
                        Similar Opportunities
                    </h2>
                    <div className="flex flex-col gap-6">
                        {similarOpportunities.map((opp) => (
                            <OpportunityCard
                                key={opp.id}
                                {...opp}
                                variant="listing"
                            />
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}
