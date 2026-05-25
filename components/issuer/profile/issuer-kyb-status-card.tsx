import { Shield } from "lucide-react";
import { StatusPill } from "@/components/common/status-pill";
import { StatusTone } from "@/types/status-pill";

interface IssuerKybStatusCardProps {
  statusLabel?: string;
  tone?: StatusTone;
}

export function IssuerKybStatusCard({
  statusLabel = "KYB Approved",
  tone = "success",
}: IssuerKybStatusCardProps) {
  return (
    <section className="rounded-2xl border border-border-subtle bg-card p-4 md:p-5 flex items-center gap-3">
      <div className="w-9 h-9 rounded-xl border border-border-subtle bg-input-bg flex items-center justify-center">
        <Shield size={16} className="text-white/70" />
      </div>
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-2">
          <p className="text-sm font-semibold text-white">KYB Status</p>
          <StatusPill label={statusLabel} tone={tone} />
        </div>
        <p className="text-xs text-white/60">Your Business verification</p>
      </div>
    </section>
  );
}
