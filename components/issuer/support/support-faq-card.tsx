import { FAQList } from "@/components/common/faq-list";
import { FAQItem } from "@/types/faq";

interface SupportFaqCardProps {
  items: FAQItem[];
}

export function SupportFaqCard({ items }: SupportFaqCardProps) {
  return (
    <div className="rounded-2xl border border-border-subtle bg-card p-5 h-fit">
      <h2 className="text-2xl font-semibold text-white mb-5">Frequently Asked Questions</h2>
      {items.length > 0 ? (
        <FAQList items={items} variant="support" defaultOpenIndex={null} />
      ) : (
        <p className="text-sm text-white/70">FAQ is empty.</p>
      )}
    </div>
  );
}
