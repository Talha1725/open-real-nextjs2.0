import { cn } from "@/lib/utils";
import type { AcknowledgementsSectionProps } from "@/types/components";

export function AcknowledgementsSection({
    title = "Required Acknowledgements",
    items,
    onToggle,
    className,
    itemClassName,
}: AcknowledgementsSectionProps) {
    return (
        <div className={cn("flex flex-col gap-2", className)}>
            <p className="text-sm font-semibold text-white">{title}</p>
            {items.map((item) => (
                <label key={item.id} className={cn("flex items-start gap-2 text-sm text-txt-muted", itemClassName)}>
                    <input
                        type="checkbox"
                        checked={item.checked}
                        onChange={(event) => onToggle(item.id, event.target.checked)}
                        className="mt-0.5"
                    />
                    <span>{item.label}</span>
                </label>
            ))}
        </div>
    );
}
