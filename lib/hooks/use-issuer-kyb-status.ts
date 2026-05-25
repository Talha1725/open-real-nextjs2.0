import { useState, useEffect } from "react";
import { getIssuerDashboard, getIssuerKybStatus } from "@/lib/api/issuer";
import type { GetIssuerKybStatusResponse } from "@/types/issuer-kyb";
import type { IssuerDashboardData } from "@/types/issuer";
import type { KYBStatus } from "@/types/issuer";
import type { StatusTone } from "@/types/status-pill";

type KybUiStatus = NonNullable<GetIssuerKybStatusResponse["status"]>;

function liveOpportunityCount(counts: IssuerDashboardData["opportunityCounts"] | undefined): number {
    if (!counts) return 0;
    let total = 0;
    for (const [key, value] of Object.entries(counts)) {
        if (key.toUpperCase() === "LIVE" && typeof value === "number" && value > 0) {
            total += value;
        }
    }
    return total;
}

/**
 * KYB status endpoint can lag or return NOT_STARTED while the org already lists LIVE offerings.
 * If the dashboard shows an active org with at least one LIVE opportunity, treat KYB as approved for UI.
 */
function resolveEffectiveKybStatus(
    response: GetIssuerKybStatusResponse,
    dashboard: IssuerDashboardData | null,
): KybUiStatus {
    let status: KybUiStatus = (response.kybStatus ?? response.status ?? "NOT_STARTED") as KybUiStatus;

    if (status !== "NOT_STARTED" || !dashboard) {
        return status;
    }

    const orgActive = dashboard.organisation?.status?.toUpperCase() === "ACTIVE";
    const liveCount = liveOpportunityCount(dashboard.opportunityCounts);
    if (orgActive && liveCount > 0) {
        return "APPROVED";
    }

    return status;
}

export function useIssuerKybStatus() {
    const [statusData, setStatusData] = useState<KYBStatus | null>(null);
    const [loading, setLoading] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        async function fetchStatus() {
            try {
                setLoading(true);
                const [kybResult, dashboardResult] = await Promise.allSettled([
                    getIssuerKybStatus(),
                    getIssuerDashboard(),
                ]);

                if (kybResult.status === "rejected") {
                    throw kybResult.reason;
                }

                const response = kybResult.value;
                const dashboard =
                    dashboardResult.status === "fulfilled" ? dashboardResult.value : null;

                const effectiveStatus = resolveEffectiveKybStatus(response, dashboard);

                const formattedStatus: KYBStatus = {
                    title: "KYB Status",
                    description: getDescription(effectiveStatus, response.rejectionReason),
                    statusLabel: getStatusLabel(effectiveStatus),
                    statusTone: getStatusTone(effectiveStatus),
                };

                setStatusData(formattedStatus);
                setError(null);
            } catch (err) {
                console.error("Failed to fetch KYB status:", err);
                setError("Failed to load KYB status");
            } finally {
                setLoading(false);
            }
        }

        fetchStatus();
    }, []);

    return { statusData, loading, error };
}

function getStatusLabel(status: KybUiStatus): string {
    switch (status) {
        case "APPROVED": return "KYB Approved";
        case "PENDING": return "Under Review";
        case "REJECTED": return "Rejected";
        case "NOT_STARTED": return "Not Started";
        default: return "Unknown";
    }
}

function getStatusTone(status: KybUiStatus): StatusTone {
    switch (status) {
        case "APPROVED": return "success";
        case "PENDING": return "warning";
        case "REJECTED": return "error";
        case "NOT_STARTED": return "info";
        default: return "info";
    }
}

function getDescription(status: KybUiStatus, reason?: string): string {
    switch (status) {
        case "APPROVED": return "Your Business verification is complete.";
        case "PENDING": return "Your submission is being reviewed. You'll be notified once a decision is made.";
        case "REJECTED": return `Your verification was rejected. ${reason ? `Reason: ${reason}` : ""}`;
        case "NOT_STARTED": return "Please complete your Business verification to start.";
        default: return "Status of your business verification.";
    }
}
