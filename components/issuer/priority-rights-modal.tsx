import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { X, Clock } from "lucide-react";
import type { PriorityRightsModalProps } from "@/types/components";
import { StatusPill } from "@/components/common/status-pill";
import { SummaryItem } from "@/components/dashboard/summary-item";
import { ModalSection } from "@/components/issuer/modal-section";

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

function formatMoney(amount: string | number | null | undefined, currency?: string | null): string {
    if (amount == null || amount === "") return "—";
    const n = Number(amount);
    if (!Number.isFinite(n)) return `${amount}`;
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

function formatDeadline(iso?: string | null): string {
    if (!iso) return "—";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "—";
    return d.toISOString().slice(0, 10);
}

export function PriorityRightsModal({ open, onClose, notice }: PriorityRightsModalProps) {
    const title = notice?.title || "Priority notice";
    const status = notice?.status || "—";
    const tone = notice?.tone || "info";
    const timeRemaining = timeRemainingLabel(notice?.expiresAt ?? null);
    const unitsRaw = notice?.unitsRequested ?? notice?.caseQuantity ?? null;
    const units = unitsRaw == null || unitsRaw === "" ? "—" : String(unitsRaw);
    const pricePerShare = formatMoney(notice?.proposedPrice ?? null, notice?.currency ?? null);
    const maxTotal =
        unitsRaw != null && notice?.proposedPrice != null && Number.isFinite(Number(unitsRaw)) && Number.isFinite(Number(notice.proposedPrice))
            ? formatMoney(Number(unitsRaw) * Number(notice.proposedPrice), notice?.currency ?? null)
            : "—";
    const asset = notice?.assetTitle || notice?.details || "this opportunity";
    const windowDays = notice?.rofrWindowDays;
    return (
        <Dialog open={open} onOpenChange={(val) => !val && onClose()}>
            <DialogContent
                aria-describedby={undefined}
                className="p-0 gap-0 sm:max-w-[850px] border-border-subtle bg-card rounded-2xl overflow-hidden [&>button]:hidden shadow-lg flex flex-col max-h-[90vh]"
            >

                <div className="flex flex-col sm:flex-row sm:items-center justify-between p-6 pb-5 border-b border-border-subtle gap-4 shrink-0">
                    <div className="flex items-center gap-4">
                        <DialogTitle className="text-xl md:text-[22px] font-bold text-foreground tracking-tight">
                            {title}
                        </DialogTitle>
                        <div className="flex items-center gap-3 hidden sm:flex">
                            <StatusPill label={status} tone={tone} />
                            {timeRemaining ? (
                                <div className="flex items-center gap-2 px-4 py-1.5 rounded-full border border-border-subtle bg-input-bg text-txt-muted text-[12px] font-medium">
                                    <Clock className="w-3.5 h-3.5" /> {timeRemaining}
                                </div>
                            ) : null}
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        className="w-10 h-10 shrink-0 flex items-center justify-center bg-input-bg border border-border-subtle hover:bg-white/10 rounded-[10px] transition-all"
                    >
                        <X className="w-[18px] h-[18px] text-txt-muted" />
                    </button>
                </div>

                <div className="p-6 overflow-y-auto custom-scrollbar">
                    <div className="grid grid-cols-1 md:grid-cols-[1fr_260px] gap-6">
                        {/* LEFT COLUMN */}
                        <div className="flex flex-col gap-4 md:gap-6">
                            <ModalSection title="Overview" className="border-border-subtle bg-input-bg text-txt-secondary">
                                A transfer is in progress for <span className="font-semibold text-foreground">{asset}</span>. As an
                                eligible shareholder, you may have priority rights to respond before the issuer proceeds with a
                                third-party transfer, subject to governing documents and issuer compliance review.
                            </ModalSection>

                            <ModalSection title="Transfer Terms" className="border-border-subtle bg-input-bg text-txt-secondary">
                                <ol className="list-decimal list-outside ml-4 flex flex-col gap-2.5">
                                    <li className="pl-1">
                                        The proposed price shown on the right reflects the transfer case terms currently on file
                                        ({pricePerShare} per share).
                                    </li>
                                    <li className="pl-1">
                                        The response window is governed by issuer workflow settings
                                        {typeof windowDays === "number" ? ` (currently ${windowDays} day window)` : ""}.
                                    </li>
                                    <li className="pl-1">
                                        If you participate, follow-up steps (including verification and payment) may be required by
                                        the issuer before the transfer can complete.
                                    </li>
                                    <li className="pl-1">
                                        If you do not respond before the deadline, the issuer may treat this as a waiver for this
                                        notice, subject to policy.
                                    </li>
                                </ol>
                            </ModalSection>

                            <ModalSection title="Legal Notice" className="border-border-subtle bg-input-bg text-txt-secondary">
                                Legal language should be supplied by the issuer from the governing shareholders agreement / offering
                                documents. This screen shows operational deadlines and amounts from the transfer case record only.
                            </ModalSection>
                        </div>

                        {/* RIGHT COLUMN */}
                        <div className="flex flex-col gap-3">
                            <SummaryItem
                                label="Price per Share"
                                value={pricePerShare}
                                className="rounded-xl border-border-subtle bg-input-bg"
                            />
                            <SummaryItem label="Units" value={String(units)} className="rounded-xl border-border-subtle bg-input-bg" />
                            <SummaryItem
                                label="Deadline"
                                value={formatDeadline(notice?.expiresAt ?? null)}
                                className="rounded-xl border-border-subtle bg-input-bg"
                            />
                            <SummaryItem
                                label="Indicative max (units × price)"
                                value={maxTotal}
                                className="rounded-xl border-border-subtle bg-input-bg"
                            />
                        </div>
                    </div>
                </div>

                {/* FOOTER */}
                <div className="flex items-center justify-end gap-4 p-6 pt-5 border-t border-border-subtle bg-card shrink-0 mt-auto">
                    <Button
                        variant="outline"
                        onClick={onClose}
                        className="h-11 px-8 rounded-[10px] text-error-base bg-transparent border border-error-base/40 hover:bg-error-base/10 hover:border-error-base/60 hover:text-error-base font-bold text-[13.5px] transition-all"
                    >
                        Waive Right
                    </Button>
                    <Button variant="primary" className="h-11 px-8 rounded-[10px] font-bold text-[13.5px]">
                        Participate
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
}
