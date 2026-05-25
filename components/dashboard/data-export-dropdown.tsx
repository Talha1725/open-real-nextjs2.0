"use client";

import React, { useEffect, useRef, useState } from "react";
import { ChevronDown, Download, FileImage, FileSpreadsheet, FileText, FileType } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ExportFormat } from "@/lib/utils/export";
import { DataExportDropdownProps } from "@/types/components";


export function DataExportDropdown({
    onExport,
    loading = false,
    className,
    buttonClassName,
    align = "right",
}: DataExportDropdownProps) {
    const [isOpen, setIsOpen] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!isOpen) return;

        const handleClickOutside = (event: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };

        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, [isOpen]);

    const handleFormatClick = (format: ExportFormat) => {
        setIsOpen(false);
        void onExport(format);
    };

    return (
        <div ref={containerRef} className={cn("relative", className)}>
            <Button
                type="button"
                size="sm"
                className={cn("h-[34px] gap-2 rounded-lg px-4 text-[12px]", buttonClassName)}
                onClick={() => setIsOpen((prev) => !prev)}
                loading={loading}
                aria-haspopup="menu"
                aria-expanded={isOpen}
            >
                <Download className="h-3.5 w-3.5" />
                Download
                <ChevronDown className={cn("h-3.5 w-3.5 opacity-50 transition-transform", isOpen && "rotate-180")} />
            </Button>

            {isOpen && (
                <div
                    className={cn(
                        "absolute top-full z-20 mt-2 min-w-[180px] rounded-xl border border-white/10 bg-[#17181c] p-1 shadow-xl",
                        align === "right" ? "right-0" : "left-0"
                    )}
                >
                    {[
                        { key: "png" as const, label: "PNG image", icon: FileImage },
                        { key: "csv" as const, label: "CSV spreadsheet", icon: FileText },
                        { key: "excel" as const, label: "Excel file", icon: FileSpreadsheet },
                        { key: "svg" as const, label: "SVG image", icon: FileType },
                    ].map((option) => {
                        const Icon = option.icon;
                        return (
                            <button
                                key={option.key}
                                type="button"
                                className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-white/85 transition hover:bg-white/5"
                                onClick={() => handleFormatClick(option.key)}
                            >
                                <Icon className="h-4 w-4 text-white/65" />
                                {option.label}
                            </button>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
