import { StatusPill } from "@/components/common/status-pill";
import { IssuerOpportunityTimelineItem } from "@/types/issuer-opportunity-detail";

interface OpportunityHeaderTimelineProps {
  title: string;
  subtitle: string;
  timeline: IssuerOpportunityTimelineItem[];
}

export function OpportunityHeaderTimeline({ title, subtitle, timeline }: OpportunityHeaderTimelineProps) {
  return (
    <section className="flex flex-col md:flex-row gap-4">
      <div className="rounded-2xl border border-border-subtle p-5 flex flex-col gap-3 flex-1">
        <h1 className="text-2xl font-semibold text-white">{title}</h1>
        <p className="text-sm text-white/80">{subtitle}</p>
      </div>

      <div className="rounded-2xl border border-border-subtle p-4 md:p-5 relative overflow-hidden lg:w-[523px]">
        <div className="absolute left-1/2 -translate-x-1/2 w-[73%] md:w-[70%] mx-auto top-3 border-t border-primary-base/30 sm:block hidden" />
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
          {timeline.map((step, index) => (
            <div key={step.label} className="relative flex flex-col items-center text-center gap-1">
              {index < 4 ? (
                <span className="absolute md:-top-5 -top-4 left-1/2 -translate-x-1/2 w-2 h-2 rounded-full bg-primary-base border border-white/80 sm:block hidden" />
              ) : null}
              <StatusPill label={step.label} tone={step.tone} />
              <p className="text-xs text-white mt-2">{step.date}</p>
              <p className="text-xs text-white">{step.time}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
