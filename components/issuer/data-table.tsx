import type { Key, ReactNode } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Eye, ChevronLeft, ChevronRight } from "lucide-react";

export interface Column<T> {
    key: keyof T | string;
    label: string;
    className?: string;
    /** Applied to `<td>` only (not `<th>`). */
    cellClassName?: string;
    width?: string | number; // Added width support
    render?: (value: any, row: T) => ReactNode;
}

interface DataTableProps<T> {
    columns: Column<T>[];
    data: T[];
    className?: string;
    scrollAreaClassName?: string;
    tableClassName?: string;
    /** Extra classes on each body `<td>` (e.g. `max-md:align-top`). */
    tbodyCellClassName?: string;
    /** When false, shows a subtle right-edge fade on small screens (most tables should leave this true — the fade reads as “faded” data). */
    hideMobileScrollHint?: boolean;
    showActions?: boolean;
    actionHref?: (row: T) => string;
    onActionClick?: (row: T) => void;
    isLoading?: boolean;
    rowKey?: (row: T) => Key;
    emptyMessage?: string;

    // Pagination props
    pagination?: {
        currentPage: number;
        totalPages: number;
        totalEntries: number;
        limit: number;
        onPageChange: (page: number) => void;
    };
}

export function DataTable<T>({
    columns,
    data,
    className,
    scrollAreaClassName,
    tableClassName,
    tbodyCellClassName,
    hideMobileScrollHint = true,
    showActions = false,
    actionHref,
    onActionClick,
    isLoading = false,
    rowKey,
    emptyMessage = "No entries found",
    pagination
}: DataTableProps<T>) {
    const showPagination = pagination && pagination.totalEntries > pagination.limit;
    const skeletonRows = Array.from({ length: 5 });

    return (
        <div className={cn("w-full min-w-0 flex flex-col gap-6", className)}>
            <div
                className={cn(
                    "relative w-full overflow-x-auto lg:overflow-visible custom-scrollbar scroll-smooth px-2 md:px-0",
                    scrollAreaClassName,
                )}
            >
                <table
                    className={cn(
                        "w-full min-w-[860px] lg:min-w-full border-separate border-spacing-0 table-auto lg:table-fixed",
                        tableClassName,
                    )}
                >
                    <thead>
                        <tr className="bg-[#4A7FC133] text-white border-b border-white/40 text-xs uppercase tracking-wide">
                            {columns.map((col) => (
                                <th
                                    key={col.label}
                                    style={col.width !== undefined ? { width: col.width } : undefined}
                                    title={col.label}
                                    className={cn(
                                        "min-w-0 px-4 py-3 text-left font-semibold border-b border-white/40 align-bottom",
                                        "whitespace-normal leading-snug",
                                        col.className
                                    )}
                                >
                                    {col.label}
                                </th>
                            ))}
                            {showActions ? (
                                <th className="px-4 py-3 text-right font-semibold whitespace-nowrap border-b border-white/40">Actions</th>
                            ) : null}
                        </tr>
                    </thead>
                    <tbody>
                        {isLoading ? (
                            skeletonRows.map((_, idx) => (
                                <tr key={`skeleton-${idx}`} className="animate-pulse border-b border-white/10">
                                    {columns.map((col, cIdx) => (
                                        <td key={`skeleton-cell-${cIdx}`} className="min-w-0 px-4 py-4 whitespace-nowrap">
                                            <div className="h-4 bg-white/10 rounded w-full min-w-0 max-w-full" />
                                        </td>
                                    ))}
                                    {showActions ? (
                                        <td className="px-4 py-4 text-right">
                                            <div className="h-8 w-8 bg-white/10 rounded ml-auto" />
                                        </td>
                                    ) : null}
                                </tr>
                            ))
                        ) : data.length === 0 ? (
                            <tr>
                                <td colSpan={columns.length + (showActions ? 1 : 0)} className="px-4 py-12 text-center text-white/40 bg-white/[0.01] italic">
                                    {emptyMessage}
                                </td>
                            </tr>
                        ) : (
                            data.map((row, idx) => (
                                <tr key={idx} className="border-b border-white/40 text-sm text-white hover:bg-white/[0.02] transition-colors">
                                    {columns.map((col) => {
                                        const value = (row as any)[col.key];
                                        return (
                                            <td
                                                key={col.label}
                                                style={col.width !== undefined ? { width: col.width, maxWidth: col.width } : undefined}
                                                className={cn(
                                                    "px-4 py-3 font-medium border-b border-white/5",
                                                    tbodyCellClassName,
                                                    col.className,
                                                    col.cellClassName,
                                                )}
                                            >
                                                <div className={cn(
                                                    "min-w-0",
                                                    col.key !== 'actions' && "overflow-hidden text-ellipsis whitespace-nowrap"
                                                )}>
                                                    {col.render ? col.render(value, row) : value}
                                                </div>
                                            </td>
                                        );
                                    })}
                                    {showActions ? (
                                        <td className="min-w-0 px-4 py-3 whitespace-nowrap font-medium text-right border-b border-white/5 align-middle">
                                            {actionHref ? (
                                                <Button asChild variant="primary" size="icon" className="w-8 h-8 rounded-[8px]">
                                                    <Link href={actionHref(row)}>
                                                        <Eye size={16} />
                                                    </Link>
                                                </Button>
                                            ) : (
                                                <Button 
                                                    variant="primary" 
                                                    size="icon" 
                                                    className="w-8 h-8 rounded-[8px]"
                                                    onClick={() => onActionClick?.(row)}
                                                >
                                                    <Eye size={16} />
                                                </Button>
                                            )}
                                        </td>
                                    ) : null}
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>

                {!hideMobileScrollHint ? (
                    <div className="pointer-events-none absolute right-0 top-11 bottom-0 w-6 bg-gradient-to-l from-card/40 to-transparent md:hidden" aria-hidden />
                ) : null}
            </div>

            {showPagination && !isLoading && (
                <div className="flex flex-col sm:flex-row items-center justify-between border-t border-white/10 pt-6 gap-4">
                    <p className="text-sm text-white/50">
                        Showing <span className="text-white">{(pagination.currentPage - 1) * pagination.limit + 1}</span> to <span className="text-white">{Math.min(pagination.currentPage * pagination.limit, pagination.totalEntries)}</span> of <span className="text-white">{pagination.totalEntries}</span> entries
                    </p>
                    <div className="flex items-center gap-2">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => pagination.onPageChange(pagination.currentPage - 1)}
                            disabled={pagination.currentPage === 1}
                            className="rounded-lg h-9 px-3 border-white/10 text-white/70 hover:text-white bg-transparent hover:bg-white/5"
                        >
                            <ChevronLeft size={16} className="mr-1" />
                            Previous
                        </Button>
                        <div className="flex items-center gap-1 mx-2">
                            <span className="text-sm font-medium text-white px-3 py-1.5 bg-primary/20 rounded-lg border border-primary/30">
                                {pagination.currentPage}
                            </span>
                            <span className="text-sm text-white/30 px-2">of</span>
                            <span className="text-sm text-white/50 px-2">{pagination.totalPages}</span>
                        </div>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => pagination.onPageChange(pagination.currentPage + 1)}
                            disabled={pagination.currentPage >= pagination.totalPages}
                            className="rounded-lg h-9 px-3 border-white/10 text-white/70 hover:text-white bg-transparent hover:bg-white/5"
                        >
                            Next
                            <ChevronRight size={16} className="ml-1" />
                        </Button>
                    </div>
                </div>
            )}
        </div>
    );
}
