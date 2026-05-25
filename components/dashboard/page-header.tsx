import { PageHeaderProps } from "@/types/overview";

export function PageHeader({ title, description, action }: PageHeaderProps) {
    return (
        <div className="flex flex-col items-start md:flex-row md:items-start md:justify-between gap-4">
            <div className="flex flex-col gap-1">
                <h1
                    className="text-2xl md:text-[28px] font-semibold tracking-tight"
                    style={{ color: "var(--tenant-text-primary, #FFFFFF)" }}
                >
                    {title}
                </h1>
                <p
                    className="font-normal text-sm md:text-base leading-relaxed"
                    style={{ color: "var(--tenant-text-secondary, #D0D2D8)" }}
                >
                    {description}
                </p>
            </div>
            {action && (
                <div className="md:w-auto">
                    {action}
                </div>
            )}
        </div>
    );
}
