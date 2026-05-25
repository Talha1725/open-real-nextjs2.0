import { useMemo } from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

interface TablePaginationProps {
    currentPage: number;
    totalPages: number;
    totalItems: number;
    startItem?: number;
    endItem?: number;
    onPageChange: (page: number) => void;
    itemName?: string;
    className?: string;
}

/** At most two adjacent page buttons that slide with the current page (same pattern as Market Overview, with correct active state). */
function getVisiblePageNumbers(currentPage: number, totalPages: number): number[] {
    if (totalPages <= 0) return [];
    if (totalPages === 1) return [1];
    if (currentPage <= 1) return [1, 2];
    if (currentPage >= totalPages) return [totalPages - 1, totalPages];
    return [currentPage - 1, currentPage];
}

export function TablePagination({
    currentPage,
    totalPages,
    totalItems,
    startItem = 1,
    endItem = 5,
    onPageChange,
    itemName = "assets",
    className,
}: TablePaginationProps) {
    const visiblePages = useMemo(
        () => getVisiblePageNumbers(currentPage, totalPages),
        [currentPage, totalPages],
    );

    return (
        <div
            className={cn(
                "flex flex-col items-center justify-between gap-4 border-t border-border-subtle px-4 pt-4 md:flex-row md:gap-0",
                className,
            )}
        >
            <div className="text-sm text-txt-muted">
                {totalItems === 0
                    ? `Showing 0 ${itemName}`
                    : `Showing ${startItem}-${endItem} of ${totalItems} ${itemName}`}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2">
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-9 rounded-lg border border-white/8 bg-white/3 px-3 text-[12px] font-normal text-white/70 hover:bg-white/6 hover:text-white"
                    disabled={currentPage <= 1 || totalPages <= 1}
                    onClick={() => onPageChange(currentPage - 1)}
                >
                    Previous
                </Button>

                {visiblePages.map((pageNum) => (
                    <Button
                        key={pageNum}
                        type="button"
                        size="sm"
                        variant="ghost"
                        className={cn(
                            "h-9 min-w-9 rounded-lg border p-0 text-[12px]",
                            pageNum === currentPage
                                ? "border-white/15 bg-white/10 font-medium text-white"
                                : "border-transparent text-txt-muted hover:bg-white/5 hover:text-white",
                        )}
                        onClick={() => onPageChange(pageNum)}
                    >
                        {pageNum}
                    </Button>
                ))}

                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-9 rounded-lg border border-white/8 bg-white/3 px-3 text-[12px] font-normal text-white/70 hover:bg-white/6 hover:text-white"
                    disabled={currentPage >= totalPages || totalPages <= 1}
                    onClick={() => onPageChange(currentPage + 1)}
                >
                    Next
                </Button>
            </div>
        </div>
    );
}
