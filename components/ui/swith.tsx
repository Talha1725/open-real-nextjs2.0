import { cn } from "@/lib/utils";
import { SwithProps } from "@/types/components";

export function Swith({ checked = false, disabled = false, className, onCheckedChange }: SwithProps) {
    return (
        <button
            type="button"
            role="switch"
            aria-checked={checked}
            disabled={disabled}
            onClick={() => onCheckedChange?.(!checked)}
            className={cn(
                "relative inline-flex h-6 w-11 items-center rounded-full border transition-colors",
                checked ? "bg-primary-base border-primary-base/30" : "bg-white/10 border-border-subtle",
                className,
            )}
        >
            <span
                className={cn(
                    "inline-block h-5 w-5 rounded-full bg-white transition-transform",
                    checked ? "translate-x-5" : "translate-x-0.5",
                )}
            />
        </button>
    );
}
