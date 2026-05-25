"use client";

import { StatusPill } from "../common/status-pill";
import { Shield } from "lucide-react";
import { useIssuerKybStatus } from "@/lib/hooks/use-issuer-kyb-status";

export function KYBStatusCard() {
    const { statusData, loading, error } = useIssuerKybStatus();

    if (loading) {
        return (
            <section className="w-full rounded-2xl border border-border-subtle bg-card backdrop-blur-sm p-5 md:p-6 shadow-lg shadow-black/10 animate-pulse">
                <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-xl bg-white/[0.04] flex items-center justify-center" />
                    <div className="flex flex-col gap-2 flex-1">
                        <div className="h-6 bg-white/10 rounded w-1/4" />
                        <div className="h-4 bg-white/10 rounded w-1/2" />
                    </div>
                </div>
            </section>
        );
    }

    if (error || !statusData) {
        return null;
    }

    return (
        <section className="w-full rounded-2xl border border-border-subtle bg-card backdrop-blur-sm p-5 md:p-6 shadow-lg shadow-black/10">
            <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-xl bg-white/[0.04] flex items-center justify-center">
                    <Shield className="text-white/60" />
                </div>
                <div className="flex flex-col gap-2">
                    <div className="flex items-center gap-3">
                        <p className="text-white text-lg font-semibold">{statusData.title}</p>
                        <StatusPill label={statusData.statusLabel} tone={statusData.statusTone} />
                    </div>
                    <p className="text-sm text-white/80 mt-1">{statusData.description}</p>
                </div>
            </div>
        </section>
    );
}
