"use client";

import { cn } from "@/lib/utils";

type Props = {
    className?: string;
};

const STEPS = [
    "Accept invitation",
    "Complete verification (if required)",
    "Compliance review begins",
    "Complete custody verification",
    "Register update",
    "Access transfer documents",
    "Transfer completion after approval",
] as const;

export function TransferProcessCard({ className }: Props) {
    return (
        <div className={cn("rounded-2xl border border-border-subtle bg-card p-6", className)}>
            <h3 className="text-sm font-bold text-white uppercase tracking-widest mb-4">Transfer Process</h3>
            <ol className="flex flex-col gap-2">
                {STEPS.map((step, idx) => (
                    <li key={step} className="flex items-start gap-3">
                        <div className="mt-0.5 h-5 w-5 rounded-full border border-white/15 bg-white/5 flex items-center justify-center text-[11px] font-bold text-white/70 shrink-0">
                            {idx + 1}
                        </div>
                        <div className="text-sm text-white/75 leading-relaxed">{step}</div>
                    </li>
                ))}
            </ol>
        </div>
    );
}

