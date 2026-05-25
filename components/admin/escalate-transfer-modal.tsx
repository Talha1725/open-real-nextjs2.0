"use client";

import { useMemo, useState } from "react";
import { FormModal } from "@/components/ui/form-modal";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";

export const ESCALATE_ACTION_OPTIONS = [
    { value: "APPROVE", label: "Approve Case" },
    { value: "REJECT", label: "Reject Case" },
    { value: "REQUEST_INFO", label: "Request Information" },
    { value: "REOPEN", label: "Reopen Case" },
    { value: "MOVE_TO_REVIEW", label: "Move to Review" },
] as const;

export function EscalateTransferModal({
    open,
    onClose,
    caseReference,
    onConfirm,
    isSubmitting = false,
}: {
    open: boolean;
    onClose: () => void;
    caseReference: string;
    onConfirm: (action: string, reason: string) => void;
    isSubmitting?: boolean;
}) {
    const [action, setAction] = useState<string>("");
    const [reason, setReason] = useState("");

    const canSubmit = useMemo(
        () => Boolean(action) && reason.trim().length >= 5 && !isSubmitting,
        [action, reason, isSubmitting],
    );

    const handleConfirm = () => {
        onConfirm(action, reason);
        setAction("");
        setReason("");
    };

    const handleClose = () => {
        setAction("");
        setReason("");
        onClose();
    };

    return (
        <FormModal
            open={open}
            onClose={handleClose}
            title="Escalate case"
            description={`Escalate ${caseReference} for compliance follow-up. A reason is required (min 5 chars).`}
            footer={
                <>
                    <Button
                        variant="outline"
                        onClick={handleClose}
                        disabled={isSubmitting}
                        className="rounded-xl px-7"
                    >
                        Cancel
                    </Button>
                    <Button
                        variant="primary"
                        onClick={handleConfirm}
                        disabled={!canSubmit}
                        loading={isSubmitting}
                        className="rounded-xl px-7"
                    >
                        Escalate
                    </Button>
                </>
            }
        >
            <div className="flex flex-col gap-4 py-2">
                <Select
                    label="Override Action"
                    required
                    options={[...ESCALATE_ACTION_OPTIONS]}
                    value={action}
                    onChange={setAction}
                    placeholder="Select"
                />
                <div className="flex flex-col gap-1.5">
                    <label className="text-sm font-semibold text-white">
                        Reason<span className="text-error-base">*</span>
                    </label>
                    <textarea
                        className="w-full min-h-[120px] rounded-[10px] bg-white/[0.02] border border-white/10 p-4 text-sm text-white placeholder:text-txt-placeholder focus:outline-none focus:border-border-focus focus:ring-1 focus:ring-border-focus/20 transition-all resize-none"
                        placeholder="Type here (min 5 characters)"
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                    />
                </div>
            </div>
        </FormModal>
    );
}

