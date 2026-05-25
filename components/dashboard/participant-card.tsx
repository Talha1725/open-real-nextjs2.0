import React from "react";
import { Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ParticipantCardProps } from "@/types/components";

export const ParticipantCard = ({ role, name, email }: ParticipantCardProps) => (
    <div className="bg-card border border-white/10 rounded-xl p-5 flex flex-col gap-4">
        <div className="flex justify-between items-start">
            <div className="flex flex-col gap-1">
                <span className="text-[10px] text-white/40 uppercase tracking-widest font-bold">{role}</span>
                <span className="text-white font-semibold">{name || "Not Assigned"}</span>
            </div>
            {name && (
                <Button variant="ghost" size="sm" className="h-8 bg-transparent hover:bg-[#4A7FC1]/10 text-white font-semibold text-xs border border-[#4A7FC1] rounded-xl px-4">
                    Contact
                </Button>
            )}
        </div>
        {name && (
            <div className="flex items-center gap-3">
                <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-success-base/10 border border-success-base/20 text-success-base text-[10px] font-bold">
                    <Shield className="w-3 h-3" />
                    VERIFIED
                </div>
                <span className="text-white/30 text-[10px] font-medium uppercase">{email || "verified investor"}</span>
            </div>
        )}
    </div>
);
