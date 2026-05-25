import React from "react";
import { cn } from "@/lib/utils";
import { type AdminTransferPriorityNoticeItem, type AdminTransferPriorityNoticesProps } from "@/types/admin-transfer";
import { SummaryItem } from "@/components/dashboard/summary-item";


export function AdminTransferPriorityNotices({
    notices,
    className,
}: AdminTransferPriorityNoticesProps) {
    return (
        <div className={cn("rounded-2xl border border-white/10 bg-card p-5 md:p-6", className)}>

            <h2 className="text-white font-semibold mb-6 tracking-wider text-xs uppercase opacity-70">
                Priority Notices
            </h2>
            {notices.length === 0 ? (
                <p className="text-sm text-white/40 italic">No priority notices on this case.</p>
            ) : (
                <div className="space-y-4">
                    {notices.map((notice) => (
                        <div key={notice.id} className="grid grid-cols-2 md:grid-cols-4 gap-3">
                            {[
                                { label: "Status", value: notice.status },
                                { label: "Response Deadline", value: notice.deadline },
                                { label: "Party", value: notice.party },
                                { label: "Units Requested", value: notice.units },
                            ].map((field, fIdx) => (
                                <SummaryItem key={fIdx} label={field.label} value={field.value} />

                            ))}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
