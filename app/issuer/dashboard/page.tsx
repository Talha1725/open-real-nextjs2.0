import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { Footer } from "@/components/dashboard/footer";
import { KYBStatusCard } from "@/components/issuer/kyb-status-card";
import { RecentOpportunities } from "@/components/issuer/recent-opportunities";

export default function page() {
  return (
    <DashboardLayout>
      <div className="px-4 md:px-8 pt-4 md:pt-12 w-full flex flex-col h-full">
        <div className="flex min-w-0 flex-col gap-6 md:gap-8">
          <KYBStatusCard />
          <RecentOpportunities />
        </div>
      </div>
    </DashboardLayout>
  );
}
