"use client";

import { Clock, Database, ExternalLink, FileText } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { MethodologyBarProps } from "@/types/components";


export function MethodologyBar({
  updatedAt,
  accentColor,
  className,
}: MethodologyBarProps) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-txt-muted",
        className
      )}
    >
      {updatedAt && (
        <div className="flex items-center gap-1.5">
          <Clock className="h-3.5 w-3.5 shrink-0 opacity-80" aria-hidden />
          <span>Updated: {updatedAt}</span>
        </div>
      )}

      <Link
        href="/education"
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1 text-white/50 hover:underline"
      >
        <FileText
          className="h-3.5 w-3.5 shrink-0 text-white/50 opacity-80"
          aria-hidden
        />
        Methodology
        <ExternalLink
          className="h-3.5 w-3.5 text-primary"
          style={accentColor ? { color: accentColor } : undefined}
          aria-hidden
        />
      </Link>

      <Link
        href="/legal"
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1 text-white/50 hover:underline"
      >
        <Database
          className="h-3.5 w-3.5 shrink-0 text-white/50 opacity-80"
          aria-hidden
        />
        Data sources
        <ExternalLink
          className="h-3.5 w-3.5 text-primary"
          style={accentColor ? { color: accentColor } : undefined}
          aria-hidden
        />
      </Link>
    </div>
  );
}
