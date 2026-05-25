"use client";

import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { AccessDeniedState } from "@/components/dashboard/access-denied-state";
import { FormModal } from "@/components/ui/form-modal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { SupportContactCards } from "@/components/issuer/support/support-contact-cards";
import { SupportFaqCard } from "@/components/issuer/support/support-faq-card";
import { SupportHeader } from "@/components/issuer/support/support-header";
import { SupportMessageForm } from "@/components/issuer/support/support-message-form";
import { useAuth } from "@/components/auth/auth-provider";
import { useTenantConfig } from "@/lib/hooks/use-tenant-config";
import { createSupportTicket, fetchSupportFaq } from "@/lib/api/support";
import { ApiRequestError } from "@/lib/api/auth-get";
import { FAQItem } from "@/types/faq";
import { useTenant } from "@/components/tenant/tenant-provider";
import { openSupportLiveChat } from "@/lib/utils/support-live-chat";

export default function IssuerSupportPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const config = useTenantConfig();
  const { config: tenantConfig } = useTenant();
  const [faqItems, setFaqItems] = useState<FAQItem[]>([]);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [ticketPermissionDenied, setTicketPermissionDenied] = useState(false);
  const [complaintModalOpen, setComplaintModalOpen] = useState(false);
  const [complaintSubject, setComplaintSubject] = useState("Complaint: ");
  const [complaintMessage, setComplaintMessage] = useState("Please describe your complaint in detail.");
  const [complaintError, setComplaintError] = useState<string | null>(null);
  const [complaintSubmitting, setComplaintSubmitting] = useState(false);
  const supportSectionRef = useRef<HTMLElement>(null);

  const handleStartChat = useCallback(() => {
    openSupportLiveChat({
      helpCenterUrl: tenantConfig?.support?.helpCenterUrl,
      supportEmail: config.supportEmail,
      scrollToMessageForm: () => {
        supportSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      },
      onNoChannelConfigured: (reason) => {
        toast({
          variant: "info",
          title: reason === "popup_blocked" ? "Pop-up blocked" : "Contact support",
          description:
            reason === "popup_blocked"
              ? "Allow pop-ups for this site or use the form below to reach us."
              : "Use the form below to send a message and our team will get back to you.",
        });
      },
    });
  }, [tenantConfig?.support?.helpCenterUrl, config.supportEmail, toast]);

  useEffect(() => {
    let isMounted = true;

    const loadFaq = async () => {
      try {
        const response = await fetchSupportFaq();
        if (!isMounted || response.length === 0) return;
        setFaqItems(
          response.map((item) => ({
            question: item.title,
            answer: item.body,
          })),
        );
      } catch (error) {
        console.error("Failed to load support FAQ:", error);
      }
    };

    loadFaq();

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (!user) {
      setFirstName("");
      setLastName("");
      setEmail("");
      return;
    }
    const names = (user.fullName || "").split(" ");
    setFirstName(names[0] || "");
    setLastName(names.slice(1).join(" ") || "");
    setEmail(user.email || "");
  }, [user]);

  const onSubmitMessage = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);
    setTicketPermissionDenied(false);

    if (!firstName.trim() || !lastName.trim() || !email.trim()) {
      setFormError("First name, last name, and email are required.");
      return;
    }
    if (!subject.trim() || !message.trim()) {
      setFormError("Subject and message are required.");
      return;
    }

    setSending(true);
    try {
      const contactBlock = `From: ${firstName.trim()} ${lastName.trim()} <${email.trim()}>\n\n`;
      await createSupportTicket({
        subject: subject.trim(),
        message: `${contactBlock}${message.trim()}`,
      });
      setMessage("");
      toast({
        variant: "success",
        title: "Message sent",
        description: "Your support request has been submitted.",
      });
    } catch (error) {
      console.error("Failed to submit support message:", error);
      if (error instanceof ApiRequestError && error.status === 403) {
        setTicketPermissionDenied(true);
        setFormError(null);
        return;
      }
      const description =
        error instanceof ApiRequestError
          ? error.message
          : "Unable to send your message right now.";
      setFormError(description);
      toast({
        variant: "error",
        title: "Message failed",
        description,
      });
    } finally {
      setSending(false);
    }
  };

  const onSubmitComplaint = async () => {
    if (!complaintSubject.trim() || !complaintMessage.trim()) {
      setComplaintError("Subject and message are required.");
      return;
    }

    setComplaintSubmitting(true);
    setComplaintError(null);
    setTicketPermissionDenied(false);

    try {
      await createSupportTicket({
        subject: complaintSubject.trim(),
        message: complaintMessage.trim(),
      });
      setComplaintModalOpen(false);
      setComplaintSubject("Complaint: ");
      setComplaintMessage("Please describe your complaint in detail.");
      toast({
        variant: "success",
        title: "Complaint submitted",
        description: "Your complaint has been submitted to our support team.",
      });
    } catch (error) {
      console.error("Failed to submit complaint:", error);
      if (error instanceof ApiRequestError && error.status === 403) {
        setComplaintModalOpen(false);
        setTicketPermissionDenied(true);
        return;
      }
      const description =
        error instanceof ApiRequestError
          ? error.message
          : "Unable to submit your complaint right now.";
      setComplaintError(description);
      toast({
        variant: "error",
        title: "Complaint failed",
        description,
      });
    } finally {
      setComplaintSubmitting(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="px-4 md:px-8 pt-4 md:pt-12 w-full flex flex-col h-full gap-8 mb-12">
        <SupportHeader onSubmitComplaint={() => setComplaintModalOpen(true)} />

        <SupportContactCards
          supportEmail={config.supportEmail}
          supportPhone={config.supportPhone}
          onStartChat={handleStartChat}
        />

        <section ref={supportSectionRef} className="grid grid-cols-1 xl:grid-cols-[1fr_1fr] gap-4 mb-6 scroll-mt-24 md:scroll-mt-28">
          <SupportFaqCard items={faqItems} />

          {ticketPermissionDenied ? (
            <AccessDeniedState
              title="Support Messaging Restricted"
              message="You do not have permission to submit support messages for this account."
              className="p-5 md:p-6 h-full bg-card border-border-subtle rounded-2xl"
            />
          ) : (
            <SupportMessageForm
              firstName={firstName}
              lastName={lastName}
              email={email}
              onFirstNameChange={setFirstName}
              onLastNameChange={setLastName}
              onEmailChange={setEmail}
              subject={subject}
              message={message}
              sending={sending}
              error={formError}
              onSubjectChange={setSubject}
              onMessageChange={setMessage}
              onSubmit={onSubmitMessage}
            />
          )}
        </section>
      </div>

      <FormModal
        open={complaintModalOpen}
        title="Submit a Complaint"
        description="Share the issue in detail and our team will follow up."
        onClose={() => {
          if (complaintSubmitting) return;
          setComplaintModalOpen(false);
          setComplaintError(null);
        }}
        footer={(
          <>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setComplaintModalOpen(false);
                setComplaintError(null);
              }}
              disabled={complaintSubmitting}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="primary"
              onClick={onSubmitComplaint}
              loading={complaintSubmitting}
              disabled={complaintSubmitting}
            >
              Submit Complaint
            </Button>
          </>
        )}
      >
        {complaintError ? <p className="text-sm text-error-base">{complaintError}</p> : null}
        <Input
          label="Subject"
          value={complaintSubject}
          onChange={(event) => setComplaintSubject(event.target.value)}
          placeholder="Complaint subject"
        />
        <div className="flex flex-col gap-1.5 w-full">
          <label className="text-sm font-semibold text-white">Message</label>
          <textarea
            className="w-full min-h-[120px] rounded-[10px] text-sm text-white placeholder:text-txt-placeholder focus:outline-none focus:ring-2 transition-all duration-200 border-[1.5px] border-border-input bg-input-bg hover:border-border-input-hover focus:border-border-focus focus:ring-border-focus/20 p-4 resize-none"
            placeholder="Describe your complaint..."
            value={complaintMessage}
            onChange={(event) => setComplaintMessage(event.target.value)}
          />
        </div>
      </FormModal>
    </DashboardLayout>
  );
}
