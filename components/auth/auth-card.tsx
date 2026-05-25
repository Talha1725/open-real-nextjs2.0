import { cn } from "@/lib/utils";
import { AuthCardProps } from "@/types/components";

export function AuthCard({ children, className, insideClassName }: AuthCardProps) {
    return (
        <div className={cn("w-full max-w-[569px] mx-auto", className)}>
            <div
                className={cn("relative rounded-[20px] overflow-hidden p-6 sm:p-8 bg-card border border-border-subtle", insideClassName)}
            >
                {children}
            </div>
        </div>
    );
}
