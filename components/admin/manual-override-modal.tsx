"use client";

import { useState } from "react";
import { FormModal } from "@/components/ui/form-modal";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";

/** For non-escalated cases, values are recorded via POST /escalate until a dedicated override API exists. */
export const MANUAL_OVERRIDE_ACTION_OPTIONS = [
    { value: "APPROVE", label: "Approve Case" },
    { value: "REJECT", label: "Reject Case" },
    { value: "REQUEST_INFO", label: "Request Information" },
    { value: "REOPEN", label: "Reopen Case" },
    { value: "MOVE_TO_REVIEW", label: "Move to Review" },
] as const;

export function ManualOverrideModal({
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
    /** True while the override / resolve request is in flight */
    isSubmitting?: boolean;
}) {
    const [action, setAction] = useState("");
    const [reason, setReason] = useState("");

    const handleConfirm = () => {
        onConfirm(action, reason);
        // Reset state for next use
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
            title="Manual Override"
            description={`Override the current workflow for ${caseReference}. A reason is required. For escalated cases, this submits a resolve request when the backend supports it; otherwise operations must add a dedicated API route.`}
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
                        disabled={!action || !reason.trim() || isSubmitting}
                        loading={isSubmitting}
                        className="rounded-xl px-7"
                    >
                        Confirm Override
                    </Button>
                </>
            }
        >
            <div className="flex flex-col gap-4 py-2">
                <Select
                    label="Override Action"
                    required
                    options={[...MANUAL_OVERRIDE_ACTION_OPTIONS]}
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
                        placeholder="Type here"
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                    />
                </div>
            </div>
        </FormModal>
    );
}
