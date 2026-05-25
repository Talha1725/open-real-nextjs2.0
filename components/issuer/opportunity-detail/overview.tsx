import { StatusPill } from "@/components/common/status-pill";

interface OpportunityOverviewProps {
  statusLabel: string;
  title: string;
  submittedBy: string;
  targetReturns: string;
}

export function OpportunityOverview({
  statusLabel,
  title,
  submittedBy,
  targetReturns,
}: OpportunityOverviewProps) {
  return (
    <div className="flex flex-col sm:flex-row gap-4">
      <section className="rounded-2xl border border-border-subtle p-5 flex flex-col gap-2 flex-1">
        <StatusPill label={statusLabel} tone="warning" />
        <h2 className="text-base font-semibold text-white">{title}</h2>
        <p className="text-xs text-white/60">{submittedBy}</p>
      </section>

      <div className="rounded-2xl bg-white/5 p-5 sm:w-[254px] flex-col flex justify-between gap-2">
        <div>
          <p className="text-xs text-white font-semibold">Target Returns %</p>
          <p className="text-xs text-white mb-2">(Not Guaranteed)</p>
        </div>
        <p className="text-xl font-semibold text-white mt-auto">{targetReturns}</p>
      </div>
    </div>
  );
}
