import { TenantLogo } from "./tenant-logo";

interface AuthHeaderProps {
    title: string;
    subtitle?: string;
}

export function AuthHeader({ title, subtitle }: AuthHeaderProps) {
    return (
        <div className="flex flex-col gap-2 mb-8">
            <h1 className="text-[24px] font-bold text-white tracking-tight">
                {title}
            </h1>
            {subtitle && (
                <p className="text-[14px] text-txt-muted leading-relaxed">
                    {subtitle}
                </p>
            )}
        </div>
    );
}
