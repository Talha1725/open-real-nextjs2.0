"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { PageHeader } from "@/components/dashboard/page-header";
import { OpportunityCard } from "@/components/dashboard/opportunity-card";
import { SectionCard } from "@/components/dashboard/section-card";
import { DataTable, type Column } from "@/components/issuer/data-table";
import { StatusPill } from "@/components/common/status-pill";
import { useAuth } from "@/components/auth/auth-provider";
import { ApiRequestError } from "@/lib/api/auth-get";
import {
    fetchInvestorHome,
    fetchInvestorPortfolio,
    fetchInvestorRequests,
} from "@/lib/api/investor-home";
import { supportQuickActions } from "@/lib/constants/support";
import { formatCurrency, formatDate, formatEnumLabel } from "@/lib/utils/format";
import { isRemoteImageSrc, resolveOpportunityImageSrc } from "@/lib/utils/media";
import type {
    HoldingRow,
    InvestorHomePendingRequest,
    InvestorHomeResponse,
    InvestorPortfolioResponse,
} from "@/types/investor-home";
import { highway } from "@/public/assets/opportunities";

const VERIFIED_ROLES = ["VERIFIED"];

const holdingColumns: Column<HoldingRow>[] = [
    {
        key: "asset",
        label: "Asset Name",
        className: "text-white text-xs font-semibold",
        render: (value, row) => (
            <Link href={`/portfolio/${row.id}`} className="hover:underline hover:text-white/80 transition-colors">
                {String(value)}
            </Link>
        ),
    },
    { key: "assetClass", label: "Asset Class", className: "text-txt-secondary text-xs" },
    { key: "region", label: "Region", className: "text-txt-secondary text-xs" },
    { key: "invested", label: "Amount Invested", className: "text-white text-xs font-semibold" },
    { key: "asOf", label: "As Of", className: "text-txt-secondary text-xs" },
    {
        key: "status",
        label: "Status",
        render: (value) => (
            <StatusPill
                label={String(value)}
                tone={String(value).toUpperCase() === "ACTIVE" ? "success" : "info"}
            />
        ),
    },
];

