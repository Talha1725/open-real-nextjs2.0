"use client";

import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { PaginationProps } from "@/types/components";
import { cn } from "@/lib/utils";
import { useMemo, useRef } from "react";

export function Pagination({
    totalItems,
    itemsPerPage,
    currentPage,
    onPageChange,
    onItemsPerPageChange,
    itemsLabel = "Listings",
    className
}: PaginationProps) {
    const totalPages = Math.ceil(totalItems / itemsPerPage);
    const pageSizeSelectRef = useRef<HTMLSelectElement | null>(null);

    const pageSizeOptions = useMemo(() => [1, 10, 20], []);
    const pageSizeSelectOptions = useMemo(
        () => pageSizeOptions.map((size) => ({ value: String(size), label: String(size) })),
        [pageSizeOptions],
    );

    return (
        <div className={cn("flex flex-col md:flex-row items-center justify-between  gap-6 mt-6 pt-10 border-t border-border-subtle", className)}>
            <div className="flex items-center gap-3 text-sm text-txt-muted px-5">
                <span>Show:</span>
                {/* Desktop/tablet: native select */}
                <div className="relative hidden md:block">
                    <select
                        ref={pageSizeSelectRef}
                        value={itemsPerPage}
                        onChange={(e) => onItemsPerPageChange(Number(e.target.value))}
                        className="bg-card/40 border border-border-subtle rounded-md px-3 py-1 text-white text-xs appearance-none pr-8 focus:outline-none cursor-pointer"
                    >
                        {pageSizeOptions.map((size) => (
                            <option key={size} value={size}>{size}</option>
                        ))}
                    </select>
                    <div className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none border-l border-t border-white/40 w-1.5 h-1.5 rotate-[225deg] mb-0.5"></div>
                </div>
                {/* Mobile: custom dropdown (no native popup overlap) */}
                <div className="md:hidden w-[64px]">
                    <Select
                        options={pageSizeSelectOptions}
                        value={String(itemsPerPage)}
                        onChange={(value) => onItemsPerPageChange(Number(value))}
                        className="h-7 rounded-md border-border-subtle bg-card/40 text-xs px-2"
                    />
                </div>
                <span>of {totalItems} {itemsLabel}</span>
            </div>

            <div className="flex items-center gap-2">
                <Button
                    variant="ghost"
                    size="sm"
                    className="text-txt-muted"
                    disabled={currentPage === 1}
                    onClick={() => onPageChange(currentPage - 1)}
                >
                    Prev
                </Button>

                <Button
                    size="sm"
                    variant={currentPage === 1 ? "primary" : "ghost"}
                    className={cn("w-8 h-8 p-0 rounded-md", currentPage !== 1 && "text-txt-muted")}
                    onClick={() => onPageChange(1)}
                >
                    1
                </Button>

                {totalPages > 1 && (
                    <Button
                        size="sm"
                        variant={currentPage === 2 ? "primary" : "ghost"}
                        className={cn("w-8 h-8 p-0 rounded-md", currentPage !== 2 && "text-txt-muted")}
                        onClick={() => onPageChange(2)}
                    >
                        2
                    </Button>
                )}

                {totalPages > 2 && (
                    <Button
                        size="sm"
                        variant={currentPage === 3 ? "primary" : "ghost"}
                        className={cn("w-8 h-8 p-0 rounded-md", currentPage !== 3 && "text-txt-muted")}
                        onClick={() => onPageChange(3)}
                    >
                        3
                    </Button>
                )}

                {totalPages > 4 && <span className="text-txt-muted px-1 text-sm">..</span>}

                {totalPages > 3 && (
                    <Button
                        size="sm"
                        variant={currentPage === totalPages ? "primary" : "ghost"}
                        className={cn("w-8 h-8 p-0 rounded-md", currentPage !== totalPages && "text-txt-muted")}
                        onClick={() => onPageChange(totalPages)}
                    >
                        {totalPages}
                    </Button>
                )}

                <Button
                    variant="ghost"
                    size="sm"
                    className="text-txt-muted"
                    disabled={currentPage === totalPages}
                    onClick={() => onPageChange(currentPage + 1)}
                >
                    Next
                </Button>
            </div>

        </div>
    );
}
