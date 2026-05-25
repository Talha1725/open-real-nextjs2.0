import { StatusPill, STATUS_PILL_TONE_CLASSES } from "@/components/common/status-pill";
import { cn } from "@/lib/utils";
import type { VerticalStatusTimelineProps } from "@/types/components";

export function VerticalStatusTimeline({
    title,
    items,
    className,
    emptyMessage = "No timeline activity yet.",
}: VerticalStatusTimelineProps) {
    return (
        <div className={cn("rounded-2xl border border-border-subtle bg-card p-6", className)}>
            <h2 className="text-white font-semibold mb-4 tracking-widest text-sm uppercase">{title}</h2>
            {items.length === 0 ? (
                <p className="text-sm text-txt-muted">{emptyMessage}</p>
            ) : (
                <div className="relative space-y-5 before:absolute before:inset-y-0 before:left-2.5 before:w-px before:bg-border-subtle">
                    {items.map((item) => (
                        <div key={item.id} className="relative pl-10">
                            <div
                                className={cn(
                                    "absolute left-0 top-1.5 w-5 h-5 rounded-full border-2 border-card z-10 bg-current",
                                    STATUS_PILL_TONE_CLASSES[item.tone].text
                                )}
                            />
                            <div className="flex flex-col md:flex-row md:items-center gap-2 md:gap-4">
                                <StatusPill label={item.label} tone={item.tone} />
                                <span className="text-[11px] text-txt-muted font-medium">{item.timestamp}</span>
                            </div>
                            {item.note ? (
                                <p className="text-[13px] text-txt-muted mt-2 leading-relaxed italic">
                                    {item.note}
                                </p>
                            ) : null}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
