"use client";

import { ArrowUpDown } from "lucide-react";
import { cn } from "@/lib/utils";

export type SortDir = "asc" | "desc";

export function SortTableHeader({
    label,
    active,
    dir,
    onClick,
    className,
}: {
    label: string;
    active: boolean;
    dir: SortDir;
    onClick: () => void;
    className?: string;
}) {
    return (
        <button
            type="button"
            onClick={onClick}
            className={cn(
                "inline-flex items-center gap-1 text-left text-[13px] font-normal text-white/50 transition-colors hover:text-white/70",
                active && "text-white/80",
                className,
            )}
        >
            {label}
            <ArrowUpDown
                className={cn("h-3.5 w-3.5 shrink-0 opacity-50", active && "opacity-100")}
                aria-hidden
            />
            <span className="sr-only">{active ? `sorted ${dir}` : "sort"}</span>
        </button>
    );
}
