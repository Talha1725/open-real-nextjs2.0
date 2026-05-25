"use client";

import { Clock } from "lucide-react";
import { Button } from "@/components/ui/button";

interface KybUnderReviewModalProps {
    open: boolean;
    onClose: () => void;
    onGoToDashboard: () => void;
}

export function KybUnderReviewModal({ open, onClose, onGoToDashboard }: KybUnderReviewModalProps) {
    if (!open) return null;

    const handleGoToDashboard = () => {
        onGoToDashboard();
        onClose();
    };

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm"
            onClick={onClose}
        >
            <div
                className="relative w-full max-w-[532px] mx-4 rounded-[20px] bg-card shadow-[0_0_104px_0_rgba(74,127,193,0.45)] border border-white/10 px-8 py-9 text-center"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-full bg-[#E0B75A] border-3 border-[#E0B75A1A]">
                    <Clock className="h-7 w-7 text-white" />
                </div>

                <h2 className="sm:text-2xl text-xl font-semibold text-white">
                    Under review by OpenReal
                </h2>
                <p className="mt-2 text-sm text-txt-muted font-semibold sm:px-3">
                    Your submission is being reviewed. You&apos;ll be notified once a decision is made.
                </p>

                <div className="mt-7">
                    <Button
                        type="button"
                        variant="primary"
                        size="lg"
                        className="min-w-[160px]"
                        onClick={handleGoToDashboard}
                    >
                        Go to Dashboard
                    </Button>
                </div>
            </div>
        </div>
    );
}