export default function VerifiedHomePage() {
    const router = useRouter();
    const { user } = useAuth();
    const [homeData, setHomeData] = useState<InvestorHomeResponse | null>(null);
    const [portfolioData, setPortfolioData] = useState<InvestorPortfolioResponse | null>(null);
    const [requestsData, setRequestsData] = useState<InvestorHomePendingRequest[]>([]);
    const firstName = user?.fullName?.split(" ")[0] || "Guest";
    const currentUserRole = homeData?.userStatus?.role ?? "";
    const currentKycStatus = homeData?.userStatus?.kycStatus?.status?.toUpperCase();
    const currentEligibilityStatus = homeData?.userStatus?.kycStatus?.eligibilityStatus?.toUpperCase();

    const pendingRequests =
        homeData?.pendingRequests?.length ? homeData.pendingRequests : requestsData;
    const isKycEligible =
        currentKycStatus === "APPROVED" && currentEligibilityStatus === "ELIGIBLE";
    const hasKnownUnverifiedRole =
        currentUserRole !== "" && !VERIFIED_ROLES.includes(currentUserRole) && !isKycEligible;

    const displayedOpportunities = useMemo(() => {
        const apiOpportunities = homeData?.featuredOpportunities ?? [];
        return apiOpportunities.map((op) => ({
            id: op.id,
            title: op.title,
            category: formatEnumLabel(op.assetClass),
            region: formatEnumLabel(op.region),
            image: op.heroImageUrl,
            isLocked: false,
            price:
                op.minimumAmount !== null
                    ? new Intl.NumberFormat("en-US", {
                        style: "currency",
                        currency: op.currency || "USD",
                        maximumFractionDigits: 0,
                    }).format(Number(op.minimumAmount))
                    : undefined,
            description: op.summary,
        }));
    }, [homeData?.featuredOpportunities]);

    const holdingRows = useMemo<HoldingRow[]>(() => {
        const holdings = portfolioData?.holdings ?? [];
        return holdings.map((holding) => ({
            id: holding.id,
            asset: holding.opportunity.title,
            assetClass: formatEnumLabel(holding.opportunity.assetClass),
            region: formatEnumLabel(holding.opportunity.region),
            invested: formatCurrency(holding.units, holding.opportunity.currency),
            asOf: formatDate(holding.acquisitionDate),
            status: formatEnumLabel(holding.status),
        }));
    }, [portfolioData?.holdings]);

    const featuredImageByTitle = useMemo(() => {
        const map = new Map<string, string>();
        (homeData?.featuredOpportunities ?? []).forEach((op) => {
            if (op?.title) {
                map.set(op.title.trim().toLowerCase(), resolveOpportunityImageSrc(op.heroImageUrl, highway));
            }
        });
        return map;
    }, [homeData?.featuredOpportunities]);

    const getPendingRequestStatusUi = (status: string) => {
        const normalized = status.toUpperCase();
        if (normalized.includes("APPROVED") || normalized.includes("CONFIRMED")) {
            return {
                label: "Approved",
                className: "border-success-base/40 bg-success-base/10 text-success-base",
            };
        }
        if (normalized.includes("PENDING") || normalized.includes("REVIEW")) {
            return {
                label: "Under Review",
                className: "border-warning-base/40 bg-warning-base/10 text-warning-base",
            };
        }
        return {
            label: formatEnumLabel(status),
            className: "border-border-subtle bg-white/5 text-txt-secondary",
        };
    };

    useEffect(() => {
        if (hasKnownUnverifiedRole) {
            router.replace("/home");
        }
    }, [hasKnownUnverifiedRole, router]);

    useEffect(() => {
        let isMounted = true;

        const loadHome = async () => {
            try {
                const data = await fetchInvestorHome();
                if (!isMounted) {
                    return;
                }

                const role = data.userStatus?.role ?? user?.role ?? "";
                if (!VERIFIED_ROLES.includes(role)) {
                    router.replace("/home");
                    return;
                }

                setHomeData(data);

                const [portfolioResult, requestsResult] = await Promise.allSettled([
                    fetchInvestorPortfolio({ status: "ACTIVE", page: 1, limit: 6 }),
                    fetchInvestorRequests({ page: 1, limit: 5 }),
                ]);

                if (!isMounted) {
                    return;
                }

                if (portfolioResult.status === "fulfilled") {
                    setPortfolioData(portfolioResult.value);
                }

                if (requestsResult.status === "fulfilled") {
                    setRequestsData(requestsResult.value.data ?? []);
                }

            } catch (error) {
                console.error("Failed to load verified home data:", error);
                if (error instanceof ApiRequestError) {
                    if (error.status === 401) {
                        router.replace("/auth/login");
                        return;
                    }

                    if (error.status === 403) {
                        router.replace("/home");
                        return;
                    }
                }

                if (hasKnownUnverifiedRole) {
                    router.replace("/home");
                }
            }
        };

        loadHome();

        return () => {
            isMounted = false;
        };
    }, [hasKnownUnverifiedRole, router, user?.role]);

    if (hasKnownUnverifiedRole) {
        return null;
    }

    return (
        <DashboardLayout>
            <div className="px-4 md:px-8 pt-4 md:pt-12 w-full flex flex-col min-h-[calc(100vh-64px)]">
                <div className="flex-1 flex flex-col gap-4 md:gap-10 pb-8 md:pb-20 w-full">
                    <div className="hidden md:block">
                        <PageHeader
                            title={homeData?.greeting || `Welcome, ${firstName}`}
                            description="Here&apos;s a summary of your verification status and opportunities"
                        />
                    </div>

                    <div className="grid grid-cols-1 gap-6">
                        <div className="flex flex-col gap-6">
                            <div className="bg-card border border-border-subtle rounded-2xl p-4 flex flex-col gap-4">
                                <div className="flex items-center justify-between gap-3">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-xl bg-primary-base/10 flex items-center justify-center text-primary-base">
                                            <span className="text-sm font-bold">V</span>
                                        </div>
                                        <div className="flex flex-col">
                                            <h3 className="text-white font-bold text-base md:text-lg">Featured Listings</h3>
                                            <p className="text-txt-muted text-[12px] md:text-[13px]">Verified investment opportunities.</p>
                                        </div>
                                    </div>
                                </div>

                                {displayedOpportunities.length === 0 ? (
                                    <p className="text-sm text-txt-muted">No featured listings are available right now.</p>
                                ) : (
                                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                                        {displayedOpportunities.map((op) => (
                                            <OpportunityCard
                                                key={op.id}
                                                id={op.id}
                                                title={op.title}
                                                category={op.category}
                                                region={op.region}
                                                image={op.image ?? undefined}
                                                isLocked={op.isLocked}
                                                price={op.price}
                                                description={op.description}
                                                variant="registry"
                                            />
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>

                    </div>
                    <SectionCard title="Pending Requests" className="bg-card/30 border-border-subtle rounded-2xl">
                        <div className="flex items-center justify-end">
                            <span className="px-2.5 py-1 rounded-full border border-border-subtle bg-white/5 text-[10px] font-semibold text-txt-secondary uppercase tracking-wide">
                                {pendingRequests.length} Active
                            </span>
                        </div>
                        {pendingRequests.length === 0 ? (
                            <p className="text-sm text-txt-muted">No pending requests right now.</p>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                                {pendingRequests.map((request) => {
                                    const statusUi = getPendingRequestStatusUi(request.status);
                                    const requestImage =
                                        featuredImageByTitle.get(request.opportunityTitle.trim().toLowerCase()) ||
                                        highway;
                                    return (
                                        <div
                                            key={request.id}
                                            className="rounded-xl border border-border-subtle bg-card/30 p-3 flex items-center gap-3"
                                        >
                                            <div className="relative w-16 h-16 rounded-lg overflow-hidden border border-border-subtle shrink-0">
                                                <Image
                                                    src={requestImage}
                                                    alt={request.opportunityTitle}
                                                    fill
                                                    unoptimized={isRemoteImageSrc(requestImage)}
                                                    className="object-cover"
                                                />
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <span
                                                    className={`inline-flex px-2 py-0.5 rounded-lg border text-[11px] font-semibold leading-tight ${statusUi.className}`}
                                                >
                                                    {statusUi.label}
                                                </span>
                                                <p className="text-white text-base font-semibold leading-[1.6] mt-1 line-clamp-2">
                                                    {request.opportunityTitle}
                                                </p>
                                                <p className="text-xs text-txt-muted truncate mt-1">
                                                    {request.referenceNumber} | {formatCurrency(request.amount, request.currency)} | Updated {formatDate(request.expiresAt)}
                                                </p>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </SectionCard>

                    <SectionCard className="bg-card/30 border-border-subtle rounded-2xl">
                        <div className="flex items-center justify-between gap-3">
                            <h2 className="text-base font-semibold text-white">Holdings</h2>
                            <span className="px-2.5 py-1 rounded-full border border-border-subtle bg-white/5 text-[10px] font-semibold text-txt-secondary uppercase tracking-wide w-fit">
                                {holdingRows.length} Active
                            </span>
                        </div>

                        {holdingRows.length === 0 ? (
                            <p className="text-sm text-txt-muted">No holdings yet.</p>
                        ) : (
                            <div className="border border-border-subtle overflow-hidden">
                                <DataTable columns={holdingColumns} data={holdingRows} />
                            </div>
                        )}
                    </SectionCard>

                    <div className="rounded-2xl border border-border-subtle bg-card/30 p-4 md:p-5 flex flex-col gap-4">
                        <h3 className="text-white text-2xl font-bold">Help & Support</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                            {supportQuickActions.map((item) => (
                                <Link
                                    key={item.title}
                                    href={item.href}
                                    className="rounded-xl border border-border-subtle bg-card/35 px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-white/[0.04] transition-colors"
                                >
                                    <div className="flex items-center gap-3 min-w-0">
                                        <div className="w-8 h-8  flex items-center justify-center shrink-0">
                                            <Image src={item.icon} alt={item.title} width={40} height={40} />
                                        </div>
                                        <div className="min-w-0">
                                            <p className="text-white text-base font-semibold leading-tight truncate">{item.title}</p>
                                            <p className="text-xs text-txt-muted mt-1 truncate">{item.subtitle}</p>
                                        </div>
                                    </div>
                                </Link>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </DashboardLayout>
    );
}
