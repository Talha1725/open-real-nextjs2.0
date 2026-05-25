import { ReactNode } from "react";

interface InfoCardProps {
  title: string;
  children: ReactNode;
}

export function OpportunityInfoCard({ title, children }: InfoCardProps) {
  return (
    <div className="rounded-2xl border border-border-subtle bg-card p-5 h-fit">
      <h3 className="text-sm font-semibold text-white mb-5">{title}</h3>
      {children}
    </div>
  );
}
