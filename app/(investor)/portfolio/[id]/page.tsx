"use client";

import { use, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ExternalLink } from "lucide-react";
import { BackLinkButton } from "@/components/dashboard/back-link-button";
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { PageHeader } from "@/components/dashboard/page-header";
import { SectionCard } from "@/components/dashboard/section-card";
import { StatusPill } from "@/components/common/status-pill";
import { DataTable, type Column } from "@/components/issuer/data-table";
import { Button } from "@/components/ui/button";
import { document as documentIcon, instantSupport, rightArrow } from "@/public/assets/Investor-portal/portfolio";
import {
    fetchInvestorHoldingDetail,
    fetchInvestorHoldingDistributions,
    fetchInvestorHoldingDocuments,
} from "@/lib/api/investor-home";
import { ApiRequestError } from "@/lib/api/auth-get";
import {
    formatCurrency,
    formatDate,
    formatEnumLabel,
} from "@/lib/utils/format";
import type {
    InvestorHoldingDetailResponse,
    InvestorHoldingDistribution,
    InvestorHoldingDocument,
} from "@/types/investor-home";
import type { DistributionRow } from "@/types/portfolio";

const distributionColumns: Column<DistributionRow>[] = [
    { key: "date", label: "DATE", className: "text-white text-xs font-semibold" },
    { key: "type", label: "TYPE", className: "text-white text-xs font-semibold" },
    { key: "amount", label: "AMOUNT", className: "text-white text-xs font-semibold" },
    {
        key: "status",
        label: "STATUS",
        render: (value) => {
            const normalized = String(value).toUpperCase();
            const tone = normalized === "PAID" ? "success" : "warning";
            return <StatusPill label={String(value)} tone={tone} />;
        },
    },
];

