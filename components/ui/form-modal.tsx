"use client";

import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { FormModalProps } from "@/types/components";

export function FormModal({
    open,
    title,
    description,
    onClose,
    children,
    footer,
    contentClassName,
}: FormModalProps) {
    if (!open) return null;

    return (
        <div
            className="fixed inset-0 z-[120] bg-black/60 backdrop-blur-[1px] flex items-center justify-center p-4"
            onClick={onClose}
            role="presentation"
        >
            <div
                className={cn(
                    "w-full max-w-[560px] max-h-[calc(100vh-2rem)] rounded-2xl border border-border-subtle bg-card p-5 md:p-6 shadow-2xl flex flex-col gap-4",
                    contentClassName,
                )}
                onClick={(event) => event.stopPropagation()}
                role="dialog"
                aria-modal="true"
                aria-label={title}
            >
                <div className="flex items-start justify-between gap-4">
                    <div>
                        <h2 className="text-xl md:text-2xl font-bold text-white">{title}</h2>
                        {description ? (
                            <p className="text-sm text-txt-muted mt-1">{description}</p>
                        ) : null}
                    </div>
                    <Button
                        type="button"
                        onClick={onClose}
                        variant="ghost"
                        size="icon"
                        className="w-9 h-9 bg-white/5 hover:bg-white/10"
                    >
                        <X size={18} />
                    </Button>
                </div>

                <div className="flex flex-col gap-3 flex-1 min-h-0 overflow-y-auto">{children}</div>

                {footer ? (
                    <div className="flex items-center justify-end gap-3 pt-2">{footer}</div>
                ) : null}
            </div>
        </div>
    );
}
