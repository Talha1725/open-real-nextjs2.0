import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { BackLinkButtonProps } from "@/types/components";

export function BackLinkButton({ href, label }: BackLinkButtonProps) {
    return (
        <div className="flex items-center">
            <Link
                href={href}
                className="flex w-fit items-center gap-4 hover:opacity-80 transition-opacity"
            >
                <div className="border rounded-xl border-primary-active w-12! h-12! flex items-center justify-center shrink-0">
                    <ArrowLeft className="w-6! h-6! text-primary-active stroke-[1.5]" />
                </div>
                <span className="text-sm font-medium text-white">{label}</span>
            </Link>
        </div>
    );
}
