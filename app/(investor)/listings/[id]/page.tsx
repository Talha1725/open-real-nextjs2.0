"use client";

import { FormEvent, use, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { Info } from "lucide-react";
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { AccessDeniedState } from "@/components/dashboard/access-denied-state";
import { SectionCard } from "@/components/dashboard/section-card";
import { StatCard } from "@/components/dashboard/stat-card";
import { TagList } from "@/components/dashboard/tag-badge";
import { BreadcrumbLink } from "@/components/dashboard/breadcrumb-link";
import { InvestmentRequestModal } from "@/components/dashboard/investment-request-modal";
import { Button } from "@/components/ui/button";
import { FAQList } from "@/components/common/faq-list";
import { documentsLockIcon } from "@/public/assets/Investor-portal/listings/index";
import { highway, solarFarm, techInfra } from "@/public/assets/opportunities";
import {
    createInvestmentRequest,
    fetchRequestConfig,
} from "@/lib/api/investor-requests";
import { fetchMyVerification } from "@/lib/api/account";
import {
    fetchInvestorListingDetail,
    fetchInvestorListingDocuments,
} from "@/lib/api/listings";
import { ApiRequestError } from "@/lib/api/auth-get";
import type { RequestConfigResponse } from "@/types/investor-requests";
import type { ListingDocumentItem } from "@/types/listings";
import type { EligibilityStatus, ListingDetail } from "@/types/overview";
import { formatEnumLabel, sanitizeRichTextToPlainText } from "@/lib/utils/format";
import {
    DEFAULT_OPPORTUNITY_IMAGE,
    isRemoteImageSrc,
    resolveOpportunityImageSrc,
} from "@/lib/utils/media";

const INITIAL_LISTING: ListingDetail = {
    id: "",
    title: "",
    category: "",
    region: "",
    image: highway,
    thumbnails: [techInfra, solarFarm],
    isLocked: true,
    summary: "",
    investmentThesis: "",
    risks: [],
    documentsLocked: true,
    faq: [],
};
const eligibleListingStatCardDefs: Array<{
    title: string;
    valueKey: "targetReturn" | "investmentPeriod" | "distribution" | "structure";
}> = [
        { title: "Target Return", valueKey: "targetReturn" },
        { title: "Investment Period", valueKey: "investmentPeriod" },
        { title: "Distribution", valueKey: "distribution" },
        { title: "Structure", valueKey: "structure" },
    ];

export default function ListingDetailPage({
    params,
}: {
    params: Promise<{ id: string }>;
}) {
    const { id } = use(params);
    const router = useRouter();
    const searchParams = useSearchParams();
    const [listing, setListing] = useState(INITIAL_LISTING);
    const fallbackHero = DEFAULT_OPPORTUNITY_IMAGE;
    const [heroSrc, setHeroSrc] = useState<string>(INITIAL_LISTING.image || fallbackHero);
    const [thumbSrcs, setThumbSrcs] = useState<string[]>(INITIAL_LISTING.thumbnails || []);
    const [documents, setDocuments] = useState<ListingDocumentItem[]>([]);
    const [loadingPage, setLoadingPage] = useState(true);
    const [permissionDenied, setPermissionDenied] = useState(false);
    const [pageError, setPageError] = useState<string | null>(null);
    const [requestConfig, setRequestConfig] = useState<RequestConfigResponse | null>(null);
    const [amount, setAmount] = useState("");
    const [checked, setChecked] = useState<Record<number, boolean>>({});
    const [loadingConfig, setLoadingConfig] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [requestError, setRequestError] = useState<string | null>(null);
    const [whatYouAreBuying, setWhatYouAreBuying] = useState("");
    const [feesAndConflicts, setFeesAndConflicts] = useState("");
    const [issuerName, setIssuerName] = useState("");
    const [showFullDetails, setShowFullDetails] = useState(false);
    const [eligibilityStatus, setEligibilityStatus] = useState<EligibilityStatus>("pending");
    const [sessionOutdated, setSessionOutdated] = useState(false);
    const [overviewStats, setOverviewStats] = useState({
        targetReturn: "8-12%",
        investmentPeriod: "5 Years",
        distribution: "Quarterly",
        structure: "SPV",
    });

    const modalOpen = searchParams.get("request") === "open";

    const mapVerificationToEligibility = (
        status?: string,
        eligibility?: string,
    ): EligibilityStatus => {
        const normalizedStatus = status?.toUpperCase();
        const normalizedEligibility = eligibility?.toUpperCase();

        if (normalizedStatus === "APPROVED" && normalizedEligibility === "ELIGIBLE") {
            return "eligible";
        }
        if (normalizedStatus === "NOT_STARTED" && normalizedEligibility === "PENDING") {
            return "not_eligible";
        }
        if (normalizedEligibility === "NOT_ELIGIBLE" || normalizedStatus === "REJECTED") {
            return "not_eligible";
        }
        return "pending";
    };

    useEffect(() => {
        let isMounted = true;
        const loadDetailData = async () => {
            setLoadingPage(true);
            setLoadingConfig(true);
            setPageError(null);
            setPermissionDenied(false);
            setSessionOutdated(false);
            setShowFullDetails(false);

            try {
                const [detailResult, documentsResult, requestConfigResult, verificationResult] = await Promise.allSettled([
                    fetchInvestorListingDetail(id),
                    fetchInvestorListingDocuments(id),
                    fetchRequestConfig(id),
                    fetchMyVerification(),
                ]);

                if (!isMounted) return;

                if (verificationResult.status === "fulfilled") {
                    setEligibilityStatus(
                        mapVerificationToEligibility(
                            verificationResult.value.status,
                            verificationResult.value.eligibilityStatus,
                        ),
                    );
                } else {
                    setEligibilityStatus("pending");
                }

                if (detailResult.status === "rejected") {
                    if (
                        detailResult.reason instanceof ApiRequestError &&
                        detailResult.reason.status === 403 &&
                        verificationResult.status === "fulfilled" &&
                        mapVerificationToEligibility(
                            verificationResult.value.status,
                            verificationResult.value.eligibilityStatus,
                        ) === "eligible"
                    ) {
                        setSessionOutdated(true);
                    }
                    throw detailResult.reason;
                }

                const detail = detailResult.value;
                const mappedRisks = Array.isArray(detail.risks)
                    ? detail.risks
                    : typeof detail.risks === "string"
                        ? sanitizeRichTextToPlainText(detail.risks)
                            .split("\n")
                            .map((item) => item.trim())
                            .filter(Boolean)
                        : [];
                setListing({
                    id: detail.id,
                    title: detail.title || "",
                    category: formatEnumLabel(detail.assetClass),
                    region: formatEnumLabel(detail.region),
                    image: resolveOpportunityImageSrc(detail.heroImageUrl, INITIAL_LISTING.image),
                    thumbnails: INITIAL_LISTING.thumbnails,
                    isLocked: INITIAL_LISTING.isLocked,
                    summary: detail.summary || "",
                    investmentThesis: detail.investmentThesis || "",
                    risks: mappedRisks,
                    documentsLocked: INITIAL_LISTING.documentsLocked,
                    faq: Array.isArray(detail.faq) ? detail.faq : [],
                });
                setWhatYouAreBuying(detail.whatYouAreBuying || "");
                setFeesAndConflicts(detail.feesAndConflicts || "");
                setIssuerName(detail.issuerName || "");
                setOverviewStats({
                    targetReturn: detail.targetReturn || detail.targetReturns || "8-12%",
                    investmentPeriod: detail.investmentPeriod || detail.holdPeriod || "5 Years",
                    distribution: detail.distribution || detail.distributionFrequency || "Quarterly",
                    structure: detail.structure || "SPV",
                });

                if (documentsResult.status === "fulfilled") {
                    setDocuments(documentsResult.value);
                } else {
                    setDocuments([]);
                }

                if (requestConfigResult.status === "fulfilled") {
                    setRequestConfig(requestConfigResult.value);
                    setAmount((previousAmount) =>
                        previousAmount ? previousAmount : String(requestConfigResult.value.minAmount ?? ""),
                    );
                } else {
                    setRequestConfig(null);
                    setRequestError("Unable to load request config.");
                }
            } catch (error) {
                if (!isMounted) return;
                console.error("Failed to load listing detail data:", error);
                if (error instanceof ApiRequestError && error.status === 403) {
                    setPermissionDenied(true);
                    setPageError(null);
                } else {
                    setPageError("Unable to load listing details.");
                }
                setDocuments([]);
                setRequestConfig(null);
                setOverviewStats({
                    targetReturn: "8-12%",
                    investmentPeriod: "5 Years",
                    distribution: "Quarterly",
                    structure: "SPV",
                });
            } finally {
                if (isMounted) {
                    setLoadingPage(false);
                    setLoadingConfig(false);
                }
            }
        };

        loadDetailData();
        return () => {
            isMounted = false;
        };
    }, [id]);

    useEffect(() => {
        setHeroSrc(resolveOpportunityImageSrc(listing?.image, fallbackHero));
        setThumbSrcs(Array.isArray(listing?.thumbnails) ? listing.thumbnails : []);
    }, [fallbackHero, listing]);

    useEffect(() => {
        if (eligibilityStatus === "eligible") {
            setShowFullDetails(true);
        }
    }, [eligibilityStatus]);

    const openRequestModal = () => {
        router.push(`/listings/${id}?request=open`);
    };

    const onRequestInformation = () => {
        if (eligibilityStatus === "eligible") {
            setShowFullDetails(true);
        }
    };

    const closeRequestModal = () => {
        router.push(`/listings/${id}`);
    };

    const amountNumber = Number(amount);
    const invalidAmount = useMemo(() => {
        if (!requestConfig || !amount) return true;
        if (Number.isNaN(amountNumber)) return true;
        return (
            amountNumber < requestConfig.minAmount ||
            amountNumber > requestConfig.maxAmount
        );
    }, [amount, amountNumber, requestConfig]);

    const allAcknowledged = useMemo(() => {
        if (!requestConfig?.acknowledgements?.length) return true;
        return requestConfig.acknowledgements.every((_, idx) => checked[idx]);
    }, [checked, requestConfig?.acknowledgements]);

    const canSubmit = !submitting && !invalidAmount && allAcknowledged;
    const eligibleStatCards = eligibleListingStatCardDefs.map((item) => ({
        title: item.title,
        value: overviewStats[item.valueKey],
    }));
    const galleryThumbs = useMemo(
        () => [heroSrc, ...thumbSrcs].filter((src, index, arr) => src && arr.indexOf(src) === index).slice(0, 4),
        [heroSrc, thumbSrcs],
    );
    const eligibilityBanner = {
        eligible: {
            label: "You're eligible for this opportunity",
            className: "border-primary-base text-white bg-primary-base/5",
        },
        not_eligible: {
            label: "You're not eligible for this opportunity",
            className: "border-warning-base text-white bg-warning-base/5",
        },
        pending: {
            label: "Eligibility check in progress",
            className: "border-info-base text-white bg-info-base/5",
        },
    }[eligibilityStatus];

    const handleSubmitRequest = async (event: FormEvent) => {
        event.preventDefault();
        if (!requestConfig || !canSubmit) return;

        setSubmitting(true);
        setRequestError(null);
        try {
            const response = await createInvestmentRequest({
                opportunityId: id,
                amount: amountNumber,
                acknowledgements: requestConfig.acknowledgements.filter(
                    (_, idx) => checked[idx],
                ),
            });
            const createdRequestId = response.request?.id;
            if (!createdRequestId) {
                setRequestError("Request was created but ID was not returned by API.");
                return;
            }
            router.push(`/listings/${id}/request/${createdRequestId}/created`);
        } catch (error) {
            console.error("Failed to submit investment request:", error);
            if (error instanceof ApiRequestError && error.status === 500) {
                setRequestError(
                    "Investment is temporarily unavailable because payment instructions are not configured.",
                );
                return;
            }
            setRequestError("Unable to submit request. Please try again.");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <DashboardLayout>
            <div className="px-4 md:px-8 pt-4 md:pt-8 w-full flex flex-col min-h-[calc(100vh-64px)]">
                <div className="flex-1 flex flex-col gap-6 pb-8 md:pb-20 w-full">

                    {permissionDenied ? (
                        <AccessDeniedState
                            title={sessionOutdated ? "Session Outdated" : "Access Restricted"}
                            message={
                                sessionOutdated
                                    ? "Your verification is approved, but your current session is outdated. Please sign in again to refresh access."
                                    : "You do not have permission to view this opportunity."
                            }
                            ctaLabel={sessionOutdated ? "Sign In Again" : "Go to Home"}
                            ctaHref={sessionOutdated ? "/auth/login" : "/home"}
                        />
                    ) : null}
                    {pageError ? <p className="text-sm text-error-base">{pageError}</p> : null}
                    {loadingPage ? (
                        <div className="min-h-[50vh] w-full flex items-center justify-center">
                            <p className="text-sm text-txt-muted">Loading opportunity details...</p>
                        </div>
                    ) : null}

                    {!permissionDenied && !loadingPage ? (
                        <div className="grid grid-cols-1 gap-6 items-start">
                            <div className="flex flex-col gap-6">
                                <div className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium ${eligibilityBanner.className}`}>
                                    <Info size={18} className="shrink-0" />
                                    <span>{eligibilityBanner.label}</span>
                                </div>
                                <BreadcrumbLink
                                    parentHref="/listings"
                                    parentLabel="Listings"
                                    currentLabel={listing.title || "Opportunity"}
                                />
                                <div className="grid grid-cols-1 gap-3 xl:grid-cols-[1fr_88px] xl:h-[380px]">
                                    <div className="relative aspect-video xl:aspect-auto xl:h-full overflow-hidden rounded-2xl border border-border-subtle">
                                        <Image
                                            src={heroSrc}
                                            alt={listing.title}
                                            fill
                                            unoptimized={isRemoteImageSrc(heroSrc)}
                                            className={
                                                heroSrc === fallbackHero
                                                    ? "object-contain p-10 opacity-70"
                                                    : "object-cover"
                                            }
                                            priority
                                            onError={() => {
                                                if (heroSrc !== fallbackHero) setHeroSrc(fallbackHero);
                                            }}
                                        />
                                        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-black/10" />
                                        <div className="absolute inset-x-0 bottom-0 flex flex-col gap-4 p-5 md:flex-row md:items-end md:justify-between">
                                            <div className="min-w-0 max-w-2xl">
                                                <div className="mb-2 flex flex-wrap items-center gap-2">
                                                    <h1 className="text-xl font-bold text-white md:text-2xl">{listing.title}</h1>
                                                    {listing.id ? (
                                                        <span className="rounded-md border border-white/15 bg-white/10 px-2 py-1 text-[10px] font-semibold text-white/75">
                                                            {listing.id.slice(0, 8)}
                                                        </span>
                                                    ) : null}
                                                </div>
                                                {issuerName ? (
                                                    <p className="mb-2 text-xs text-white/75">by {issuerName}</p>
                                                ) : null}
                                                <TagList tags={[listing.category, listing.region]} />
                                                <p className="mt-3 line-clamp-2 max-w-xl text-xs leading-relaxed text-white/78">
                                                    {sanitizeRichTextToPlainText(listing.summary)}
                                                </p>
                                            </div>
                                            <div className="flex shrink-0 flex-wrap gap-2">
                                                {eligibilityStatus === "eligible" ? (
                                                    <Button
                                                        type="button"
                                                        size="sm"
                                                        onClick={openRequestModal}
                                                        className="h-9 rounded-lg px-4 text-xs font-semibold"
                                                    >
                                                        Submit Investment Request
                                                    </Button>
                                                ) : null}
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={onRequestInformation}
                                                    className="h-9 rounded-lg px-4 text-xs font-semibold text-white"
                                                >
                                                    Request Information
                                                </Button>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="hidden xl:flex flex-col gap-3">
                                        {galleryThumbs.map((thumb, i) => (
                                            <div
                                                key={i}
                                                className="relative flex-1 overflow-hidden rounded-xl border border-border-subtle cursor-pointer hover:border-white/20 transition-colors"
                                            >
                                                <Image
                                                    src={thumb}
                                                    alt={`${listing.title} thumbnail ${i + 1}`}
                                                    fill
                                                    unoptimized={isRemoteImageSrc(thumb)}
                                                    className="object-cover"
                                                    onError={() => {
                                                        setThumbSrcs((prev) =>
                                                            prev.map((src, idx) =>
                                                                idx === i ? fallbackHero : src,
                                                            ),
                                                        );
                                                    }}
                                                />
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                {eligibilityStatus === "eligible" ? (
                                    <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
                                        {eligibleStatCards.map((stat) => (
                                            <StatCard
                                                key={stat.title}
                                                title={stat.title}
                                                value={stat.value}
                                                hideIcon
                                                showInfoIcon={false}
                                                cardClassName="rounded-xl bg-card/60 min-h-[92px] hover:border-border-subtle"
                                                contentClassName="p-3 md:p-3 pt-3 pb-3 gap-0 h-full justify-between"
                                                titleClassName="text-[11px] font-medium text-txt-muted leading-snug"
                                                valueClassName="text-2xl font-semibold text-white mt-2"
                                            />
                                        ))}
                                    </div>
                                ) : null}

                                <SectionCard title="Summary">
                                    <p className="text-txt-muted text-sm leading-relaxed whitespace-pre-line">
                                        {sanitizeRichTextToPlainText(listing.summary)}
                                    </p>
                                </SectionCard>

                                <SectionCard title="Investment Thesis">
                                    <p className="text-txt-muted text-sm leading-relaxed whitespace-pre-line">
                                        {sanitizeRichTextToPlainText(listing.investmentThesis)}
                                    </p>
                                </SectionCard>

                                {eligibilityStatus === "eligible" && showFullDetails && whatYouAreBuying ? (
                                    <SectionCard title="What You Are Buying">
                                        <p className="text-txt-muted text-sm leading-relaxed whitespace-pre-line">
                                            {sanitizeRichTextToPlainText(whatYouAreBuying)}
                                        </p>
                                    </SectionCard>
                                ) : null}

                                <div className="rounded-2xl border border-error-base/30 bg-error-base/5 p-5 flex flex-col gap-3">
                                    <h2 className="text-base font-semibold text-error-base">Risks</h2>
                                    <ul className="flex flex-col gap-2">
                                        {listing.risks.map((risk, i) => (
                                            <li key={i} className="flex items-start gap-2 text-sm text-txt-muted">
                                                <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-txt-muted shrink-0" />
                                                {risk}
                                            </li>
                                        ))}
                                    </ul>
                                </div>

                                {showFullDetails && feesAndConflicts ? (
                                    <SectionCard title="Fees and Conflicts">
                                        <p className="text-txt-muted text-sm leading-relaxed whitespace-pre-line">
                                            {sanitizeRichTextToPlainText(feesAndConflicts)}
                                        </p>
                                    </SectionCard>
                                ) : null}

                                <SectionCard>
                                    <div className="flex flex-col gap-10 py-2">
                                        <div className="flex items-center gap-3">
                                            <Image src={documentsLockIcon} alt="Lock" width={44} height={44} />
                                            <h2 className="text-lg font-semibold text-white">Documents</h2>
                                        </div>
                                        {eligibilityStatus === "not_eligible" ? (
                                            <div className="text-center">
                                                <p className="text-sm md:text-[16px] font-semibold text-white">
                                                    Available after verification and eligibility
                                                </p>
                                            </div>
                                        ) : documents.length > 0 ? (
                                            <div className="flex flex-col gap-2">
                                                {documents.map((document) => (
                                                    <a
                                                        key={document.id}
                                                        href={document.url}
                                                        target="_blank"
                                                        rel="noreferrer"
                                                        className="text-sm text-primary-base hover:text-primary-hover underline-offset-2 hover:underline"
                                                    >
                                                        {document.fileName}
                                                    </a>
                                                ))}
                                            </div>
                                        ) : (
                                            <div className="text-center">
                                                <p className="text-sm font-medium text-white">No documents available for this opportunity.</p>
                                            </div>
                                        )}
                                    </div>
                                </SectionCard>

                                <SectionCard title="FAQ">
                                    {listing.faq && listing.faq.length > 0 ? (
                                        <FAQList items={listing.faq} variant="listing" defaultOpenIndex={0} />
                                    ) : (
                                        <p className="text-sm text-txt-muted text-center py-4">No FAQ available for this opportunity.</p>
                                    )}
                                </SectionCard>
                            </div>
                        </div>
                    ) : null}
                </div>

                {/* <Footer /> */}
            </div>
            <InvestmentRequestModal
                open={modalOpen}
                listingTitle={listing.title}
                requestConfig={requestConfig}
                amount={amount}
                checked={checked}
                loadingConfig={loadingConfig}
                requestError={requestError}
                canSubmit={canSubmit}
                submitting={submitting}
                onClose={closeRequestModal}
                onAmountChange={setAmount}
                onToggleAcknowledgement={(idx, value) =>
                    setChecked((prev) => ({ ...prev, [idx]: value }))
                }
                onSubmit={handleSubmitRequest}
            />
        </DashboardLayout>
    );
}
