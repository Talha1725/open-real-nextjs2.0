import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { BreadcrumbLinkProps } from "@/types/components";

export function BreadcrumbLink({ parentHref, parentLabel, currentLabel }: BreadcrumbLinkProps) {
    return (
        <nav className="flex items-center gap-3 text-sm md:text-base" aria-label="Breadcrumb">
            <Link href={parentHref} className="font-medium text-txt-muted transition-colors hover:text-white">
                {parentLabel}
            </Link>
            <ChevronRight size={22} className="shrink-0 text-white" />
            <span className="min-w-0 truncate font-medium text-primary-base">
                {currentLabel}
            </span>
        </nav>
    );
}
