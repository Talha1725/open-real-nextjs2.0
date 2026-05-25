"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatCard } from "@/components/dashboard/stat-card";
import { SectionCard } from "@/components/dashboard/section-card";
import { AccessDeniedState } from "@/components/dashboard/access-denied-state";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { FormModal } from "@/components/ui/form-modal";
import { DataTable, type Column } from "@/components/issuer/data-table";
import { StatusPill } from "@/components/common/status-pill";
import { ArrowRight } from "lucide-react";
import {
    book,
    briefCase,
    document,
    download,
    progress,
    rightArrow,
    support,
    tracking,
} from "@/public/assets/Investor-portal/portfolio";
import {
    fetchInvestorPortfolio,
    fetchInvestorRequests,
    fetchInvestorHoldingDocuments,
} from "@/lib/api/investor-home";
import { fetchMyVerification } from "@/lib/api/account";
import { ApiRequestError } from "@/lib/api/auth-get";
import {
    formatCurrency,
    formatDate,
    formatEnumLabel,
} from "@/lib/utils/format";
import type {
    HoldingRow,
    InvestorHoldingDocument,
    InvestorHomePendingRequest,
    InvestorPortfolioResponse,
} from "@/types/investor-home";

const holdingColumns: Column<HoldingRow>[] = [
    {
        key: "asset",
        label: "Asset Name",
        className: "text-white text-xs font-semibold",
        cellClassName:
            "max-md:min-w-0 max-md:whitespace-normal max-md:overflow-visible max-md:break-words max-md:[text-overflow:unset]",
        render: (value, row) => (
            <Link
                href={`/portfolio/${row.id}`}
                className="hover:underline hover:text-white/80 transition-colors break-words"
            >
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

const QUICK_ACTIONS = [
    { id: "statements", label: "View Statements", icon: document },
    { id: "tax", label: "Download Tax Document", icon: download },
    { id: "support", label: "Speak with our team", icon: support, href: "/support" },
];

export default function PortfolioPage() {
    const { toast } = useToast();
    const [isStatementsModalOpen, setIsStatementsModalOpen] = useState(false);
    const [portfolioData, setPortfolioData] = useState<InvestorPortfolioResponse | null>(null);
    const [requestsData, setRequestsData] = useState<InvestorHomePendingRequest[]>([]);
    const [allDocuments, setAllDocuments] = useState<InvestorHoldingDocument[]>([]);
    const [requestsLoadFailed, setRequestsLoadFailed] = useState(false);
    const [permissionDenied, setPermissionDenied] = useState(false);
    const [sessionOutdated, setSessionOutdated] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const loadPortfolio = async () => {
        setIsLoading(true);
        setError(null);
        setPermissionDenied(false);
        setSessionOutdated(false);

        try {
            const [portfolioResult, requestsResult] = await Promise.allSettled([
                fetchInvestorPortfolio({ status: "ACTIVE", page: 1, limit: 25 }),
                fetchInvestorRequests({ page: 1, limit: 5 }),
            ]);

            if (portfolioResult.status === "fulfilled") {
                setPortfolioData(portfolioResult.value);

                // Fetch documents for each holding (backend-driven)
                const holdings = portfolioResult.value.holdings ?? [];
                if (holdings.length > 0) {
                    const docResults = await Promise.allSettled(
                        holdings.map((h) => fetchInvestorHoldingDocuments(h.id)),
                    );
                    const docs: InvestorHoldingDocument[] = [];
                    for (const result of docResults) {
                        if (result.status === "fulfilled") {
                            docs.push(...result.value);
                        }
                    }
                    setAllDocuments(docs);
                }
            } else {
                if (
                    portfolioResult.reason instanceof ApiRequestError &&
                    portfolioResult.reason.status === 403
                ) {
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
                    setPortfolioData(null);
                    setRequestsData([]);
                    setRequestsLoadFailed(false);
                    return;
                }
                throw portfolioResult.reason;
            }

            if (requestsResult.status === "fulfilled") {
                setRequestsData(requestsResult.value.data ?? []);
                setRequestsLoadFailed(false);
            } else {
                if (
                    requestsResult.reason instanceof ApiRequestError &&
                    requestsResult.reason.status === 403
                ) {
                    setRequestsData([]);
                    setRequestsLoadFailed(false);
                } else {
                    setRequestsData([]);
                    setRequestsLoadFailed(true);
                }
            }
        } catch (loadError) {
            console.error("Failed to load portfolio:", loadError);
            setError("Unable to load portfolio data right now.");
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        loadPortfolio();
    }, []);

    const activePendingRequests = useMemo(
        () =>
            requestsData.filter((request) =>
                ["REQUEST_CREATED", "PENDING_PAYMENT_CONFIRMATION"].includes(
                    request.status,
                ),
            ),
        [requestsData],
    );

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

    const portfolioStats = [
        {
            title: "Portfolio Value",
            value: formatCurrency(
                portfolioData?.kpis.totalValue,
                portfolioData?.holdings?.[0]?.opportunity?.currency || "USD",
            ),
            icon: book,
        },
        {
            title: "Total Holdings",
            value: String(portfolioData?.kpis.totalHoldings ?? 0),
            icon: briefCase,
        },
        {
            title: "Distributions Received",
            value: formatCurrency(
                portfolioData?.kpis.totalDistributions,
                portfolioData?.holdings?.[0]?.opportunity?.currency || "USD",
            ),
            icon: progress,
        },
        {
            title: "Pending Requests",
            value: String(portfolioData?.kpis.pendingRequests ?? 0),
            icon: tracking,
        },
    ];

    const statementDocs = useMemo(
        () => allDocuments.filter((d) => d.type.toUpperCase().includes("STATEMENT")),
        [allDocuments],
    );

    const taxDocs = useMemo(
        () => allDocuments.filter((d) => d.type.toUpperCase().includes("TAX")),
        [allDocuments],
    );

    const onQuickActionClick = (id: string) => {
        if (id === "statements") {
            setIsStatementsModalOpen(true);
        } else if (id === "tax") {
            if (taxDocs.length > 0 && taxDocs[0].url) {
                window.open(taxDocs[0].url, "_blank");
            } else {
                toast({
                    title: "Tax Documents",
                    description: "No tax documents are available for your account for the current period.",
                    variant: "info",
                });
            }
        }
    };

    return (
        <DashboardLayout>
            <div className="px-4 md:px-8 pt-8 md:pt-12 w-full flex flex-col min-h-[calc(100vh-64px)]">
                <div className="flex-1 flex flex-col gap-6 md:gap-8 pb-12 md:pb-20">
                    <PageHeader
                        title="Portfolio"
                        description="Track your investments and pending requests"
                    />

                    {permissionDenied ? (
                        <AccessDeniedState
                            title={sessionOutdated ? "Session Outdated" : "Access Restricted"}
                            message={
                                sessionOutdated
                                    ? "Your verification is approved, but your current session is outdated. Please sign in again to refresh access."
                                    : "You do not have permission to view portfolio data."
                            }
                            ctaLabel={sessionOutdated ? "Sign In Again" : "Go to Home"}
                            ctaHref={sessionOutdated ? "/auth/login" : "/home"}
                        />
                    ) : (
                        <>
                            <div className="grid grid-cols-2 md:grid-cols-2 xl:grid-cols-4 gap-3 md:gap-5">
                                {portfolioStats.map((stat) => (
                                    <StatCard
                                        key={stat.title}
                                        title={stat.title}
                                        value={stat.value}
                                        icon={stat.icon}
                                        showInfoIcon
                                        cardClassName="bg-card/60 border-border-subtle"
                                        valueClassName="text-3xl sm:text-4xl md:text-[38px] leading-none break-all"
                                    />
                                ))}
                            </div>

                            {error ? (
                                <SectionCard
                                    title="Portfolio"
                                    className="bg-card/30 border-border-subtle rounded-2xl"
                                >
                                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                                        <p className="text-sm text-error-base">{error}</p>
                                        <Button
                                            type="button"
                                            variant="outline"
                                            onClick={loadPortfolio}
                                            className="text-xs px-3 py-2 rounded-lg"
                                        >
                                            Retry
                                        </Button>
                                    </div>
                                </SectionCard>
                            ) : null}

                            <SectionCard
                                title="Pending Requests"
                                className="bg-card/30 border-border-subtle rounded-2xl"
                            >
                                <div className="flex items-center justify-end">
                                    <span className="px-2.5 py-1 rounded-full border border-border-subtle bg-white/5 text-[10px] font-semibold text-txt-secondary uppercase tracking-wide">
                                        {activePendingRequests.length} Active
                                    </span>
                                </div>

                                {isLoading ? (
                                    <p className="text-sm text-txt-muted">Loading pending requests...</p>
                                ) : requestsLoadFailed ? (
                                    <p className="text-sm text-warning-base">
                                        Pending requests are unavailable right now.
                                    </p>
                                ) : activePendingRequests.length === 0 ? (
                                    <p className="text-sm text-txt-muted">No active pending requests.</p>
                                ) : (
                                    <div className="flex flex-col gap-3">
                                        {activePendingRequests.map((request) => (
                                            <div
                                                key={request.id}
                                                className="rounded-xl border border-border-subtle bg-card/30 p-3 md:p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3"
                                            >
                                                <div className="min-w-0">
                                                    <p className="text-white text-sm font-semibold truncate">
                                                        {request.opportunityTitle}
                                                    </p>
                                                    <p className="text-xs text-txt-muted truncate">
                                                        {request.referenceNumber} • {formatCurrency(request.amount, request.currency)} • Expires {formatDate(request.expiresAt)}
                                                    </p>
                                                </div>

                                                <StatusPill
                                                    label={formatEnumLabel(request.status)}
                                                    tone="warning"
                                                />
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </SectionCard>

                            {isLoading ? (
                                <SectionCard
                                    title="Holdings"
                                    className="bg-card/30 border-border-subtle rounded-2xl"
                                >
                                    <p className="text-sm text-txt-muted">Loading holdings...</p>
                                </SectionCard>
                            ) : holdingRows.length === 0 ? (
                                <div className="min-h-[380px] rounded-2xl border border-border-subtle bg-card/30 px-6 py-12 flex flex-col items-center justify-center text-center">
                                    <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl border border-white/10 bg-white/[0.06] shadow-[inset_0_0_18px_rgba(255,255,255,0.06)]">
                                        <Image
                                            src={briefCase}
                                            alt=""
                                            width={26}
                                            height={26}
                                            className="h-6 w-6 object-contain"
                                            aria-hidden
                                        />
                                    </div>
                                    <h2 className="text-xl font-medium text-white/85">No holdings yet</h2>
                                    <p className="mt-2 max-w-[260px] text-sm leading-relaxed text-txt-muted">
                                        Your portfolio is empty. Explore listings to start investing.
                                    </p>
                                    <Button
                                        asChild
                                        variant="primary"
                                        size="sm"
                                        className="mt-6 h-10 rounded-lg px-5 text-sm font-bold"
                                    >
                                        <Link href="/listings">
                                            Explore Listings
                                            <ArrowRight size={15} />
                                        </Link>
                                    </Button>
                                </div>
                            ) : (
                                <SectionCard
                                    title="Holdings"
                                    className="bg-card/30 border-border-subtle rounded-2xl"
                                >
                                    <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
                                        <p className="text-[11px] text-txt-secondary border border-border-subtle bg-white/5 rounded-lg px-3 py-1.5 w-fit">
                                            Valuations are updated periodically and may not reflect current market conditions.
                                        </p>
                                        <span className="px-2.5 py-1 rounded-full border border-border-subtle bg-white/5 text-[10px] font-semibold text-txt-secondary uppercase tracking-wide w-fit">
                                            {holdingRows.length} Active
                                        </span>
                                    </div>
                                    <div className="rounded-xl border border-border-subtle overflow-x-auto">
                                        <DataTable
                                            columns={holdingColumns}
                                            data={holdingRows}
                                            scrollAreaClassName="max-md:overflow-x-visible max-md:px-3"
                                            tableClassName="max-md:min-w-0"
                                            tbodyCellClassName="max-md:align-top"
                                        />
                                    </div>
                                </SectionCard>
                            )}

                            {/* <SectionCard    may be used in future
                                title="Quick Actions"
                                className="bg-card/30 border-border-subtle rounded-2xl"
                            >
                                <div className="flex items-center justify-end">
                                    <span className="px-2.5 py-1 rounded-full border border-border-subtle bg-white/5 text-[10px] font-semibold text-txt-secondary uppercase tracking-wide">
                                        3 Active
                                    </span>
                                </div>

                                <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
                                    {QUICK_ACTIONS.map((action) => {
                                        const CardContent = (
                                            <>
                                                <div className="flex items-center gap-2.5">
                                                    <Image
                                                        src={action.icon}
                                                        alt={action.label}
                                                        width={16}
                                                        height={16}
                                                        className="w-10 h-10 object-contain"
                                                    />
                                                    <span className="text-sm text-white font-semibold">{action.label}</span>
                                                </div>
                                                <Image
                                                    src={rightArrow}
                                                    alt="Open action"
                                                    width={16}
                                                    height={16}
                                                    className="w-4 h-4 object-contain"
                                                />
                                            </>
                                        );

                                        if (action.href) {
                                            return (
                                                <Link
                                                    key={action.label}
                                                    href={action.href}
                                                    className="rounded-xl border border-border-subtle bg-card/30 hover:bg-white/[0.03] transition-colors px-4 py-4 flex items-center justify-between"
                                                >
                                                    {CardContent}
                                                </Link>
                                            );
                                        }

                                        return (
                                            <button
                                                key={action.label}
                                                onClick={() => onQuickActionClick(action.id)}
                                                className="rounded-xl border border-border-subtle bg-card/30 hover:bg-white/[0.03] transition-colors px-4 py-4 flex items-center justify-between w-full"
                                            >
                                                {CardContent}
                                            </button>
                                        );
                                    })}
                                </div>
                            </SectionCard> */}
                        </>
                    )}
                </div>
            </div>

            <FormModal
                open={isStatementsModalOpen}
                title="Account Statements"
                description="All your periodic investment statements and distribution reports will appear here."
                onClose={() => setIsStatementsModalOpen(false)}
            >
                {statementDocs.length === 0 && requestsData.length === 0 ? (
                    <div className="py-8 flex flex-col items-center justify-center text-center gap-4">
                        <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center text-txt-muted">
                            <Image src={document} alt="No statements" width={32} height={32} className="opacity-50" />
                        </div>
                        <div className="flex flex-col gap-1">
                            <p className="text-white font-semibold">No statements found</p>
                            <p className="text-sm text-txt-muted">You haven&apos;t received any monthly or quarterly statements yet.</p>
                        </div>
                    </div>
                ) : (
                    <div className="flex flex-col gap-3">
                        {statementDocs.map((doc) => (
                            <a
                                key={doc.id}
                                href={doc.url ?? "#"}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="rounded-xl border border-border-subtle bg-white/[0.02] p-4 flex items-center justify-between gap-4 hover:bg-white/[0.04] transition-colors"
                            >
                                <div className="flex items-center gap-3 min-w-0">
                                    <div className="w-10 h-10 flex items-center justify-center shrink-0">
                                        <Image src={document} alt="Statement" width={40} height={40} className="opacity-70" />
                                    </div>
                                    <div className="min-w-0">
                                        <p className="text-sm font-semibold text-white truncate">{formatEnumLabel(doc.type)}</p>
                                        <p className="text-xs text-txt-muted truncate">
                                            {doc.periodStart && doc.periodEnd
                                                ? `${formatDate(doc.periodStart)} — ${formatDate(doc.periodEnd)}`
                                                : formatDate(doc.createdAt)}
                                        </p>
                                    </div>
                                </div>
                                <StatusPill label="Available" tone="success" />
                            </a>
                        ))}
                        {requestsData.map((req) => (
                            <div
                                key={req.id}
                                className="rounded-xl border border-border-subtle bg-white/[0.02] p-4 flex items-center justify-between gap-4"
                            >
                                <div className="flex items-center gap-3 min-w-0">
                                    <div className="w-10 h-10 flex items-center justify-center shrink-0">
                                        <Image src={document} alt="Statement" width={40} height={40} className="opacity-70" />
                                    </div>
                                    <div className="min-w-0">
                                        <p className="text-sm font-semibold text-white truncate">{req.opportunityTitle}</p>
                                        <p className="text-xs text-txt-muted truncate">
                                            {req.referenceNumber} · {formatCurrency(req.amount, req.currency)}
                                        </p>
                                        <p className="text-[11px] text-txt-muted mt-0.5">
                                            {formatDate(req.createdAt ?? req.expiresAt)}
                                        </p>
                                    </div>
                                </div>
                                <StatusPill
                                    label={formatEnumLabel(req.status)}
                                    tone={req.status.toUpperCase() === "CONFIRMED" ? "success" : "info"}
                                />
                            </div>
                        ))}
                    </div>
                )}
            </FormModal>
        </DashboardLayout>
    );
}
