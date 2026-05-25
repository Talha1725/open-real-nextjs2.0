"use client";

import Image from "next/image";
import { ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { instantSupport } from "@/public/assets/Investor-portal/portfolio";
import type { SupportBannerProps } from "@/types/components";

export function SupportBanner({
    title = "Need Help?",
    description = "Our investor relations team is here to assist you with any questions about this holding.",
    buttonLabel = "Speak with our team",
    onAction,
}: SupportBannerProps) {
    return (
        <div className="rounded-xl border border-border-subtle bg-card/30 p-5 md:p-6 flex flex-col sm:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-4 text-center sm:text-left">
                <div className="flex items-center justify-center shrink-0 hidden sm:flex">
                    <Image
                        src={instantSupport}
                        alt="Instant support"
                        width={40}
                        height={40}
                        className="w-[40px] h-[40px] object-contain"
                    />
                </div>
                <div className="flex flex-col gap-1">
                    <h3 className="text-[14px] font-semibold text-white">{title}</h3>
                    <p className="text-[12px] text-[#94a3b8]">{description}</p>
                </div>
            </div>
            <Button
                onClick={onAction}
                className="bg-[#4A7FC1] hover:bg-[#4A7FC1]/90 text-white rounded-lg px-5 py-2.5 h-auto text-sm font-medium flex items-center justify-center gap-2 shrink-0 w-full sm:w-auto"
            >
                <ExternalLink size={16} />
                {buttonLabel}
            </Button>
        </div>
    );
}
