import { Mail, MessageCircleMore, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface SupportContactCardsProps {
  supportEmail?: string;
  supportPhone?: string;
  onStartChat?: () => void;
}

export function SupportContactCards({
  supportEmail = "support@openreal.io",
  supportPhone = "",
  onStartChat,
}: SupportContactCardsProps) {
  const phoneTrimmed = supportPhone.trim();
  const isDummyPhone = phoneTrimmed.includes("0000");
  const phoneLine =
    phoneTrimmed && !isDummyPhone ? phoneTrimmed : null;

  const cardShell =
    "rounded-2xl border border-border-subtle bg-card p-4 sm:p-5 flex flex-col gap-3 sm:gap-5 min-w-0";

  return (
    <section
      className={cn(
        "grid gap-3 sm:gap-4",
        /* Mobile: two columns so Email + Phone aren’t each full viewport width; Live Chat spans both for balance */
        "grid-cols-2 lg:grid-cols-3",
      )}
    >
      <div className={cn(cardShell)}>
        <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-primary-base/15 flex items-center justify-center shrink-0">
          <Mail size={18} className="text-white/70" />
        </div>
        <div className="min-w-0">
          <p className="text-white font-semibold text-[11px] sm:text-xs leading-snug">
            Email{" "}
            <span className="text-white/50 font-medium block sm:inline sm:ml-1">
              24h response
            </span>
          </p>
          <p className="text-sm sm:text-base font-semibold text-white mt-1 break-all">
            {supportEmail}
          </p>
        </div>
      </div>

      <div className={cn(cardShell)}>
        <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-primary-base/15 flex items-center justify-center shrink-0">
          <Phone size={18} className="text-white/70" />
        </div>
        <div className="min-w-0">
          <p className="text-white font-semibold text-[11px] sm:text-xs leading-snug">
            Phone{" "}
            <span className="text-white/50 font-medium block sm:inline sm:ml-1">
              Mon–Fri, 9am–6pm EST
            </span>
          </p>
          {phoneLine ? (
            <a
              href={`tel:${phoneLine.replace(/\s+/g, "")}`}
              className="text-sm sm:text-base font-semibold text-white mt-1 block break-all hover:underline"
            >
              {phoneLine}
            </a>
          ) : (
            <p className="text-sm sm:text-base font-medium text-white/70 mt-1 leading-snug">
              Use email for now — a number can be added for your workspace.
            </p>
          )}
        </div>
      </div>

      <div
        className={cn(
          cardShell,
          "col-span-2 lg:col-span-1",
        )}
      >
        <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-primary-base/15 flex items-center justify-center shrink-0">
          <MessageCircleMore size={18} className="text-white/70" />
        </div>
        <div className="min-w-0">
          <p className="text-white font-semibold text-[11px] sm:text-xs leading-snug">
            Live Chat{" "}
            <span className="text-white/50 font-medium block sm:inline sm:ml-1">
              Chat with our team
            </span>
          </p>
          <Button
            type="button"
            variant="primary"
            className="rounded-lg h-9 sm:h-10 px-4 mt-2 w-full sm:w-auto text-sm"
            onClick={onStartChat}
          >
            Start Chat
          </Button>
        </div>
      </div>
    </section>
  );
}
