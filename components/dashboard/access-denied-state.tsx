"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { SectionCard } from "@/components/dashboard/section-card";
import type { AccessDeniedStateProps } from "@/types/components";

export function AccessDeniedState({
    title = "Access Restricted",
    message = "You do not have permission to view this section.",
    ctaLabel = "Go to Home",
    ctaHref = "/home",
    className = "bg-card/30 border-border-subtle rounded-2xl",
}: AccessDeniedStateProps) {
    return (
        <SectionCard title={title} className={className}>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <p className="text-sm text-warning-base">{message}</p>
                <Button asChild variant="outline" className="text-xs px-3 py-2 rounded-lg">
                    <Link href={ctaHref}>{ctaLabel}</Link>
                </Button>
            </div>
        </SectionCard>
    );
}
