import { Info } from "lucide-react";
import { InfoBannerProps } from "@/types/overview";
import { cn } from "@/lib/utils";

export function InfoBanner({
    title = "Informational only",
    message = "Not an offer. Terms available only after verification.",
    icon,
    className
}: InfoBannerProps) {
    return (
        <div className={cn("bg-glow-20 border border-primary-base rounded-[12px] p-[20px] flex items-start gap-[12px]", className)}>
            <div className="w-10 h-10 rounded-xl bg-primary-base/20 flex items-center justify-center text-primary-base flex-shrink-0">
                {icon || <Info size={18} />}
            </div>
            <div className="flex flex-col gap-1 min-w-0">
                <span className="text-sm md:text-base font-bold text-white leading-tight">{title}</span>
                <span className="text-[11px] md:text-sm text-txt-muted leading-tight">{message}</span>
            </div>
        </div>
    );
}
