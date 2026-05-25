"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowRight, Search } from "lucide-react";
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { PageHeader } from "@/components/dashboard/page-header";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/components/auth/auth-provider";
import { sanitizeSearchQuery, searchFrontendContent, searchListingContent, type SearchResult } from "@/lib/frontend-search";

export default function SearchPage() {
    const searchParams = useSearchParams();
    const { user } = useAuth();
    const [listingSearchState, setListingSearchState] = useState<{
        query: string;
        results: SearchResult[];
    }>({ query: "", results: [] });

    const query = sanitizeSearchQuery(searchParams.get("q") ?? "");
    const staticResults = useMemo(() => searchFrontendContent(query, user?.role), [query, user?.role]);
    const listingResults = useMemo(
        () => (listingSearchState.query === query ? listingSearchState.results : []),
        [listingSearchState, query],
    );
    const isLoadingListings = Boolean(query) && listingSearchState.query !== query;
    const results = useMemo(
        () =>
            [...staticResults, ...listingResults].filter(
                (result, index, array) => array.findIndex((item) => item.href === result.href) === index,
            ),
        [listingResults, staticResults],
    );

    const homeHref = useMemo(() => {
        switch (user?.role) {
            case "ISSUER":
                return "/issuer/dashboard";
            case "ADMIN":
                return "/admin";
            case "SUPER_ADMIN":
                return "/super-admin";
            case "REGISTERED":
            case "VERIFIED":
                return "/home";
            default:
                return "/overview";
        }
    }, [user?.role]);

    useEffect(() => {
        let isMounted = true;

        if (!query) {
            return () => {
                isMounted = false;
            };
        }

        searchListingContent(query, user?.role)
            .then((data) => {
                if (isMounted) {
                    setListingSearchState({ query, results: data });
                }
            })
            .catch(() => {
                if (isMounted) {
                    setListingSearchState({ query, results: [] });
                }
            });

        return () => {
            isMounted = false;
        };
    }, [query, user?.role]);

    return (
        <DashboardLayout>
            <div className="px-4 md:px-8 pt-8 md:pt-12 w-full flex flex-col min-h-[calc(100vh-64px)]">
                <div className="flex-1 flex flex-col gap-6 md:gap-8 pb-12 md:pb-20">
                    <PageHeader
                        title="Search"
                        description={
                            query
                                ? `Showing ${results.length} result${results.length === 1 ? "" : "s"} for “${query}”.`
                                : "Enter a keyword in the header search bar to find pages, tools, and listings."
                        }
                    />

                    {!query ? (
                        <div className="rounded-3xl border border-border-subtle bg-card/70 p-8 md:p-10 text-center">
                            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-base/10 text-primary-base">
                                <Search size={24} />
                            </div>
                            <h2 className="text-xl font-semibold text-white">Start a search</h2>
                            <p className="mt-2 text-sm text-txt-muted">
                                Use the header search to look for navigation items, investor listings, and role-specific dashboard pages.
                            </p>
                        </div>
                    ) : results.length === 0 ? (
                        <div className="rounded-3xl border border-border-subtle bg-card/70 p-8 md:p-10 text-center">
                            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-white/5 text-txt-muted">
                                <Search size={24} />
                            </div>
                            <h2 className="text-xl font-semibold text-white">No results found</h2>
                            <p className="mt-2 text-sm text-txt-muted">
                                Try a broader term such as &ldquo;listings&rdquo;, &ldquo;verification&rdquo;, &ldquo;support&rdquo;, or &ldquo;dashboard&rdquo;.
                            </p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                            {results.map((result) => (
                                <Link
                                    key={result.id}
                                    href={result.href}
                                    className="group rounded-3xl border border-border-subtle bg-card/70 p-5 md:p-6 transition-all hover:border-primary-base/40 hover:bg-card"
                                >
                                    <div className="flex items-start justify-between gap-4">
                                        <div className="min-w-0">
                                            <div className="mb-3 inline-flex rounded-full border border-primary-base/20 bg-primary-base/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-primary-base">
                                                {result.category}
                                            </div>
                                            <h2 className="text-lg font-semibold text-white">{result.title}</h2>
                                            <p className="mt-2 text-sm leading-6 text-txt-muted">
                                                {result.description}
                                            </p>
                                            <p className="mt-4 text-xs uppercase tracking-[0.18em] text-white/45">
                                                {result.href}
                                            </p>
                                        </div>
                                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border-subtle bg-white/5 text-txt-muted transition-all group-hover:border-primary-base/30 group-hover:text-white">
                                            <ArrowRight size={18} />
                                        </div>
                                    </div>
                                </Link>
                            ))}
                        </div>
                    )}

                    {query ? (
                        <div className="flex justify-start">
                            <Button asChild variant="outline">
                                <Link href={homeHref}>Back to primary dashboard</Link>
                            </Button>
                        </div>
                    ) : null}
                </div>
            </div>
        </DashboardLayout>
    );
}
