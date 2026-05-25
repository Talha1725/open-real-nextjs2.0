"use client";

import { useMemo, useState } from "react";
import { Modal, ModalBody, ModalContent, ModalFooter, ModalHeader } from "@heroui/react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export type AssetFilterState = {
    assetClasses: string[];
    statuses: string[];
    yieldMin: string;
    yieldMax: string;
    marketMin: string;
    marketMax: string;
};

type AssetFiltersModalProps = {
    isOpen: boolean;
    onOpenChange: (open: boolean) => void;
    onApply?: (filters: AssetFilterState) => void;
    assetClassOptions?: Array<{ key: string; label: string }>;
};

const STATUS_OPTIONS: Array<{ key: string; label: string }> = [
    { key: "LIVE", label: "Active" },
    { key: "CLOSED", label: "Inactive" },
];

const FALLBACK_ASSET_CLASS_OPTIONS: Array<{ key: string; label: string }> = [
    { key: "PRIVATE_EQUITY", label: "Inst. Funds" },
    { key: "REAL_ESTATE", label: "Real Estate" },
    { key: "PRIVATE_CREDIT", label: "Credit" },
    { key: "COMMODITIES", label: "Commodities" },
    { key: "ART_AND_COLLECTIBLES", label: "Stocks" },
    { key: "INFRASTRUCTURE", label: "Non-U.S Govt Debt" },
];

export const DEFAULT_ASSET_TABLE_FILTERS: AssetFilterState = {
    assetClasses: [],
    statuses: [],
    yieldMin: "0",
    yieldMax: "100",
    marketMin: "0",
    marketMax: "",
};

export function isDefaultAssetTableFilters(filters: AssetFilterState): boolean {
    return (
        filters.assetClasses.length === 0 &&
        filters.statuses.length === 0 &&
        filters.yieldMin === DEFAULT_ASSET_TABLE_FILTERS.yieldMin &&
        filters.yieldMax === DEFAULT_ASSET_TABLE_FILTERS.yieldMax &&
        filters.marketMin === DEFAULT_ASSET_TABLE_FILTERS.marketMin &&
        filters.marketMax === DEFAULT_ASSET_TABLE_FILTERS.marketMax
    );
}

function toggleValue(values: string[], value: string): string[] {
    return values.includes(value) ? values.filter((item) => item !== value) : [...values, value];
}