export default function HoldingDetailPage({ params }: { params: Promise<{ id: string }> }) {
    const resolvedParams = use(params);
    const id = resolvedParams.id;
    const [holding, setHolding] = useState<InvestorHoldingDetailResponse | null>(null);
    const [distributions, setDistributions] = useState<InvestorHoldingDistribution[]>([]);
    const [documents, setDocuments] = useState<InvestorHoldingDocument[]>([]);
    const [distributionsEnabled, setDistributionsEnabled] = useState(true);
    const [documentsEnabled, setDocumentsEnabled] = useState(true);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [permissionDenied, setPermissionDenied] = useState(false);

    useEffect(() => {
        let isMounted = true;

        const loadHolding = async () => {
            setIsLoading(true);
            setError(null);
            setPermissionDenied(false);

            try {
                const detail = await fetchInvestorHoldingDetail(id);
                if (!isMounted) return;

                setHolding(detail);

                const [distributionsResult, documentsResult] = await Promise.allSettled([
                    fetchInvestorHoldingDistributions(id),
                    fetchInvestorHoldingDocuments(id),
                ]);

                if (!isMounted) return;

                if (distributionsResult.status === "fulfilled") {
                    setDistributions(distributionsResult.value);
                    setDistributionsEnabled(true);
                } else {
                    if (
                        distributionsResult.reason instanceof ApiRequestError &&
                        distributionsResult.reason.status === 403
                    ) {
                        setDistributionsEnabled(false);
                        setDistributions([]);
                    } else {
                        setDistributionsEnabled(true);
                        setDistributions([]);
                    }
                }

                if (documentsResult.status === "fulfilled") {
                    setDocuments(documentsResult.value);
                    setDocumentsEnabled(true);
                } else {
                    if (
                        documentsResult.reason instanceof ApiRequestError &&
                        documentsResult.reason.status === 403
                    ) {
                        setDocumentsEnabled(false);
                        setDocuments([]);
                    } else {
                        setDocumentsEnabled(true);
                        setDocuments([]);
                    }
                }
            } catch (loadError) {
                console.error("Failed to load holding detail:", loadError);
                if (isMounted) {
                    if (loadError instanceof ApiRequestError && loadError.status === 403) {
                        setPermissionDenied(true);
                        setError(null);
                    } else {
                        setError("Unable to load holding details right now.");
                    }
                }
            } finally {
                if (isMounted) {
                    setIsLoading(false);
                }
            }
        };

        loadHolding();

        return () => {
            isMounted = false;
        };
    }, [id]);

    const holdingCurrency =
        holding?.investmentRequest?.currency || holding?.opportunity.currency || "USD";

    const distributionRows = useMemo<DistributionRow[]>(
        () =>
            distributions.map((distribution) => ({
                date: formatDate(distribution.distributionDate),
                type: formatEnumLabel(distribution.type),
                amount: formatCurrency(distribution.amount, distribution.currency),
                status: formatEnumLabel(distribution.status),
            })),
        [distributions],
    );

    const documentRows = useMemo(
        () =>
            documents.map((doc) => ({
                id: doc.id,
                title: `${formatEnumLabel(doc.type)} Statement`,
                date: formatDate(doc.createdAt),
                url: doc.url,
            })),
        [documents],
    );

    if (isLoading) {
        return (
            <DashboardLayout>
                <div className="px-4 md:px-8 pt-6 md:pt-10 w-full">
                    <p className="text-sm text-txt-muted">Loading holding details...</p>
                </div>
            </DashboardLayout>
        );
    }

    if (error || !holding) {
        return (
            <DashboardLayout>
                <div className="px-4 md:px-8 pt-6 md:pt-10 w-full">
                    <BackLinkButton href="/portfolio" label="Back to Portfolio" />
                    <div className="mt-4 rounded-xl border border-border-subtle bg-card/30 p-5">
                        {permissionDenied ? (
                            <p className="text-sm text-warning-base">
                                You do not have permission to view this holding.
                            </p>
                        ) : (
                            <p className="text-sm text-error-base">
                                {error || "Holding not found."}
                            </p>
                        )}
                    </div>
                </div>
            </DashboardLayout>
        );
    }

    const detailStats = [
        {
            title: "Amount Invested",
            value: formatCurrency(holding.investmentRequest?.amount, holdingCurrency),
        },
        { title: "Units", value: Number(holding.units).toLocaleString() },
        { title: "Acquisition Date", value: formatDate(holding.acquisitionDate) },
        { title: "Reference", value: holding.investmentRequest?.referenceNumber || "N/A" },
    ];

    return (
        <DashboardLayout>
            <div className="px-4 md:px-8 pt-6 md:pt-10 w-full flex flex-col min-h-[calc(100vh-64px)]">
                <div className="flex-1 flex flex-col gap-6 md:gap-8 pb-12 md:pb-20 w-full">

                    <div className="flex flex-col gap-10">
                        <BackLinkButton href="/portfolio" label="Back to Portfolio" />
                        
                        <PageHeader
                            title={holding.opportunity.title}
                            description={holding.opportunity.summary}
                            action={
                                <div className="flex flex-col items-end gap-4">
                                    <div className="flex items-center gap-2">
                                        <StatusPill
                                            label={formatEnumLabel(holding.status)}
                                            tone={holding.status.toUpperCase() === "ACTIVE" ? "success" : "warning"}
                                        />
                                    </div>
                                    <div className="flex flex-col items-end gap-2 text-right">
                                        <Button asChild className="text-white rounded-lg px-6 h-11 text-sm font-semibold flex items-center justify-center gap-2 shrink-0 whitespace-nowrap">
                                            <Link href={`/portfolio/${id}/request-transfer`}>
                                                Request Ownership Transfer
                                                <ArrowRight size={14} />
                                            </Link>
                                        </Button>
                                        <p className="text-[10px] text-txt-muted text-right leading-relaxed max-w-[400px]">
                                            OpenReal does not match buyers and sellers and does not execute trades. Ownership transfer completes only after required verification.
                                        </p>
                                    </div>
                                </div>
                            }
                        />

                        <div className="flex flex-wrap items-center gap-2">
                            <span className="px-3 py-1.5 rounded-full border border-border-subtle bg-card/30 text-[11px] font-medium text-[#94a3b8]">
                                {formatEnumLabel(holding.opportunity.assetClass)}
                            </span>
                            <span className="px-3 py-1.5 rounded-full border border-border-subtle bg-card/30 text-[11px] font-medium text-[#94a3b8]">
                                {formatEnumLabel(holding.opportunity.region)}
                            </span>
                            <span className="px-3 py-1.5 rounded-full border border-border-subtle bg-card/30 text-[11px] font-medium text-[#94a3b8]">
                                Acquired {formatDate(holding.acquisitionDate)}
                            </span>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4 mt-2">
                        {detailStats.map((stat) => (
                            <div
                                key={stat.title}
                                className="rounded-xl border border-border-subtle bg-card/40 p-3 sm:p-5 min-h-[96px] sm:min-h-[104px] flex flex-col justify-between"
                            >
                                <div className="flex flex-col">
                                    <span className="text-[11px] sm:text-[13px] font-semibold text-white">{stat.title}</span>
                                </div>
                                <span className="text-xl sm:text-2xl font-bold text-white mt-2 sm:mt-3">{stat.value}</span>
                            </div>
                        ))}
                    </div>

                    <SectionCard
                        title="Distribution History"
                        className="bg-card/30 border-border-subtle rounded-2xl"
                    >
                        <div className="flex items-center justify-end mb-4">
                            <span className="px-3 py-1.5 rounded-md bg-white/5 border border-border-subtle text-[11px] font-semibold text-[#94a3b8] tracking-wide">
                                {distributionRows.length} Records
                            </span>
                        </div>

                        {!distributionsEnabled ? (
                            <p className="text-sm text-txt-muted">
                                Distribution history is not enabled for this tenant.
                            </p>
                        ) : distributionRows.length === 0 ? (
                            <p className="text-sm text-txt-muted">No distribution records available.</p>
                        ) : (
                            <>
                                <div className="md:hidden flex flex-col gap-2">
                                    {distributionRows.map((row, idx) => (
                                        <div key={idx} className="rounded-lg border border-border-subtle bg-card/40 p-3">
                                            <div className="grid grid-cols-3 gap-2 text-[10px] text-[#94a3b8] uppercase font-semibold tracking-wide mb-1.5">
                                                <span>Date</span>
                                                <span>Type</span>
                                                <span>Amount</span>
                                            </div>
                                            <div className="grid grid-cols-3 gap-2 text-xs text-white font-semibold mb-2">
                                                <span>{row.date}</span>
                                                <span>{row.type}</span>
                                                <span>{row.amount}</span>
                                            </div>
                                            <StatusPill
                                                label={row.status}
                                                tone={row.status.toUpperCase() === "PAID" ? "success" : "warning"}
                                            />
                                        </div>
                                    ))}
                                </div>

                                <div className="hidden md:block border border-border-subtle overflow-hidden">
                                    <DataTable columns={distributionColumns} data={distributionRows} />
                                </div>
                            </>
                        )}
                    </SectionCard>

                    <SectionCard
                        title="Documents"
                        className="bg-card/30 border-border-subtle rounded-2xl"
                    >
                        {!documentsEnabled ? (
                            <p className="text-sm text-txt-muted">
                                Holding documents are not enabled for this tenant.
                            </p>
                        ) : documentRows.length === 0 ? (
                            <p className="text-sm text-txt-muted">No documents available.</p>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {documentRows.map((doc) => (
                                    <a
                                        key={doc.id}
                                        href={doc.url || "#"}
                                        target={doc.url ? "_blank" : undefined}
                                        rel={doc.url ? "noopener noreferrer" : undefined}
                                        className="rounded-xl border border-border-subtle bg-card/40 hover:bg-white/[0.05] transition-all p-4 flex items-center justify-between text-left group"
                                    >
                                        <div className="flex items-center gap-4">
                                            <div className="flex items-center justify-center shrink-0">
                                                <Image
                                                    src={documentIcon}
                                                    alt="Document"
                                                    width={16}
                                                    height={16}
                                                    className="w-[40px] h-[40px] object-contain"
                                                />
                                            </div>
                                            <div className="flex flex-col gap-0.5">
                                                <span className="text-[13px] font-semibold text-white group-hover:text-white/90">{doc.title}</span>
                                                <span className="text-[11px] text-[#94a3b8]">{doc.date}</span>
                                            </div>
                                        </div>
                                        <Image
                                            src={rightArrow}
                                            alt="Open document"
                                            width={18}
                                            height={18}
                                            className="w-[18px] h-[18px] object-contain opacity-70 group-hover:opacity-100 transition-opacity"
                                        />
                                    </a>
                                ))}
                            </div>
                        )}
                    </SectionCard>

                    <div className="rounded-xl border border-border-subtle bg-card/30 p-5 md:p-6 flex flex-col sm:flex-row items-center justify-between gap-6">
                        <div className="flex items-center gap-4 text-center sm:text-left">
                            <div className="   flex items-center justify-center shrink-0 hidden sm:flex">
                                <Image
                                    src={instantSupport}
                                    alt="Instant support"
                                    width={18}
                                    height={18}
                                    className="w-[40px] h-[40px] object-contain"
                                />
                            </div>
                            <div className="flex flex-col gap-1">
                                <h3 className="text-[14px] font-semibold text-white">Need Help?</h3>
                                <p className="text-[12px] text-[#94a3b8]">Our investor relations team is here to assist you with any questions about this holding.</p>
                            </div>
                        </div>
                        <Button className="bg-[#4A7FC1] hover:bg-[#4A7FC1]/90 text-white rounded-lg px-5 py-2.5 h-auto text-sm font-medium flex items-center justify-center gap-2 shrink-0 w-full sm:w-auto">
                            <ExternalLink size={16} />
                            Speak with our team
                        </Button>
                    </div>

                </div>
            </div>
        </DashboardLayout>
    );
}
