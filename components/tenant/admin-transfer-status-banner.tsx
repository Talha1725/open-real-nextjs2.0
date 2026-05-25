import React from "react";
import { cn } from "@/lib/utils";
import { type AdminTransferStatusBannerProps } from "@/types/admin-transfer";


export function AdminTransferStatusBanner({
    title,
    statusLabel,
    isCompleted,
    className,
    actions,
}: AdminTransferStatusBannerProps) {
    return (
        <div
            className={cn(
                "rounded-2xl border border-white/10 bg-card p-5 md:p-6 flex flex-col gap-4",
                className,
            )}
        >
            <div className="flex items-center justify-between gap-3">
                <h2 className="text-white/70 font-semibold tracking-wider text-xs uppercase pl-2">
                    {title}
                </h2>
                <div
                    className={cn(
                        "shrink-0 px-4 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-widest border",
                        isCompleted
                            ? "bg-transparent text-success-base border-success-base"
                            : "bg-white/5 text-white/40 border-white/10",
                    )}
                >
                    {statusLabel}
                </div>
            </div>
            {actions ? <div className="flex flex-wrap items-center justify-end gap-2">{actions}</div> : null}
        </div>
    );
}
