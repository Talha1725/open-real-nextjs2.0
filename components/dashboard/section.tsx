import React from "react";
import { cn } from "@/lib/utils";
import type { SectionProps } from "@/types/components";

export const Section = ({
    title,
    children,
    action,
    className,
    headerClassName
}: SectionProps) => (
    <div className={cn("bg-card border border-white/10 rounded-2xl p-6 shadow-sm flex flex-col", className)}>
        <div className={cn("flex justify-between items-center mb-6", headerClassName)}>
            <h3 className="text-sm font-bold text-white uppercase tracking-widest">{title}</h3>
            {action}
        </div>
        <div className="flex-1">
            {children}
        </div>
    </div>
);
