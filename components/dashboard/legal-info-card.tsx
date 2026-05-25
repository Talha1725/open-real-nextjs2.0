import Image from "next/image";
import { cn } from "@/lib/utils";
import { LegalInfoCardProps } from "@/types/overview";

export function LegalInfoCard({
    icon,
    title,
    subtitle,
    children,
    className,
    contentClassName,
}: LegalInfoCardProps) {
    return (
        <div className={cn("bg-card/40 border border-border-subtle rounded-[20px] p-6 lg:p-8 flex flex-col gap-6", className)}>
            <div className="flex gap-4 items-center">
                {icon ? (
                    <Image src={icon} alt={title} width={40} height={40} className="rounded-[10px] flex-shrink-0" />
                ) : null}
                <div className="flex flex-col">
                    <h3 className="text-[16px] font-bold text-white leading-tight">{title}</h3>
                    {subtitle ? (
                        <p className="text-white/60 text-[12px] leading-tight mt-1">{subtitle}</p>
                    ) : null}
                </div>
            </div>
            <div className={cn("flex-1 text-white/70 text-[13px] leading-[1.6]", contentClassName)}>
                {children}
            </div>
        </div>
    );
}
