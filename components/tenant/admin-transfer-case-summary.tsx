import React from "react";
import { cn } from "@/lib/utils";
import { type AdminTransferCaseSummaryProps } from "@/types/admin-transfer";
import { SummaryItem } from "@/components/dashboard/summary-item";



export function AdminTransferCaseSummary({
    caseId,
    spv,
    asset,
    seller,
    quantity,
    price,
    totalAmount,
    submitted,
    dueDate,
    nextAction,
    className,
}: AdminTransferCaseSummaryProps) {
    return (
        <div className={cn("rounded-2xl border border-white/10 bg-card p-5 md:p-6", className)}>
            <div className="flex justify-between items-center mb-6">
                <h2 className="text-white font-semibold tracking-wider text-xs uppercase opacity-70">
                    Case Summary
                </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 gap-3">
                {[
                    { label: "Case ID", value: caseId },
                    { label: "SPV", value: spv },
                    { label: "Asset", value: asset, className: "sm:col-span-2" },
                    { label: "Seller", value: seller },
                    { label: "Quantity", value: quantity },
                    { label: "Price", value: price },
                    { label: "Total Amount", value: totalAmount },
                    { label: "Submitted", value: submitted },
                    { label: "Due Date", value: dueDate },
                    { label: "Next Action", value: nextAction, className: "sm:col-span-2" },
                ].map((item, idx) => (
                    <SummaryItem key={idx} label={item.label} value={item.value} className={item.className} />
                ))}
            </div>

        </div>
    );
}
