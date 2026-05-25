import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { SearchInputProps } from "@/types/components";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

export function SearchInput({
    className,
    placeholder = "Search",
    iconSize = 18,
    value,
    onChange,
    onSubmit,
    submitLabel = "Submit search",
}: SearchInputProps) {
    return (
        <div className={cn("relative w-full", className)}>
            {onSubmit ? (
                <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={submitLabel}
                    onClick={onSubmit}
                    className="absolute left-1.5 top-1/2 z-10 h-7 w-7 -translate-y-1/2 rounded-md text-txt-muted hover:text-white"
                >
                    <Search size={iconSize} />
                </Button>
            ) : (
                <Search
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-txt-muted"
                    size={iconSize}
                />
            )}
            <Input
                type="text"
                placeholder={placeholder}
                value={value}
                onChange={(e) => onChange?.(e.target.value)}
                className="h-10 pl-10 pr-4 bg-surface border border-border-subtle rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-primary transition-all placeholder:text-txt-placeholder"
            />
        </div>
    );
}
