import { TagBadgeProps, TagListProps } from "@/types/overview";

export function TagBadge({ label, className = "" }: TagBadgeProps) {
    return (
        <span
            className={`px-2.5 py-1 bg-white/5 border border-border-subtle rounded-md text-[10px] font-semibold text-txt-muted uppercase whitespace-nowrap ${className}`}
        >
            {label}
        </span>
    );
}


export function TagList({ tags, className = "" }: TagListProps) {
    return (
        <div className={`flex flex-wrap gap-2 ${className}`}>
            {tags.map((tag) => (
                <TagBadge key={tag} label={tag} />
            ))}
        </div>
    );
}
