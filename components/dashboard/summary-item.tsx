import React from "react";
import { cn } from "@/lib/utils";
import type { SummaryItemProps } from "@/types/components";

export const SummaryItem = ({ label, value, className }: SummaryItemProps) => (
    <div className={cn("bg-white/5 border border-white/5 rounded-xl p-4 flex flex-col gap-1 transition-colors hover:bg-white/[0.08]", className)}>
        <span className="text-[10px] text-white/40 uppercase tracking-widest font-bold">
            {label}
        </span>
        <span className="text-white font-semibold truncate text-sm" title={String(value)}>
            {value || "—"}
        </span>
    </div>
);
