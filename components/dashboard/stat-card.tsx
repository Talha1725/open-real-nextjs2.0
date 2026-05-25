import { Info } from "lucide-react";
import { Tooltip } from "@heroui/react";
import { Card, CardContent } from "@/components/ui/card";
import { StatCardProps } from "@/types/overview";
import { cn } from "@/lib/utils";

export function StatCard({
    title,
    value,
    subtitle,
    subtitleTrend,
    tooltip,
    trendIndex,
    showInfoIcon,
    hideTrend,
    cardClassName,
    valueClassName,
    titleClassName,
    contentClassName,
    action,
}: StatCardProps) {
    const shouldShowInfoIcon = showInfoIcon ?? Boolean(tooltip);
    const hasValue = typeof value === "string" && value.trim().length > 0;
    const shouldRenderValue = hasValue && value !== "--";
    const subtitleMatch = subtitle?.match(/^([+-]\d+(?:\.\d+)?%?)(.*)$/);
    const deltaValue = subtitleMatch?.[1];
    const deltaLabel = subtitleMatch?.[2]?.trim();
    void trendIndex;
    void hideTrend;

    const deltaClassName =
        subtitleTrend === "negative"
            ? "text-[#F04646]"
            : subtitleTrend === "positive"
                ? "text-[#22C55E]"
                    : deltaValue?.startsWith("-")
                    ? "text-error-base"
                    : "text-success-base";

    return (
        <Card
            className={cn(
                "group overflow-hidden py-2 rounded-[14px] border border-border-subtle bg-surface transition-all",
                cardClassName,
            )}
        >
            <CardContent className={cn("flex min-h-[96px] flex-col justify-between gap-5 px-4 py-3", contentClassName)}>
                <div className="flex items-start justify-between gap-3">
                    <div className={cn("text-[12px] font-medium leading-5 text-txt-light-grey", titleClassName)}>
                        {title}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                        {shouldShowInfoIcon ? (
                            tooltip ? (
                                <Tooltip
                                    content={
                                        <div className="max-w-[240px] bg-card-tertiary border border-border-subtle rounded-lg px-3 py-2 text-sm leading-5 text-white">
                                            {tooltip}
                                        </div>
                                    }
                                >
                                    <button
                                        type="button"
                                        className="flex h-5 w-5 text-xl items-center justify-center rounded-full text-txt-light-grey transition-colors hover:text-white"
                                        aria-label={`More information about ${title}`}
                                    >
                                        <Info size={16} />
                                    </button>
                                </Tooltip>
                            ) : (
                                <span className="flex h-5 w-5 items-center justify-center rounded-full border border-border-subtle text-txt-light-grey">
                                    <Info size={10} />
                                </span>
                            )
                        ) : null}
                    </div>
                </div>

                <div className="flex flex-col gap-1">
                    {shouldRenderValue ? (
                        <div className={cn("text-xl font-semibold leading-none tracking-[-0.03em] text-white", valueClassName)}>
                            {value}
                        </div>
                    ) : null}
                    {subtitle ? (
                        deltaValue ? (
                            <div className="flex items-center gap-1.5 text-[12px] font-normal leading-4">
                                <span className={cn("font-medium", deltaClassName)}>{deltaValue}</span>
                                {deltaLabel ? (
                                    <span className="text-txt-muted">{deltaLabel}</span>
                                ) : null}
                            </div>
                        ) : (
                            <p className="text-[12px] font-normal leading-4 text-txt-muted">{subtitle}</p>
                        )
                    ) : null}
                    {action && (
                        <div className="pt-1.5">
                            {action}
                        </div>
                    )}
                </div>
            </CardContent>
        </Card>
    );
}
