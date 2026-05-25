import React from "react";
import { cn } from "@/lib/utils";
import { ModalSectionProps } from "@/types/components";

export function ModalSection({ title, children, className }: ModalSectionProps) {
    return (
        <div className={cn("p-5 md:p-6 rounded-[14px] border border-white/10 bg-transparent flex flex-col gap-4 text-white", className)}>
            <h3 className="text-[15px] font-bold tracking-wide">{title}</h3>
            <div className="text-[13.5px] text-white/80 leading-relaxed font-normal">
                {children}
            </div>
        </div>
    );
}
