"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { PageHeader } from "@/components/dashboard/page-header";
import { Button } from "@/components/ui/button";
import { Clock3, Lock, Shield, TriangleAlert } from "lucide-react";
import { useAuth } from "@/components/auth/auth-provider";
import { fetchInvestorHome } from "@/lib/api/investor-home";
import { VerificationAssets } from "@/public/assets/Investor-portal/verification";
import type { InvestorHomeResponse } from "@/types/investor-home";
import type { UserRole } from "@/types/auth";

const verificationSteps = ["Identity Verification", "Address Confirmation", "Investor Declaration", "Final Review"];
const declinedReasonFallback = "The proof of address document submitted expired more than 90 days ago. Please provide a current utility bill, bank statement, or government letter dated within the last 90 days.";

const lockedOpportunityRows = Array.from({ length: 5 }, (_, index) => ({
    id: index,
    title: "TechWave Equity",
    amount: "$750,000",
}));

const investorHomeRoles: UserRole[] = ["REGISTERED", "VERIFIED"];

function getRoleHomePath(role?: UserRole | null) {
    switch (role) {
        case "ADMIN":
            return "/admin";
        case "SUPER_ADMIN":
            return "/super-admin";
        case "ISSUER":
            return "/issuer/dashboard";
        default:
            return null;
    }
}

