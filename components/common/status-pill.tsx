import { cn } from "@/lib/utils";
import { StatusPillProps, StatusTone } from "@/types/status-pill";

type StatusPillToneClasses = {
    border: string;
    text: string;
    bg: string;
};

export const STATUS_PILL_TONE_CLASSES: Record<StatusTone, StatusPillToneClasses> = {
    success: { border: "border-success-base/20", text: "text-success-base", bg: "bg-success-base/10" },
    warning: { border: "border-warning-base/20", text: "text-warning-base", bg: "bg-warning-base/10" },
    error: { border: "border-error-base/20", text: "text-error-base", bg: "bg-error-base/10" },
    info: { border: "border-info-base/20", text: "text-info-base", bg: "bg-info-base/10" },
    neutral: { border: "border-white/25", text: "text-white/80", bg: "bg-white/10" },
};

export const SOLID_PILL_TONE_CLASSES: Record<StatusTone, StatusPillToneClasses> = {
    success: { border: "border-success-base", text: "text-black", bg: "bg-success-base" },
    warning: { border: "border-warning-base", text: "text-black", bg: "bg-warning-base" },
    error: { border: "border-error-base", text: "text-white", bg: "bg-error-base" },
    info: { border: "border-info-base", text: "text-white", bg: "bg-info-base" },
    neutral: { border: "border-white", text: "text-black", bg: "bg-white" },
};

const requestedChangesTone: StatusPillToneClasses = {
    border: "border-white/20",
    text: "text-white",
    bg: "bg-white/10",
};

export function StatusPill({ label, tone = "info", variant = "subtle" }: StatusPillProps) {
    const normalizedLabel = label.trim().toLowerCase();
    const isRequestedChanges = normalizedLabel === "requested changes" || normalizedLabel === "request changes";
    const isRejected = normalizedLabel === "rejected";
    
    // Determine tone classes based on variant
    const toneClasses = variant === "solid" ? SOLID_PILL_TONE_CLASSES : STATUS_PILL_TONE_CLASSES;
    
    const colors = isRequestedChanges 
        ? requestedChangesTone 
        : isRejected 
            ? toneClasses.error 
            : toneClasses[tone];

    return (
        <span
            className={cn(
                "inline-flex shrink-0 items-center px-3 py-1 rounded-[8px] w-fit max-w-none whitespace-nowrap text-xs font-semibold border",
                colors.border,
                colors.text,
                colors.bg
            )}
        >
            {label}
        </span>
    );
}
