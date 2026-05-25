import { cn } from "@/lib/utils";
import { ToggleSwitchProps } from "@/types/components";

export function ToggleSwitch({
    checked,
    onCheckedChange,
    label,
    disabled = false,
    className,
    buttonClassName,
    labelClassName,
}: ToggleSwitchProps) {
    const handleToggle = () => {
        if (!disabled && onCheckedChange) {
            onCheckedChange(!checked);
        }
    };

    return (
        <label
            className={cn(
                "inline-flex items-center gap-3  px-3 py-2 cursor-pointer transition-opacity",
                disabled && "opacity-50 cursor-not-allowed",
                className
            )}
        >
            {label && (
                <span className={cn("text-xs font-medium text-white", labelClassName)}>
                    {label}
                </span>
            )}
            <button
                type="button"
                role="switch"
                aria-checked={checked}
                disabled={disabled}
                onClick={handleToggle}
                className={cn(
                    "relative h-5 w-9 rounded-full transition-colors flex-shrink-0 cursor-pointer disabled:cursor-not-allowed",
                    checked ? "bg-primary-base" : "bg-white/15",
                    buttonClassName
                )}
            >
                <span
                    className={cn(
                        "absolute left-0.5 top-0.5 h-4 w-4 rounded-full bg-white shadow-sm transition-transform will-change-transform",
                        checked ? "translate-x-4" : "translate-x-0"
                    )}
                />
            </button>
        </label>
    );
}
