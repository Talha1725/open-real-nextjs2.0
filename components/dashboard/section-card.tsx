import { SectionCardProps } from "@/types/overview";

export function SectionCard({ title, children, className = "" }: SectionCardProps) {
    return (
        <div className={`rounded-2xl border border-border-subtle bg-card/30 p-5 flex flex-col gap-3 ${className}`}>
            {title && <h2 className="text-base font-semibold text-white">{title}</h2>}
            {children}
        </div>
    );
}
