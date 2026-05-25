"use client";

import { useMemo, useState } from "react";
import { FormModal } from "@/components/ui/form-modal";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";

export const RESOLVE_ESCALATION_TARGET_OPTIONS = [
    { value: "MANAGER_REVIEW", label: "Move to Manager review" },
    { value: "COMPLIANCE_REVIEW", label: "Return to Compliance review" },
    { value: "DOCS_PENDING", label: "Request documents (Docs pending)" },
] as const;

export function ResolveEscalationModal({
    open,
    onClose,
    caseReference,
    onConfirm,
    isSubmitting = false,
}: {
    open: boolean;
    onClose: () => void;
    caseReference: string;
    onConfirm: (targetStatus: string, notes: string) => void;
    isSubmitting?: boolean;
}) {
    const [targetStatus, setTargetStatus] = useState<string>("");
    const [notes, setNotes] = useState("");

    const canSubmit = useMemo(
        () => Boolean(targetStatus) && notes.trim().length >= 5 && !isSubmitting,
        [targetStatus, notes, isSubmitting],
    );

    const handleConfirm = () => {
        onConfirm(targetStatus, notes);
        setTargetStatus("");
        setNotes("");
    };

    const handleClose = () => {
        setTargetStatus("");
        setNotes("");
        onClose();
    };

    return (
        <FormModal
            open={open}
            onClose={handleClose}
            title="Resolve escalation"
            description={`Move ${caseReference} out of Escalated status. Choose the state to return to and record operator notes (min 5 chars).`}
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
                        Resolve
                    </Button>
                </>
            }
        >
            <div className="flex flex-col gap-4 py-2">
                <Select
                    label="Return case to"
                    required
                    options={[...RESOLVE_ESCALATION_TARGET_OPTIONS]}
                    value={targetStatus}
                    onChange={setTargetStatus}
                    placeholder="Select"
                />
                <div className="flex flex-col gap-1.5">
                    <label className="text-sm font-semibold text-white">
                        Notes<span className="text-error-base">*</span>
                    </label>
                    <textarea
                        className="w-full min-h-[120px] rounded-[10px] bg-white/[0.02] border border-white/10 p-4 text-sm text-white placeholder:text-txt-placeholder focus:outline-none focus:border-border-focus focus:ring-1 focus:ring-border-focus/20 transition-all resize-none"
                        placeholder="Type here (min 5 characters)"
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                    />
                </div>
            </div>
        </FormModal>
    );
}

