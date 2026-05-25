"use client";

import { useEffect, useMemo, useState } from "react";
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { SumsubWebSdk } from "@/components/dashboard/sumsub-websdk";
import { PageHeader } from "@/components/dashboard/page-header";
import { Button } from "@/components/ui/button";
import { FormModal } from "@/components/ui/form-modal";
import { fetchMyVerification, initiateMyVerification } from "@/lib/api/account";
import { ApiRequestError } from "@/lib/api/auth-get";
import type { SumsubLaunchConfig } from "@/types/components";
import {
    getVerificationProvider,
    isSumsubProvider,
    resolveVerificationLaunch,
} from "@/lib/verification";
import type { VerificationResponse } from "@/types/account";
import { formatEnumLabel } from "@/lib/utils/format";

export default function AccountVerificationPage() {
    const [verification, setVerification] = useState<VerificationResponse | null>(null);
    const [sumsubConfig, setSumsubConfig] = useState<SumsubLaunchConfig | null>(null);
    const [loading, setLoading] = useState(true);
    const [starting, setStarting] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [info, setInfo] = useState<string | null>(null);
    const [confirmOpen, setConfirmOpen] = useState(false);

    const loadVerification = async (isMountedCheck?: () => boolean) => {
        try {
            const response = await fetchMyVerification();
            if (isMountedCheck && !isMountedCheck()) return;
            setVerification(response);
        } catch (err) {
            if (isMountedCheck && !isMountedCheck()) return;
            console.error("Failed to load verification status:", err);
            setError("Unable to load verification status.");
        } finally {
            if (!isMountedCheck || isMountedCheck()) setLoading(false);
        }
    };

    useEffect(() => {
        let isMounted = true;
        loadVerification(() => isMounted);
        return () => {
            isMounted = false;
        };
    }, []);

    useEffect(() => {
        const currentStatus = verification?.status?.toUpperCase();
        if (currentStatus === "APPROVED" || currentStatus === "REJECTED" || currentStatus === "PENDING_REVIEW") {
            setSumsubConfig(null);
        }
    }, [verification?.status]);

    const verificationStatus = useMemo(
        () => verification?.status ? formatEnumLabel(verification.status) : "Not Started",
        [verification?.status],
    );
    const eligibilityStatus = useMemo(
        () => verification?.eligibilityStatus ? formatEnumLabel(verification.eligibilityStatus) : "Pending",
        [verification?.eligibilityStatus],
    );
    const verificationProvider = useMemo(
        () => getVerificationProvider(verification),
        [verification],
    );
    const isPendingSubmission =
        verification?.status?.toUpperCase() === "PENDING_REVIEW" ||
        verification?.status?.toUpperCase() === "IN_PROGRESS";
    const canResumeProviderFlow = isSumsubProvider(verificationProvider);
    const actionLabel = isPendingSubmission
        ? canResumeProviderFlow
            ? "Continue Verification"
            : "View Submission"
        : verification?.status?.toUpperCase() === "REJECTED"
            ? "Resubmit Verification"
            : "Start Verification";
    const hasRecoverableSession =
        verification?.status?.toUpperCase() === "IN_PROGRESS" ||
        Boolean(error && isSumsubProvider(verificationProvider));

    const onStart = async (forceRestart = false) => {
        const currentStatus = verification?.status?.toUpperCase();
        if (
            !forceRestart &&
            (currentStatus === "PENDING_REVIEW" || currentStatus === "IN_PROGRESS") &&
            !canResumeProviderFlow
        ) {
            setInfo("Verification submitted for review.");
            setError(null);
            return;
        }

        setStarting(true);
        setError(null);
        setInfo(null);
        setSumsubConfig(null);
        try {
            const response = await initiateMyVerification();
            const launch = resolveVerificationLaunch(response);
            if (launch.kind === "sumsub") {
                setSumsubConfig(launch.config);
                setInfo("Sumsub verification launched. Complete the required steps below.");
                return;
            }
            if (launch.kind === "redirect") {
                window.location.href = launch.destination;
                return;
            }
            const normalizedStatus = launch.status?.toUpperCase();
            if (normalizedStatus === "PENDING_REVIEW" || normalizedStatus === "IN_PROGRESS") {
                setInfo(launch.message ?? "Verification is in progress. Please complete or wait for review.");
                await loadVerification();
                return;
            }
            setError(launch.message || "Verification provider URL was not returned.");
        } catch (err) {
            console.error("Failed to initiate verification:", err);
            if (err instanceof ApiRequestError) {
                const message = err.message || "";
                if (
                    message.toLowerCase().includes("already in progress") ||
                    message.toLowerCase().includes("submitted for review")
                ) {
                    setInfo("Verification submitted for review.");
                    setError(null);
                    await loadVerification();
                } else {
                    setError(message || "Unable to start verification right now.");
                }
            } else {
                setError("Unable to start verification right now.");
            }
        } finally {
            setStarting(false);
            setConfirmOpen(false);
        }
    };

    return (
        <DashboardLayout>
            <div className="px-4 md:px-8 pt-4 md:pt-12 w-full flex flex-col min-h-[calc(100vh-64px)]">
                <div className="flex-1 flex flex-col gap-6 md:gap-8 pb-8 md:pb-20 w-full">
                    <PageHeader
                        title="Verification"
                        description="View and continue your KYC verification process."
                    />

                    <div className="rounded-2xl border border-border-subtle bg-card/40 p-5 md:p-6 flex flex-col gap-4">
                        {loading ? <p className="text-sm text-txt-muted">Loading verification status...</p> : null}
                        {error ? <p className="text-sm text-error-base">{error}</p> : null}
                        {info ? <p className="text-sm text-info-base">{info}</p> : null}

                        <p className="text-sm text-white">Status: <span className="font-semibold">{verificationStatus}</span></p>
                        <p className="text-sm text-white">Eligibility: <span className="font-semibold">{eligibilityStatus}</span></p>
                        <p className="text-sm text-txt-muted">Provider: {verificationProvider ?? "-"}</p>

                        <div>
                            <Button
                                type="button"
                                onClick={() => setConfirmOpen(true)}
                                disabled={starting || (isPendingSubmission && !canResumeProviderFlow)}
                            >
                                {starting ? "Starting..." : actionLabel}
                            </Button>
                            {hasRecoverableSession ? (
                                <Button
                                    type="button"
                                    variant="outline"
                                    className="ml-3"
                                    onClick={() => void onStart(true)}
                                    disabled={starting}
                                >
                                    Restart Verification
                                </Button>
                            ) : null}
                        </div>
                    </div>

                    {sumsubConfig ? (
                        <SumsubWebSdk
                            config={sumsubConfig}
                            onApplicantLoaded={() => {
                                setError(null);
                            }}
                            onApplicantSubmitted={() => {
                                setInfo("Verification submitted for review.");
                                void loadVerification();
                            }}
                            onError={(message) => {
                                setError(message);
                                setInfo("Verification was interrupted. You can restart the verification session.");
                                setSumsubConfig(null);
                            }}
                        />
                    ) : null}
                </div>
            </div>
            <FormModal
                open={confirmOpen}
                title="Start verification?"
                description="You are about to start identity verification. Keep your ID ready and complete the steps without closing the window."
                onClose={() => setConfirmOpen(false)}
                footer={(
                    <>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => setConfirmOpen(false)}
                            disabled={starting}
                        >
                            Cancel
                        </Button>
                        <Button
                            type="button"
                            onClick={() => void onStart()}
                            loading={starting}
                        >
                            Continue
                        </Button>
                    </>
                )}
            >
                <p className="text-sm text-txt-muted">
                    If the verification window is closed or interrupted, return here and restart the session.
                </p>
            </FormModal>
        </DashboardLayout>
    );
}
