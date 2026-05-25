import Image from "next/image";
import { cn } from "@/lib/utils";
import { document as transferDocumentIcon } from "@/public/assets/Investor-portal/trnsfer-hub";
import type { TransferActionItemProps } from "@/types/transfer-hub";

export function TransferActionItem({ title, type, status, isCompleted }: TransferActionItemProps) {
    return (
        <div className="flex items-center justify-between p-4 rounded-xl border border-border-subtle bg-card/50 hover:bg-card transition-colors">
            <div className="flex items-center gap-4">
                <Image src={transferDocumentIcon} alt="Document" width={20} height={20} className="w-8 h-8" />
                <div>
                    <div className="text-[13px] font-medium text-white">{title}</div>
                    <div className="text-[11px] text-txt-muted uppercase">{type}</div>
                </div>
            </div>
            <button
                disabled={isCompleted}
                className={cn(
                    "h-8 px-4 rounded-lg text-xs font-semibold border transition-colors",
                    isCompleted
                        ? "border-[#1D9B67]/30 bg-[#1D9B67]/10 text-[#37C98E]"
                        : "border-[#4A7FC1] text-[#A9CBF4] hover:bg-[#4A7FC1]/15"
                )}
            >
                {status}
            </button>
        </div>
    );
}
