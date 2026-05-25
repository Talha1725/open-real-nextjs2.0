import { cn } from "@/lib/utils";
import type { TabNavProps } from "@/types/components";

export function TabNav<T extends string>({
    items,
    activeKey,
    onChange,
    className,
    style,
}: TabNavProps<T>) {
    return (
        <nav 
            className={cn("flex items-center justify-start gap-6 overflow-x-auto whitespace-nowrap custom-scrollbar", className)}
            style={style}
        >
            {items.map((tab) => {
                const isActive = tab.key === activeKey;
                return (
                    <button
                        key={tab.key}
                        type="button"
                        onClick={() => onChange(tab.key)}
                        className={cn(
                            "h-11 shrink-0 relative text-xs md:text-sm font-semibold transition-colors",
                            isActive ? "text-[#4796EF]" : "text-[#C5CCD7] hover:text-white",
                        )}
                    >
                        {tab.label}
                        {isActive ? (
                            <span className="absolute left-0 right-0 -bottom-px h-[2px] bg-[#4796EF]" />
                        ) : null}
                    </button>
                );
            })}
        </nav>
    );
}
