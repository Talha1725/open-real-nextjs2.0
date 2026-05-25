import { Clock } from "lucide-react";
import { PageHeader } from "@/components/dashboard/page-header";
import { BackLinkButton } from "@/components/dashboard/back-link-button";
import { useState } from "react";
import { PriorityRightsModal } from "@/components/issuer/priority-rights-modal";
import { StatusPill } from "@/components/common/status-pill";
import { StatusTone } from "@/types/status-pill";
import type { NoticeRowProps, PriorityRightsViewProps } from "@/types/components";

function timeRemainingLabel(expiresAtIso?: string | null): string | undefined {
    if (!expiresAtIso) return undefined;
    const d = new Date(expiresAtIso);
    if (Number.isNaN(d.getTime())) return undefined;
    const diffMs = d.getTime() - Date.now();
    const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
    if (diffDays <= 0) return "Expired";
    if (diffDays === 1) return "1 day remaining";
    return `${diffDays} days remaining`;
}

function noticeTone(status?: string | null): StatusTone {
    const s = String(status || "").toUpperCase();
    if (s.includes("EXPIRE") || s.includes("EXPIRING")) return "error";
    if (s.includes("ACTIVE") || s.includes("OPEN")) return "info";
    if (s.includes("PARTICIPAT") || s.includes("ACCEPT")) return "success";
    if (s.includes("DECLIN") || s.includes("WAIVE")) return "neutral";
    return "info";
}

function formatMoney(amount: string | number | null | undefined, currency?: string | null): string | null {
    if (amount == null || amount === "") return null;
    const n = Number(amount);
    if (!Number.isFinite(n)) return `${amount} ${currency || ""}`.trim();
    try {
        return new Intl.NumberFormat(undefined, {
            style: "currency",
            currency: currency && currency.length === 3 ? currency : "USD",
            maximumFractionDigits: 2,
        }).format(n);
    } catch {
        return `${n} ${currency || ""}`.trim();
    }
}

function NoticeRow({ title, details, status, tone, timeRemaining, onClick }: NoticeRowProps) {
    return (
        <div
            onClick={onClick}
            className="flex flex-col md:flex-row md:items-center justify-between p-6 rounded-2xl border border-white/10 bg-transparent lg:hover:bg-white/5 cursor-pointer transition-colors gap-4"
        >
            <div className="flex flex-col gap-1.5">
                <span className="text-[16px] font-bold text-white">{title}</span>
                <span className="text-[13px] text-white/50">{details}</span>
            </div>
            <div className="flex items-center gap-3">
                <StatusPill label={status} tone={tone} />
                {timeRemaining && (
                    <div className="flex items-center gap-2 px-4 py-1.5 rounded-full border border-white/10 bg-white/5 text-white/60 text-[12px] font-medium">
                        <Clock className="w-3.5 h-3.5" /> {timeRemaining}
                    </div>
                )}
            </div>
        </div>
    );
}

export function PriorityRightsView({
    onBack,
    notices,
    assetTitle,
    pricePerShare,
    currency,
    caseQuantity,
    rofrWindowDays,
}: PriorityRightsViewProps) {
    const [selectedNoticeId, setSelectedNoticeId] = useState<string | null>(null);

    const selectedNotice = selectedNoticeId
        ? notices.find((n) => n.id === selectedNoticeId) ?? null
        : null;

    const rows = notices.map((n) => {
        const title = n.holder?.fullName?.trim()
            ? `${n.holder.fullName}`
            : "Shareholder notice";
        const priceLabel =
            pricePerShare != null
                ? `${formatMoney(pricePerShare, currency) || String(pricePerShare)}/share`
                : null;
        const qty = n.unitsRequested ?? n.quantity ?? caseQuantity;
        const details = [
            assetTitle ? String(assetTitle) : null,
            priceLabel,
            qty != null ? `${qty} units` : null,
        ]
            .filter(Boolean)
            .join(" • ");
        const status = n.status ? String(n.status) : "—";
        return {
            id: n.id,
            title,
            details,
            status,
            tone: noticeTone(n.status),
            timeRemaining: timeRemainingLabel(n.expiresAt),
        };
    });

    return (
        <div className="px-4 md:px-8 pt-4 md:pt-12 w-full flex flex-col h-full gap-8 mb-12">
            <div className="flex flex-col gap-6">
                <div onClick={(e) => { e.preventDefault(); onBack(); }} className="cursor-pointer">
                    <BackLinkButton href="#" label="Back to Transfer Overview" />
                </div>

                <PageHeader
                    title="Priority Rights"
                    description="Review and act on your shareholder priority rights notices."
                />
            </div>

            <div className="flex flex-col gap-4">
                {rows.length ? (
                    rows.map((notice) => (
                        <NoticeRow
                            key={notice.id}
                            title={notice.title}
                            details={notice.details}
                            status={notice.status}
                            tone={notice.tone}
                            timeRemaining={notice.timeRemaining}
                            onClick={() => setSelectedNoticeId(notice.id)}
                        />
                    ))
                ) : (
                    <div className="rounded-2xl border border-white/10 bg-transparent p-6 text-sm text-white/60">
                        No priority notices were returned for this case yet.
                    </div>
                )}
            </div>

            <PriorityRightsModal
                open={!!selectedNoticeId}
                onClose={() => setSelectedNoticeId(null)}
                notice={
                    selectedNotice
                        ? {
                              title: selectedNotice.holder?.fullName
                                  ? `${selectedNotice.holder.fullName}`
                                  : "Shareholder notice",
                              status: selectedNotice.status ?? undefined,
                              tone: noticeTone(selectedNotice.status),
                              details: assetTitle ? String(assetTitle) : undefined,
                              expiresAt: selectedNotice.expiresAt ?? undefined,
                              unitsRequested: selectedNotice.unitsRequested ?? selectedNotice.quantity ?? undefined,
                              caseQuantity,
                              proposedPrice: pricePerShare ?? undefined,
                              currency: currency ?? undefined,
                              assetTitle: assetTitle ?? undefined,
                              rofrWindowDays: rofrWindowDays ?? undefined,
                          }
                        : null
                }
            />
        </div>
    );
}
