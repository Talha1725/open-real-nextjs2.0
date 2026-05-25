"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { BackLinkButton } from "@/components/dashboard/back-link-button";
import { Button } from "@/components/ui/button";
import { OpportunityDocuments } from "@/components/issuer/opportunity-detail/documents";
import { OpportunityGallery } from "@/components/issuer/opportunity-detail/gallery";
import { OpportunityHeaderTimeline } from "@/components/issuer/opportunity-detail/header-timeline";
import { OpportunityInfoCard } from "@/components/issuer/opportunity-detail/info-card";
import { OpportunityOverview } from "@/components/issuer/opportunity-detail/overview";
import { FAQList } from "@/components/common/faq-list";
import { SectionCard } from "@/components/dashboard/section-card";
import { fetchIssuerOpportunityDetail } from "@/lib/api/issuer";
import { formatEnum, sanitizeRichTextToPlainText } from "@/lib/utils/format";
import { resolveOpportunityImageSrc } from "@/lib/utils/media";
import type { IssuerOpportunityApi } from "@/types/issuer";
import type { IssuerOpportunityDetail } from "@/types/issuer-opportunity-detail";
import type { StatusTone } from "@/types/status-pill";
import { dataCenter, highway, solarFarm, techInfra } from "@/public/assets/opportunities";

const EDITABLE_STATUSES = new Set(["DRAFT", "REJECTED"]);

function canEditOpportunity(status: string | undefined) {
  if (!status) {
    return false;
  }

  return EDITABLE_STATUSES.has(status.toUpperCase());
}

function formatAmount(value: string | number | undefined, currency = "GBP") {
  if (value === undefined || value === null || value === "") {
    return "—";
  }

  const parsed = Number(value);
  if (Number.isNaN(parsed)) {
    return `${currency} ${value}`;
  }

  try {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    }).format(parsed);
  } catch {
    return `${currency} ${parsed}`;
  }
}

function formatDateLabel(value?: string | null) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function formatTimeLabel(value?: string | null) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function mapApiToDetail(api: IssuerOpportunityApi): IssuerOpportunityDetail {
  const normalizedTimeline = Array.isArray(api.statusTimeline)
    ? api.statusTimeline
      .map((step) => {
        const tone = (["success", "warning", "info"].includes(step.tone)
          ? step.tone
          : "info") as Extract<StatusTone, "success" | "warning" | "info">;
        return {
          label: step.label,
          date: step.date,
          time: step.time,
          tone,
        };
      })
      .filter((step) => step.label && step.date && step.time)
    : [];

  const fallbackGallery = {
    cover: dataCenter,
    thumbnails: [techInfra, highway, solarFarm, dataCenter],
  };
  const heroImage = resolveOpportunityImageSrc(api.heroImageUrl, fallbackGallery.cover);

  const timeline = normalizedTimeline.length > 0
    ? normalizedTimeline
    : [{
        label: formatEnum(api.status) || "Updated",
        date: formatDateLabel(api.updatedAt ?? api.createdAt),
        time: formatTimeLabel(api.updatedAt ?? api.createdAt),
        tone: "info" as const,
      }].filter((item) => item.date && item.time);

  return {
    id: api.id,
    subtitle: "Opportunity details",
    status: api.status,
    statusLabel: formatEnum(api.status),
    title: api.title,
    submittedBy: `${formatEnum(api.assetClass)} • Updated ${formatDateLabel(api.updatedAt ?? api.createdAt) || "—"}`,
    submittedDate: formatDateLabel(api.submittedAt ?? api.createdAt),
    targetReturns: "—",
    summary: sanitizeRichTextToPlainText(api.summary || ""),
    investmentThesis: sanitizeRichTextToPlainText(api.investmentThesis || ""),
    gallery: {
      cover: heroImage,
      thumbnails: heroImage !== fallbackGallery.cover
        ? [heroImage, ...fallbackGallery.thumbnails.slice(0, 3)]
        : fallbackGallery.thumbnails,
    },
    investorInfo: [
      {
        label: "What You Are Buying",
        value: sanitizeRichTextToPlainText(api.whatYouAreBuying || "") || "—",
      },
    ],
    risks: [
      {
        label: "Risks",
        value: sanitizeRichTextToPlainText(api.risks || "") || "—",
      },
    ],
    fees: [
      {
        label: "Fees and Conflicts",
        value: sanitizeRichTextToPlainText(api.feesAndConflicts || "") || "—",
      },
    ],
    faq: api.faq ?? [],
    timeline,
    minimumAmount: api.minimumAmount,
    maximumAmount: api.maximumAmount,
    currency: api.currency,
    rejectionReason: api.rejectionReason,
    adminFeedback: api.adminFeedback,
    documents: api.documents.map((document) => ({
      id: document.id,
      title: document.fileName,
      type: document.category,
    })),
  };
}

