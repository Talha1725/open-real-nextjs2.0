import { Button } from "@/components/ui/button";

interface SupportHeaderProps {
  onSubmitComplaint?: () => void;
}

export function SupportHeader({ onSubmitComplaint }: SupportHeaderProps) {
  return (
    <section className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
      <div>
        <h1 className="text-3xl font-semibold text-white">Support</h1>
        <p className="text-white/70 text-sm mt-1">Get help with your issuer account</p>
      </div>

      <Button
        variant="outline"
        className="rounded-xl border-primary-base text-white"
        onClick={onSubmitComplaint}
      >
        Submit a Complaint
      </Button>
    </section>
  );
}
