"use client";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Clock, Globe, Hash } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { NewsArticleModalProps } from "@/types/components";

export function NewsArticleModal({ item, isOpen, onClose }: NewsArticleModalProps) {
  if (!item) return null;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-2xl p-0 overflow-hidden bg-[var(--color-bg-card)] border-[var(--color-border-subtle)] shadow-2xl">
        <div
          className="relative h-2"
          style={{ background: `linear-gradient(to right, var(--color-primary), #a855f7, #ec4899)` }}
        />

        <div className="p-8 md:p-10 flex flex-col gap-6">
          <DialogHeader className="space-y-4">
            <div className="flex items-center gap-3">
              <span
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/[0.06] border border-white/10 text-[11px] font-semibold tracking-wider uppercase"
                style={{ color: "var(--color-primary)", borderColor: "color-mix(in srgb, var(--color-primary), transparent 80%)" }}
              >
                <Hash size={12} strokeWidth={2.5} />
                {(item.category || "News").replace(/_/g, " ")}
              </span>
              <div className="flex items-center gap-2 text-[12px] font-medium opacity-60" style={{ color: "var(--color-text-primary)" }}>
                <Globe size={14} />
                <span>{item.source ?? "OpenReal Market Portal"}</span>
              </div>
            </div>

            <DialogTitle className="text-2xl md:text-3xl font-bold leading-tight" style={{ color: "var(--color-text-primary)" }}>
              {item.title}
            </DialogTitle>

            <div className="flex items-center gap-4 text-[13px] border-y py-3" style={{ color: "var(--color-text-muted)", borderColor: "var(--color-border-subtle)" }}>
              <div className="flex items-center gap-2">
                <Clock size={15} className="opacity-60" />
                <span>{item.time}</span>
              </div>
              <div className="w-1 h-1 rounded-full bg-current opacity-20" />
              <span>{item.readTime ?? "2 min read"}</span>
            </div>
          </DialogHeader>

          <div className="flex flex-col gap-4">
            <DialogDescription className="text-base md:text-lg leading-relaxed font-normal" style={{ color: "var(--color-text-secondary)" }}>
              {item.description}
            </DialogDescription>

            <div className="mt-4 p-4 rounded-xl bg-white/[0.02] border" style={{ borderColor: "var(--color-border-subtle)" }}>
              <p className="text-[12px] italic opacity-60" style={{ color: "var(--color-text-muted)" }}>
                This article is provided for educational purposes only and does not constitute financial advice.
              </p>
            </div>
          </div>

          <div className="flex items-center justify-center mt-6 pt-6 border-t" style={{ borderColor: "var(--color-border-subtle)" }}>
            <Button
              variant="outline"
              onClick={onClose}
              className="rounded-xl border-[var(--color-border-subtle)] hover:bg-white/5 text-[var(--color-text-secondary)] min-w-[120px]"
            >
              Close
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
