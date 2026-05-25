import { Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { StatusTone } from "@/types/status-pill";
import type { KYCBannerProps } from "@/types/components";
import { useAuth } from "@/components/auth/auth-provider";

function normalizeStatus(rawStatus?: string) {
    const normalized = (rawStatus || "NOT_STARTED").toUpperCase();
    if (normalized === "REJECTED" || normalized === "FAILED") {
        return {
            label: "Failed",
            tone: "error" as StatusTone,
            isFailed: true,
            isActive: false,
            isPending: false,
            ctaLabel: "Resubmit Document",
            helperText: "Verification failed and prompt resubmission.",
            metaText: null,
        };
    }
    if (normalized === "APPROVED") {
        return {
            label: "Verified",
            tone: "success" as StatusTone,
            isFailed: false,
            isActive: true,
            isPending: false,
            ctaLabel: "Verification Complete",
            helperText: "Your identity is verified and investment features are unlocked.",
            metaText: null,
        };
    }
    if (normalized === "IN_PROGRESS" || normalized === "PENDING_REVIEW") {
        return {
            label: "Pending Review",
            tone: "warning" as StatusTone,
            isFailed: false,
            isActive: false,
            isPending: true,
            ctaLabel: "View Submission",
            helperText: "Your documents are being reviewed. This usually takes 1-2 business days.",
            metaText: "Submitted for review - you can view your submission and current verification status.",
        };
    }
    return {
        label: "Not Started",
        tone: "warning" as StatusTone,
        isFailed: false,
        isActive: false,
        isPending: false,
        ctaLabel: "Start Verification",
        helperText: null,
        metaText: null,
    };
}

export function KYCBanner({
    title = "KYC Verification Progress",
    kycStatus,
    variant = "default",
    onStartVerification,
    isStartingVerification = false,
}: KYCBannerProps) {
    const { user } = useAuth();
    const statusInfo = normalizeStatus(kycStatus ?? user?.status);
    const isFailed = statusInfo.isFailed;
    const isActive = statusInfo.isActive;
    const isVerifiedVariant = variant === "verified" && isActive;
    const badgeLabel = isVerifiedVariant ? "KYC Verified" : statusInfo.label;

    return (
        <div className="bg-card border border-border-subtle rounded-2xl p-4 md:p-6 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 md:gap-6">
            <div className="flex items-start gap-3 md:gap-4">
                <div className="w-9 h-9 md:w-12 md:h-12 rounded-xl bg-primary-base/10 flex items-center justify-center text-primary-base">
                    <Shield size={18} className="md:w-6 md:h-6" />
                </div>
                <div className="flex flex-col gap-1.5">
                    <div className="flex flex-wrap items-center gap-2 md:gap-4">
                        <h3 className="text-white font-bold text-[13px] md:text-lg">{title}</h3>
                        <div className={cn(
                            "w-fit px-2.5 py-1 rounded-full text-[10px] md:text-[11px] font-bold uppercase tracking-wider border",
                            isFailed ? "bg-error-base/10 border-error-base/20 text-error-base" :
                            isActive ? "bg-success-base/10 border-success-base/20 text-success-base" :
                            "bg-warning-base/10 border-warning-base/20 text-warning-base"
                        )}>
                            {badgeLabel}
                        </div>
                    </div>
                    {isVerifiedVariant ? (
                        <p className="text-txt-muted text-[11px] md:text-xs">Your verification is complete</p>
                    ) : null}
                </div>
            </div>
            {!isVerifiedVariant ? (
                <Button
                    type="button"
                    variant={isFailed ? "destructive" : isActive ? "outline" : "primary"}
                    size="md"
                    loading={isStartingVerification}
                    onClick={onStartVerification}
                    disabled={isActive || isStartingVerification || !onStartVerification}
                    className={cn(
                        "w-full md:w-auto h-10 md:h-11 px-6 md:px-8 text-sm md:text-base shadow-lg",
                        isFailed ? "shadow-error-base/20" : isActive ? "border-success-base/30 text-success-base hover:bg-success-base/5" : "shadow-primary-base/20"
                    )}
                >
                    {statusInfo.ctaLabel}
                </Button>
            ) : null}
        </div>
    );
}