export function AssetFiltersModal({ isOpen, onOpenChange, onApply, assetClassOptions }: AssetFiltersModalProps) {
    const [filters, setFilters] = useState<AssetFilterState>(DEFAULT_ASSET_TABLE_FILTERS);

    const classOptions = assetClassOptions?.length ? assetClassOptions : FALLBACK_ASSET_CLASS_OPTIONS;

    const isDirty = useMemo(() => {
        return JSON.stringify(filters) !== JSON.stringify(DEFAULT_ASSET_TABLE_FILTERS);
    }, [filters]);

    const handleReset = () => setFilters(DEFAULT_ASSET_TABLE_FILTERS);

    return (
        <Modal
            isOpen={isOpen}
            onOpenChange={onOpenChange}
            backdrop="blur"
            hideCloseButton={false}
            scrollBehavior="inside"
            classNames={{
                base: "mx-3 my-8 max-w-[620px]",
                backdrop: "bg-black/45",
                closeButton: "right-4 top-4 text-white/55 hover:text-white hover:bg-white/5 cursor-pointer",
            }}
        >
            <ModalContent className="overflow-hidden rounded-2xl border border-white/10 bg-card shadow-[0_0_0_1px_rgba(255,255,255,0.04),0_24px_60px_rgba(0,0,0,0.6)]">
                {(onClose) => (
                    <>
                        <ModalHeader className="border-b border-white/10 px-5 py-4 text-[20px] font-semibold text-white">
                            Filter Assets
                        </ModalHeader>
                        <ModalBody className="space-y-5 px-5 py-5  max-h-[calc(100vh-200px)] overflow-y-auto">
                            <section className="space-y-3">
                                <p className="text-[12px] font-medium text-white/85">Asset Class</p>
                                <div className="grid gap-2 sm:grid-cols-2">
                                    {classOptions.map((option) => (
                                        <div
                                            key={option.key}
                                            className={cn(
                                                "flex min-h-10 text-white items-center rounded-lg border px-3 transition-colors",
                                                filters.assetClasses.includes(option.key)
                                                    ? "border-white/25 bg-card"
                                                    : "border-white/10 bg-white/[0.02] hover:border-white/20",
                                            )}
                                        >
                                            <Checkbox
                                                label={option.label}
                                                checked={filters.assetClasses.includes(option.key)}
                                                onChange={() =>
                                                    setFilters((current) => ({
                                                        ...current,
                                                        assetClasses: toggleValue(current.assetClasses, option.key),
                                                    }))
                                                }
                                                className="text-white"
                                                checkboxColor="#ffffff20"
                                                tickColor="#ffffff"
                                            />
                                        </div>
                                    ))}
                                </div>
                            </section>

                            <section className="space-y-3">
                                <p className="text-[12px] font-medium text-white/85">Status</p>
                                <div className="flex flex-wrap gap-2">
                                    {STATUS_OPTIONS.map((option) => (
                                        <div
                                            key={option.key}
                                            className={cn(
                                                "flex min-h-10 text-white items-center rounded-lg border px-3 transition-colors",
                                                filters.statuses.includes(option.key)
                                                    ? "border-white/25 bg-card"
                                                    : "border-white/10 bg-white/[0.02] hover:border-white/20",
                                            )}
                                        >
                                            <Checkbox
                                                label={option.label}
                                                checked={filters.statuses.includes(option.key)}
                                                onChange={() =>
                                                    setFilters((current) => ({
                                                        ...current,
                                                        statuses: toggleValue(current.statuses, option.key),
                                                    }))
                                                }
                                                checkboxColor="#ffffff20"
                                                tickColor="#ffffff"
                                                className="text-white"
                                            />
                                        </div>
                                    ))}
                                </div>
                            </section>

                            <section className="space-y-2">
                                <p className="text-[12px] font-medium text-white/85">Yield / APY Range (%)</p>
                                <div className="grid gap-2 md:grid-cols-2">
                                    <div>
                                        <label className="text-[12px] font-medium text-white/85 mb-1">Minimum</label>
                                        <Input
                                            value={filters.yieldMin}
                                            onChange={(event) => setFilters((current) => ({ ...current, yieldMin: event.target.value }))}
                                            placeholder="0.00"
                                            inputMode="decimal"
                                            className="h-10 rounded-lg border-white/10 bg-white/3 text-[13px]"
                                        />
                                    </div>

                                    <div>
                                        <label className="text-[12px] font-medium text-white/85 mb-1">Maximum</label>
                                        <Input
                                            value={filters.yieldMax}
                                            onChange={(event) => setFilters((current) => ({ ...current, yieldMax: event.target.value }))}
                                            placeholder="100.00"
                                            inputMode="decimal"
                                            className="h-10 rounded-lg border-white/10 bg-white/3 text-[13px]"
                                        />
                                    </div>
                                </div>
                            </section>

                            <section className="space-y-2">
                                <p className="text-[12px] font-medium text-white/85">Market Value Range (Million $)</p>
                                <p className="text-[11px] text-white/45">Leave maximum empty for no upper cap.</p>
                                <div className="grid gap-2 sm:grid-cols-2">
                                    <div>
                                        <label className="text-[12px] font-medium text-white/85 mb-1">Minimum</label>
                                        <Input
                                            value={filters.marketMin}
                                            onChange={(event) => setFilters((current) => ({ ...current, marketMin: event.target.value }))}
                                            placeholder="0"
                                            inputMode="numeric"
                                            className="h-10 rounded-lg border-white/10 bg-white/3 text-[13px]"
                                        />
                                    </div>

                                    <div>
                                        <label className="text-[12px] font-medium text-white/85 mb-1">Maximum</label>
                                        <Input
                                            value={filters.marketMax}
                                            onChange={(event) => setFilters((current) => ({ ...current, marketMax: event.target.value }))}
                                            placeholder="No limit"
                                            inputMode="numeric"
                                            className="h-10 rounded-lg border-white/10 bg-white/3 text-[13px]"
                                        />
                                    </div>
                                </div>
                            </section>
                        </ModalBody>
                        <ModalFooter className="flex items-center justify-between border-t border-white/10 px-5 py-4">
                            <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="text-[12px] text-white/60 hover:text-white"
                                onClick={handleReset}
                                disabled={!isDirty}
                            >
                                Reset all
                            </Button>
                            <div className="flex items-center gap-2">
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    className="text-[12px] text-white/70 hover:text-white"
                                    onClick={onClose}
                                >
                                    Cancel
                                </Button>
                                <Button
                                    type="button"
                                    size="sm"
                                    className="h-9 rounded-lg px-4 text-[12px]"
                                    onClick={() => {
                                        onApply?.(filters);
                                        onClose();
                                    }}
                                >
                                    Apply Filters
                                </Button>
                            </div>
                        </ModalFooter>
                    </>
                )}
            </ModalContent>
        </Modal>
    );
}
