"use client";

import { X } from "lucide-react";
import { AcknowledgementsSection } from "@/components/dashboard/acknowledgements-section";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { InvestmentRequestModalProps } from "@/types/investor-requests";

export function InvestmentRequestModal({
    open,
    listingTitle,
    requestConfig,
    amount,
    checked,
    loadingConfig,
    requestError,
    canSubmit,
    submitting,
    onClose,
    onAmountChange,
    onToggleAcknowledgement,
    onSubmit,
}: InvestmentRequestModalProps) {
    if (!open) return null;

    return (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[1px] flex items-center justify-center p-4">
            <form
                onSubmit={onSubmit}
                className="w-full max-w-[760px] rounded-2xl border border-border-subtle bg-card p-5 md:p-6 shadow-2xl flex flex-col gap-4"
            >
                <div className="flex items-start justify-between gap-4">
                    <div>
                        <h2 className="text-2xl font-bold text-white">Investment Request</h2>
                        <p className="text-sm text-txt-muted">
                            Submit your investment request for {listingTitle}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="w-9 h-9 rounded-lg bg-white/5 hover:bg-white/10 flex items-center justify-center text-txt-muted hover:text-white transition-colors"
                    >
                        <X size={18} />
                    </button>
                </div>

                {loadingConfig ? (
                    <p className="text-sm text-txt-muted">Loading request configuration...</p>
                ) : null}
                {requestError ? (
                    <p className="text-sm text-error-base">{requestError}</p>
                ) : null}

                {requestConfig ? (
                    <>
                        <div className="flex flex-col gap-2">
                            <p className="text-sm font-semibold text-white">Investment Amount</p>
                            <p className="text-xs text-txt-muted">Enter the amount you wish to invest</p>
                            <label className="text-sm text-white">Amount ({requestConfig.currency})</label>
                            <p className="text-xs text-txt-muted">
                                Min {requestConfig.minAmount.toLocaleString()} - Max {requestConfig.maxAmount.toLocaleString()}
                            </p>
                            <Input
                                type="number"
                                min={requestConfig.minAmount}
                                max={requestConfig.maxAmount}
                                value={amount}
                                onChange={(e) => onAmountChange(e.target.value)}
                                placeholder="Type here"
                            />
                        </div>

                        <div className="flex flex-col gap-2">
                            <AcknowledgementsSection
                                title="Required Acknowledgements"
                                items={requestConfig.acknowledgements.map((ack, idx) => ({
                                    id: String(idx),
                                    label: ack,
                                    checked: Boolean(checked[idx]),
                                }))}
                                onToggle={(key, isChecked) => onToggleAcknowledgement(Number(key), isChecked)}
                            />
                        </div>

                        <div className="flex items-center justify-end gap-3 pt-2">
                            <Button type="button" variant="outline" onClick={onClose}>
                                Request Information
                            </Button>
                            <Button type="submit" disabled={!canSubmit} loading={submitting}>
                                Submit Investment Request
                            </Button>
                        </div>
                    </>
                ) : null}
            </form>
        </div>
    );
}
