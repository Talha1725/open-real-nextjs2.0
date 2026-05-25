"use client";

import { Button } from "@/components/ui/button";
import { FormModal } from "@/components/ui/form-modal";
import type { RejectConfirmModalProps } from "@/types/admin";

export function RejectConfirmModal({
    open,
    onClose,
    title,
    description,
    reasonLabel = "Reject Reason",
    reasonPlaceholder = "Comments",
    reasonValue,
    onReasonChange,
    onConfirm,
    isLoading = false,
    confirmLabel = "Reject",
    confirmVariant = "destructive",
}: RejectConfirmModalProps) {
    return (
        <FormModal
            open={open}
            onClose={onClose}
            title={title}
            description={description}
            footer={(
                <>
                    <Button
                        type="button"
                        variant="outline"
                        onClick={onClose}
                        disabled={isLoading}
                    >
                        Cancel
                    </Button>
                    <Button
                        type="button"
                        variant={confirmVariant}
                        onClick={onConfirm}
                        loading={isLoading}
                    >
                        {confirmLabel}
                    </Button>
                </>
            )}
        >
            <div className="rounded-xl bg-card/40 p-0">
                <p className="text-xs uppercase tracking-wide text-txt-muted mb-2">{reasonLabel}</p>
                <textarea
                    value={reasonValue}
                    onChange={(event) => onReasonChange(event.target.value)}
                    placeholder={reasonPlaceholder}
                    className="w-full min-h-[92px] rounded-lg border border-white/15 bg-input-bg p-3 text-sm text-white placeholder:text-txt-muted outline-none focus:border-border-focus"
                />
            </div>
        </FormModal>
    );
}