export default function IssuerOpportunityDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id;
  const invalidId = !id || id === "undefined";
  const [opportunity, setOpportunity] = useState<IssuerOpportunityDetail | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    if (invalidId) {
      return () => {
        isMounted = false;
      };
    }

    const load = async () => {
      try {
        setError(null);
        const apiData = await fetchIssuerOpportunityDetail(id);
        if (!isMounted) return;
        setOpportunity(mapApiToDetail(apiData));
      } catch (err) {
        console.error("Failed to load issuer opportunity detail", err);
        if (!isMounted) return;
        setError("Failed to load opportunity details.");
        setOpportunity(null);
      }
    };

    load();

    return () => {
      isMounted = false;
    };
  }, [id, invalidId]);

  if (!opportunity) {
    return (
      <DashboardLayout>
        <div className="px-4 md:px-8 pt-4 md:pt-8 w-full flex flex-col gap-3">
          <div className="flex items-center justify-between gap-3">
            <Link
              href="/issuer/opportunities"
              className="flex w-fit items-center gap-2"
            >
              <div className="flex w-fit items-center gap-2">
                <div className="border rounded-xl border-primary-active w-10! h-10! flex items-center justify-center">
                  <ArrowLeft className="w-6! h-6! text-primary-active stroke-1" />
                </div>
                <p>Back to Opportunities</p>
              </div>
            </Link>
          </div>
          <p className="text-xs text-txt-muted">
            {invalidId
              ? "Invalid opportunity ID in URL."
              : (error ?? "Loading opportunity details…")}
          </p>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="px-4 md:px-8 pt-4 md:pt-8 w-full flex flex-col gap-5 md:gap-6">
        <div className="flex items-center justify-between gap-3">
          <BackLinkButton
            href="/issuer/opportunities"
            label="Back to Opportunities"
          />
          {canEditOpportunity(opportunity.status) && (
            <Button asChild variant="outline" size="sm" className="border-primary-base text-primary-base">
              <Link href={`/issuer/opportunities/${opportunity.id}/edit`}>Edit Opportunity</Link>
            </Button>
          )}
        </div>

        <OpportunityGallery
          title={opportunity.title}
          cover={opportunity.gallery.cover}
          thumbnails={opportunity.gallery.thumbnails}
        />

        <OpportunityHeaderTimeline
          title={opportunity.title}
          subtitle={opportunity.subtitle}
          timeline={opportunity.timeline}
        />

        <OpportunityOverview
          statusLabel={opportunity.statusLabel}
          title={opportunity.title}
          submittedBy={opportunity.submittedBy}
          targetReturns={opportunity.targetReturns}
        />

        <section className="grid grid-cols-1 xl:grid-cols-3 gap-4">
          <OpportunityInfoCard title="Summary">
            <p className="text-sm text-white leading-relaxed">
              {opportunity.summary}
            </p>
          </OpportunityInfoCard>

          <OpportunityInfoCard title="Investment Thesis">
            <p className="text-sm text-white leading-relaxed">
              {opportunity.investmentThesis}
            </p>
          </OpportunityInfoCard>

          <OpportunityInfoCard title="What Investors Are Buying">
            <div className="flex flex-col gap-5">
              {opportunity.investorInfo.map((item) => (
                <div key={item.label} className="text-sm">
                  <p className="text-xs text-white/60">{item.label}</p>
                  <p className="text-white font-medium">{item.value}</p>
                </div>
              ))}
            </div>
          </OpportunityInfoCard>
        </section>

        <section className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          <OpportunityInfoCard title="Risk & Structure">
            <div className="flex flex-col gap-3">
              {opportunity.risks.map((risk) => (
                <div
                  key={risk.label}
                  className="flex items-baseline justify-between gap-3"
                >
                  <p className="text-white text-xs">{risk.label}</p>
                  <p className="text-white text-sm font-semibold">{risk.value}</p>
                </div>
              ))}
            </div>
          </OpportunityInfoCard>

          <OpportunityInfoCard title="Fees and Conflicts">
            <div className="flex flex-col gap-3">
              {opportunity.fees.map((fee) => (
                <div
                  key={fee.label}
                  className="flex items-baseline justify-between gap-3"
                >
                  <p className="text-white text-xs">{fee.label}</p>
                  <p className="text-white text-sm font-semibold">{fee.value}</p>
                </div>
              ))}
            </div>
          </OpportunityInfoCard>
        </section>

        <section className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          <OpportunityInfoCard title="Investment Amounts">
            <div className="flex flex-col gap-3">
              <div className="flex items-baseline justify-between gap-3">
                <p className="text-white text-xs">Minimum Amount</p>
                <p className="text-white text-sm font-semibold">
                  {formatAmount(opportunity.minimumAmount, opportunity.currency)}
                </p>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <p className="text-white text-xs">Maximum Amount</p>
                <p className="text-white text-sm font-semibold">
                  {formatAmount(opportunity.maximumAmount, opportunity.currency)}
                </p>
              </div>
            </div>
          </OpportunityInfoCard>

          {(opportunity.rejectionReason || opportunity.adminFeedback) && (
            <OpportunityInfoCard title="Review Feedback">
              <div className="flex flex-col gap-4">
                {opportunity.rejectionReason && (
                  <div>
                    <p className="text-xs text-white/60">Rejection Reason</p>
                    <p className="text-sm text-white font-medium mt-1">
                      {opportunity.rejectionReason}
                    </p>
                  </div>
                )}
                {opportunity.adminFeedback && (
                  <div>
                    <p className="text-xs text-white/60">Admin Feedback</p>
                    <p className="text-sm text-white font-medium mt-1">
                      {opportunity.adminFeedback}
                    </p>
                  </div>
                )}
              </div>
            </OpportunityInfoCard>
          )}
        </section>

        <SectionCard title="FAQ">
          {opportunity.faq && opportunity.faq.length > 0 ? (
            <FAQList items={opportunity.faq} variant="listing" defaultOpenIndex={0} />
          ) : (
            <p className="text-sm text-white/70">No FAQ provided.</p>
          )}
        </SectionCard>

        {error && (
          <p className="text-xs text-error-base">
            {error}
          </p>
        )}

        <OpportunityDocuments documents={opportunity.documents} />
      </div>
    </DashboardLayout>
  );
}
