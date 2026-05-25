import { cn } from "@/lib/utils";
import { TabGroupProps } from "@/types/components";

export function TabGroup({ options, value, onChange, className }: TabGroupProps) {
    const normalizedOptions = options.map(opt =>
        typeof opt === 'string' ? { label: opt, value: opt } : opt
    );

    return (
        <div className={cn("flex bg-input-bg rounded-[14px] p-1.5 border border-border-subtle", className)}>
            {normalizedOptions.map((opt) => (
                <button
                    key={opt.value}
                    onClick={() => onChange(opt.value)}
                    className={cn(
                        "px-5 py-2 text-sm font-bold rounded-[10px] transition-all duration-200",
                        value === opt.value
                            ? "bg-primary-base/15 text-foreground border border-primary-base shadow-sm"
                            : "text-txt-muted hover:text-foreground border border-transparent"
                    )}
                >
                    {opt.label}
                </button>
            ))}
        </div>
    );
}