export default function HomePage() {
    const router = useRouter();
    const { user, isLoading } = useAuth();
    const [homeData, setHomeData] = useState<InvestorHomeResponse | null>(null);
    const [startingVerification, setStartingVerification] = useState(false);
    const firstName = user?.fullName?.split(" ")[0] || "Guest";
    const apiKycStatus = homeData?.userStatus?.kycStatus?.status;
    const apiEligibilityStatus = homeData?.userStatus?.kycStatus?.eligibilityStatus;
    const status = (apiKycStatus ?? "Not Started").toLowerCase();
    const isFailed = status === "failed" || status === "rejected" || status === "declined";
    const effectiveRole = homeData?.userStatus?.role ?? user?.role ?? "";
    const isVerifiedRole = effectiveRole === "VERIFIED";
    const isKycComplete =
        (apiKycStatus ?? "").toUpperCase() === "APPROVED" &&
        (apiEligibilityStatus ?? "").toUpperCase() === "ELIGIBLE";
    const isKycPendingReview = ["PENDING_REVIEW", "IN_PROGRESS"].includes(
        (apiKycStatus ?? "").toUpperCase(),
    );
    const shouldUseVerifiedHome = isVerifiedRole || isKycComplete;
    const verificationTitle = isKycPendingReview ? "Verification Under Review" : "Complete Investor Verification";
    const verificationDescription = isKycPendingReview
        ? "Your verification submission has been received and is currently under review by our compliance team. This process typically takes 2-5 business days. You will be notified once a decision is made."
        : isFailed
        ? "Your previous verification submission was declined. One or more documents did not meet our compliance requirements. Please review the feedback below and resubmit the required documents."
        : "Your account is active but unverified. To access investment opportunities, initiate positions, or view your portfolio, you must complete identity verification (KYC/AML) and investor eligibility assessment.";
    const verificationCtaLabel = isFailed ? "Resubmit Documents" : isKycPendingReview ? "View Submission" : "Verify to Invest";
    const rejectedReason =
        typeof homeData?.userStatus?.kycStatus === "object" &&
        homeData.userStatus.kycStatus !== null &&
        "rejectionReason" in homeData.userStatus.kycStatus &&
        typeof homeData.userStatus.kycStatus.rejectionReason === "string"
            ? homeData.userStatus.kycStatus.rejectionReason
            : declinedReasonFallback;

    useEffect(() => {
        if (isLoading) return;

        const roleHomePath = getRoleHomePath(user?.role);
        if (roleHomePath) {
            router.replace(roleHomePath);
            return;
        }

        if (user?.role === "VERIFIED") {
            router.replace("/home/verified");
        }
    }, [isLoading, router, user?.role]);

    const onStartVerification = async () => {
        if (startingVerification) return;
        setStartingVerification(true);
        try {
            router.push("/account/verification");
        } finally {
            setStartingVerification(false);
        }
    };

    useEffect(() => {
        if (isLoading) return;
        if (user?.role && !investorHomeRoles.includes(user.role)) return;

        let isMounted = true;

        const loadHome = async () => {
            try {
                const data = await fetchInvestorHome();
                if (!isMounted) {
                    return;
                }

                setHomeData(data);
                const role = data.userStatus?.role ?? user?.role ?? "";
                const kycStatus = data.userStatus?.kycStatus?.status?.toUpperCase();
                const eligibility = data.userStatus?.kycStatus?.eligibilityStatus?.toUpperCase();
                if (
                    role === "VERIFIED" ||
                    (kycStatus === "APPROVED" && eligibility === "ELIGIBLE")
                ) {
                    router.replace("/home/verified");
                }
            } catch (error) {
                console.error("Failed to load investor home data:", error);
                if (user?.role === "VERIFIED") {
                    router.replace("/home/verified");
                }
            }
        };

        loadHome();

        return () => {
            isMounted = false;
        };
    }, [isLoading, router, user?.role]);

    if (isLoading || getRoleHomePath(user?.role) || shouldUseVerifiedHome) {
        return null;
    }

    return (
        <DashboardLayout>
            <div className="px-4 md:px-8 pt-4 md:pt-12 w-full flex flex-col min-h-[calc(100vh-64px)]">
                <div className="flex-1 flex flex-col gap-4 pb-8 md:pb-12 w-full">
                    <div className="md:hidden flex flex-col items-center text-center gap-1">
                        <h1 className="text-white text-[22px] font-bold tracking-tight">Welcome, {firstName}</h1>
                        {isFailed ? (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide border bg-error-base/10 border-error-base/20 text-error-base">
                                Failed
                            </span>
                        ) : null}
                        <p className="text-txt-muted text-[11px] leading-[1.4]">
                            Here&apos;s a summary of your verification status and opportunities
                        </p>
                    </div>
                    <div className="hidden md:block">
                        <PageHeader
                            title={homeData?.greeting || `Welcome, ${firstName}`}
                            description="OpenReal Investor Platform - Access is currently limited pending verification"
                        />
                    </div>

                    <section className="rounded-2xl border border-border-subtle bg-card px-5 py-5 md:px-6">
                        <div className="flex flex-col gap-5 xl:flex-row xl:items-start xl:justify-between">
                            <div className="flex min-w-0 items-start gap-4">
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.06] text-white shadow-[inset_0_0_18px_rgba(255,255,255,0.06)]">
                                    {isFailed ? <TriangleAlert size={20} /> : isKycPendingReview ? <Clock3 size={21} /> : <Shield size={21} />}
                                </div>
                                <div className="min-w-0 flex-1">
                                    <h2 className="text-xl font-bold leading-tight text-white">{isFailed ? "Resubmission Required" : verificationTitle}</h2>
                                    <p className="mt-2 max-w-5xl text-sm leading-relaxed text-white/72">
                                        {verificationDescription}
                                    </p>
                                    <div className="mt-4 flex flex-wrap items-center gap-x-2.5 gap-y-2.5">
                                        {verificationSteps.map((step, index) => {
                                            const stepNumber = index + 1;
                                            const isComplete = isFailed ? index < 2 : isKycPendingReview ? index < 3 : false;
                                            const isActive = isFailed ? index === 2 : isKycPendingReview ? index === 3 : index === 0;
                                            const tone = isFailed && isActive ? "error" : isActive ? "primary" : isComplete ? "success" : "muted";

                                            return (
                                                <div
                                                    key={step}
                                                    className="flex items-center gap-2.5"
                                                >
                                                    {index > 0 ? <span className="text-white/24">—</span> : null}
                                                    <div
                                                        className={
                                                            tone === "success"
                                                                ? "flex items-center gap-2 text-success-base"
                                                                : tone === "error"
                                                                ? "flex items-center gap-2 text-error-base"
                                                                : tone === "primary"
                                                                ? "flex items-center gap-2 text-primary-base"
                                                                : "flex items-center gap-2 text-white/28"
                                                        }
                                                    >
                                                        {isComplete ? (
                                                            <Image
                                                                src={VerificationAssets}
                                                                alt=""
                                                                width={20}
                                                                height={20}
                                                                className="h-5 w-5 shrink-0"
                                                                aria-hidden
                                                            />
                                                        ) : (
                                                            <span
                                                                className={
                                                                    tone === "error"
                                                                        ? "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-error-base text-xs font-medium leading-none text-error-base"
                                                                        : tone === "primary"
                                                                        ? "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-primary-base text-xs font-medium leading-none text-primary-base"
                                                                        : "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-white/25 text-xs font-medium leading-none text-white/35"
                                                                }
                                                            >
                                                                {stepNumber}
                                                            </span>
                                                        )}
                                                        <span className="text-sm font-medium">{step}</span>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                    <div className="mt-8 flex flex-wrap items-center gap-4">
                                        <Button
                                            type="button"
                                            size="lg"
                                            onClick={onStartVerification}
                                            loading={startingVerification}
                                            disabled={startingVerification}
                                            className="h-10 min-w-[150px] rounded-lg px-6 text-sm font-bold"
                                        >
                                            {verificationCtaLabel}
                                        </Button>
                                        <span className="text-sm text-white/70">Typically 2-5 business days</span>
                                    </div>
                                </div>
                            </div>
                            {isFailed ? (
                                <aside className="w-full rounded-2xl border border-error-base bg-error-base/10 px-5 py-4 text-error-base xl:max-w-[340px]">
                                    <p className="text-sm font-bold">Submission Declined — Reason:</p>
                                    <p className="mt-3 text-sm leading-relaxed">{rejectedReason}</p>
                                </aside>
                            ) : null}
                        </div>
                    </section>

                    <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(260px,1fr)]">
                        <section className="overflow-hidden rounded-xl border border-border-subtle bg-card">
                            <div className="border-b border-border-subtle px-5 py-4">
                                <h2 className="text-sm font-semibold text-white">Available Opportunities</h2>
                                <p className="mt-1 text-xs text-txt-muted">Full access requires completed verification</p>
                            </div>
                            <div className="divide-y divide-white/[0.04]">
                                {lockedOpportunityRows.map((row) => (
                                    <div key={row.id} className="grid gap-3 px-5 py-4 sm:grid-cols-[1fr_auto_110px] sm:items-center sm:gap-4">
                                        <div className="blur-[2px]">
                                            <p className="text-sm font-semibold text-white/80">{row.title}</p>
                                            <p className="mt-1 text-[11px] text-txt-muted">Series A - Purchase</p>
                                        </div>
                                        <div className="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-white/[0.06] px-3 py-1.5 text-[11px] text-white/80 shadow-lg">
                                            <Lock size={12} />
                                            Verify to continue
                                        </div>
                                        <div className="blur-[2px] sm:text-right">
                                            <p className="text-sm font-semibold text-white/80">{row.amount}</p>
                                            <p className="mt-1 text-[11px] text-txt-muted">5d ago</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </section>

                        <section className="flex min-h-[320px] flex-col rounded-xl border border-border-subtle bg-card">
                            <div className="border-b border-border-subtle px-5 py-4">
                                <h2 className="text-sm font-semibold text-white">Portfolio</h2>
                                <p className="mt-1 text-xs text-txt-muted">Holdings & position value</p>
                            </div>
                            <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
                                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-white/10 bg-white/[0.05] text-white/70">
                                    <Lock size={22} />
                                </div>
                                <h3 className="text-base font-medium text-white/80">Portfolio locked</h3>
                                <p className="mt-2 max-w-[240px] text-xs leading-relaxed text-txt-muted">
                                    Your portfolio will be available once verification is complete.
                                </p>
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={onStartVerification}
                                    loading={startingVerification}
                                    disabled={startingVerification}
                                    className="mt-6 h-9 rounded-lg px-5 text-xs"
                                >
                                    Start Verification
                                </Button>
                            </div>
                        </section>
                    </div>
                </div>
            </div>
        </DashboardLayout>
    );
}
