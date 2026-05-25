"use client";

import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { PageHeader } from "@/components/dashboard/page-header";
import { OpportunityCard } from "@/components/dashboard/opportunity-card";
import { FilterBar } from "@/components/dashboard/filter-bar";
import { Pagination } from "@/components/dashboard/pagination";
import { AccessDeniedState } from "@/components/dashboard/access-denied-state";
import { useEffect, useMemo, useState } from "react";
import { fetchInvestorListings } from "@/lib/api/listings";
import { fetchMyVerification } from "@/lib/api/account";
import { ApiRequestError } from "@/lib/api/auth-get";
import type { ListingItem } from "@/types/listings";
import { formatEnumLabel } from "@/lib/utils/format";

export default function ListingsPage() {
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState(10);
    const [search, setSearch] = useState("");
    const [debouncedSearch, setDebouncedSearch] = useState("");
    const [assetClass, setAssetClass] = useState("");
    const [region, setRegion] = useState("");
    const [items, setItems] = useState<ListingItem[]>([]);
    const [totalItems, setTotalItems] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [permissionDenied, setPermissionDenied] = useState(false);
    const [sessionOutdated, setSessionOutdated] = useState(false);

    useEffect(() => {
        const timeout = setTimeout(() => {
            setDebouncedSearch(search.trim());
        }, 300);
        return () => clearTimeout(timeout);
    }, [search]);

    useEffect(() => {
        let isMounted = true;

        const loadListings = async () => {
            setLoading(true);
            setError(null);
            setPermissionDenied(false);
            setSessionOutdated(false);
            try {
                const response = await fetchInvestorListings({
                    search: debouncedSearch || undefined,
                    assetClass: assetClass || undefined,
                    region: region || undefined,
                    page: currentPage,
                    limit: itemsPerPage,
                });
                if (!isMounted) return;
                setItems(response.data);
                setTotalItems(response.meta.total);
            } catch (err) {
                if (!isMounted) return;
                console.error("Failed to load listings:", err);
                if (err instanceof ApiRequestError && err.status === 403) {
                    try {
                        const verification = await fetchMyVerification();
                        const isEligible =
                            verification.status?.toUpperCase() === "APPROVED" &&
                            verification.eligibilityStatus?.toUpperCase() === "ELIGIBLE";
                        if (isEligible) {
                            setSessionOutdated(true);
                        }
                    } catch {
                        // Ignore verification check failures and keep default access denied state.
                    }
                    setPermissionDenied(true);
                } else {
                    setError("Failed to load listings. Please try again.");
                }
                setItems([]);
                setTotalItems(0);
            } finally {
                if (isMounted) setLoading(false);
            }
        };

        loadListings();
        return () => {
            isMounted = false;
        };
    }, [assetClass, currentPage, debouncedSearch, itemsPerPage, region]);

    const mappedCards = useMemo(
        () =>
            items.map((item) => ({
                id: item.id,
                title: item.title,
                category: formatEnumLabel(item.assetClass),
                region: formatEnumLabel(item.region),
                image: item.heroImageUrl || "/logo.svg",
                isLocked: false,
                price:
                    item.minimumAmount !== null
                        ? new Intl.NumberFormat("en-US", {
                            style: "currency",
                            currency: item.currency || "USD",
                            maximumFractionDigits: 0,
                        }).format(Number(item.minimumAmount))
                        : undefined,
                description: item.summary,
            })),
        [items],
    );

    return (
        <DashboardLayout>
            <div className="px-4 md:px-8 pt-4 md:pt-12 w-full flex flex-col min-h-[calc(100vh-64px)]">
                <div className="flex-1 flex flex-col gap-6 md:gap-10 pb-8 md:pb-20 w-full">
                    <PageHeader
                        title="Listings"
                        description="Browse verified investment opportunities across asset classes and regions."
                    />
                    <div className="bg-card p-4 md:p-6 rounded-2xl border border-border-subtle shadow-lg">

                        <div className="mb-6">
                            <FilterBar
                                search={search}
                                assetClass={assetClass}
                                region={region}
                                onSearchChange={(v) => { setSearch(v); setCurrentPage(1); }}
                                onAssetClassChange={(v) => { setAssetClass(v); setCurrentPage(1); }}
                                onRegionChange={(v) => { setRegion(v); setCurrentPage(1); }}
                            />
                        </div>

                        {permissionDenied ? (
                            <AccessDeniedState
                                title={sessionOutdated ? "Session Outdated" : "Access Restricted"}
                                message={
                                    sessionOutdated
                                        ? "Your verification is approved, but your current session is outdated. Please sign in again to refresh access."
                                        : "You do not have permission to view listings."
                                }
                                ctaLabel={sessionOutdated ? "Sign In Again" : "Go to Home"}
                                ctaHref={sessionOutdated ? "/auth/login" : "/home"}
                            />
                        ) : loading ? (
                            <p className="text-sm text-txt-muted text-center">Loading listings...</p>
                        ) : error ? (
                            <p className="text-sm text-error-base text-center">{error}</p>
                        ) : mappedCards.length === 0 ? (
                            <p className="text-sm text-txt-muted">No listings found for current filters.</p>
                        ) : (
                            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
                                {mappedCards.map((item) => (
                                    <OpportunityCard
                                        key={item.id}
                                        {...item}
                                        variant="listing"
                                    />
                                ))}
                            </div>
                        )}

                        <Pagination
                            totalItems={totalItems}
                            itemsPerPage={itemsPerPage}
                            currentPage={currentPage}
                            onPageChange={setCurrentPage}
                            onItemsPerPageChange={setItemsPerPage}
                        />
                    </div>
                </div>

                {/* <Footer /> */}
            </div>
        </DashboardLayout>
    );
}
