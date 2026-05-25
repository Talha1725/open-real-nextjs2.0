import Image from "next/image";
import { document as transferDocumentIcon } from "@/public/assets/Investor-portal/trnsfer-hub";
import type { TransferDocumentCardProps } from "@/types/transfer-hub";

export function TransferDocumentCard({ title, type, status }: TransferDocumentCardProps) {
    return (
        <div className="flex items-center justify-between p-4 rounded-xl border border-border-subtle bg-card/50">
            <div className="flex items-center gap-4">
                <Image src={transferDocumentIcon} alt="Document" width={20} height={20} className="w-8 h-8" />
                <div>
                    <div className="text-[13px] font-medium text-white">{title}</div>
                    <div className="text-[11px] text-txt-muted uppercase">{type}</div>
                </div>
            </div>
            <div className="px-3 py-1 rounded-md border border-[#1D9B67]/30 bg-[#1D9B67]/10 text-[#37C98E] text-[10px] font-bold uppercase tracking-wider">
                {status}
            </div>
        </div>
    );
}
