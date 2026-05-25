import { FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { WelcomeCtaProps } from "@/types/components";

export function WelcomeCta({
    onStartVerification,
    isStartingVerification = false,
    ctaLabel = "Start Verification",
}: WelcomeCtaProps) {
    return (
        <div className="bg-card border border-border-subtle rounded-2xl md:rounded-3xl p-6 md:p-12 flex flex-col items-center justify-center text-center gap-5 md:gap-8 min-h-[220px] md:min-h-[400px]">
            <div className="w-10 h-10 md:w-16 md:h-16 rounded-xl md:rounded-2xl bg-white/5 flex items-center justify-center text-txt-muted border border-white/10 shadow-inner">
                <FileText size={20} className="md:w-8 md:h-8" />
            </div>

            <div className="flex flex-col gap-3 md:gap-4 max-w-xl">
                <h2 className="text-white text-[30px] md:text-4xl font-bold tracking-tight leading-[1.2]">
                    Complete verification to access listings and terms.
                </h2>
                <p className="text-txt-muted text-[12px] md:text-lg">
                    Your portfolio is empty. Complete verification to access listings and terms.
                </p>
            </div>

            <Button
                variant="primary"
                size="lg"
                onClick={onStartVerification}
                loading={isStartingVerification}
                disabled={isStartingVerification || !onStartVerification}
                className="w-full md:w-auto h-10 md:h-12 px-6 md:px-12 text-[14px] md:text-lg font-bold shadow-2xl shadow-primary-base/30 rounded-xl"
            >
                {ctaLabel}
            </Button>
        </div>
    );
}
