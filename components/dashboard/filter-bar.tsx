"use client";

import { SearchInput } from "./search-input";
import { Select } from "@/components/ui/select";
import type { FilterBarProps } from "@/types/components";

const CLASS_OPTIONS = [
    { label: "All Classes", value: "" },
    { label: "Real Estate", value: "REAL_ESTATE" },
    { label: "Infrastructure", value: "INFRASTRUCTURE" },
    { label: "Private Equity", value: "PRIVATE_EQUITY" },
    { label: "Private Credit", value: "PRIVATE_CREDIT" },
    { label: "Commodities", value: "COMMODITIES" },
    { label: "Art & Collectibles", value: "ART_AND_COLLECTIBLES" },
    { label: "Other", value: "OTHER" },
];

const REGION_OPTIONS = [
    { label: "All Regions", value: "" },
    { label: "North America", value: "NORTH_AMERICA" },
    { label: "Europe", value: "EUROPE" },
    { label: "Asia Pacific", value: "ASIA_PACIFIC" },
    { label: "Middle East", value: "MIDDLE_EAST" },
    { label: "Africa", value: "AFRICA" },
    { label: "Latin America", value: "LATIN_AMERICA" },
    { label: "Global", value: "GLOBAL" },
];

export function FilterBar({
    search,
    assetClass,
    region,
    onSearchChange,
    onAssetClassChange,
    onRegionChange,
}: FilterBarProps = {}) {
    return (
        <div className="flex flex-col md:flex-row gap-4 items-center w-full">
            <div className="flex-1 w-full">
                <SearchInput
                    placeholder="Search"
                    className="bg-card/40"
                    value={search}
                    onChange={onSearchChange}
                />
            </div>
            <div className="flex gap-4 w-full md:w-auto">
                <Select
                    options={CLASS_OPTIONS}
                    containerClassName="md:w-[200px]"
                    value={assetClass ?? ""}
                    onChange={onAssetClassChange}
                />
                <Select
                    options={REGION_OPTIONS}
                    containerClassName="md:w-[200px]"
                    value={region ?? ""}
                    onChange={onRegionChange}
                />
            </div>
        </div>
    );
}
