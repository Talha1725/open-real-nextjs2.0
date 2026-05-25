"use client";

import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { AccessDeniedState } from "@/components/dashboard/access-denied-state";
import { PageHeader } from "@/components/dashboard/page-header";
import { PersonalInformationCard } from "@/components/dashboard/personal-information-card";
import { StatCard } from "@/components/dashboard/stat-card";
import { Button } from "@/components/ui/button";
import { FormModal } from "@/components/ui/form-modal";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { useTenantConfig } from "@/lib/hooks/use-tenant-config";
import { createSupportTicket, fetchSupportFaq } from "@/lib/api/support";
import { supportTicketSchema } from "@/lib/validations/support";
import { useAuth } from "@/components/auth/auth-provider";
import { ChevronDown } from "lucide-react";
import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { ApiRequestError } from "@/lib/api/auth-get";
import { useTenant } from "@/components/tenant/tenant-provider";
import { openSupportLiveChat } from "@/lib/utils/support-live-chat";
import { getSupportContactCards } from "@/lib/constants/support";
import type { FAQItem } from "@/types/faq";

export default function SupportPage() {
    const { user } = useAuth();
    const { toast } = useToast();
    const config = useTenantConfig();
    const { config: tenantConfig } = useTenant();
    const [openFaq, setOpenFaq] = useState<number | null>(0);
    const [faqItems, setFaqItems] = useState<FAQItem[]>([]);
    const [firstName, setFirstName] = useState("");
    const [lastName, setLastName] = useState("");
    const [email, setEmail] = useState("");
    const [subject, setSubject] = useState("");
    const [message, setMessage] = useState("");
    const [sending, setSending] = useState(false);
    const [formError, setFormError] = useState<string | null>(null);
    const [firstNameError, setFirstNameError] = useState<string | undefined>();
    const [lastNameError, setLastNameError] = useState<string | undefined>();
    const [emailError, setEmailError] = useState<string | undefined>();
    const [ticketPermissionDenied, setTicketPermissionDenied] = useState(false);
    const [complaintModalOpen, setComplaintModalOpen] = useState(false);
    const [complaintSubject, setComplaintSubject] = useState("Complaint: ");
    const [complaintMessage, setComplaintMessage] = useState("Please describe your complaint in detail.");
    const [complaintError, setComplaintError] = useState<string | null>(null);
    const [complaintSubmitting, setComplaintSubmitting] = useState(false);
    const supportFormRef = useRef<HTMLDivElement>(null);
    const supportContactCards = getSupportContactCards(config.supportEmail, config.supportPhone);

    const handleStartChat = useCallback(() => {
        openSupportLiveChat({
            helpCenterUrl: tenantConfig?.support?.helpCenterUrl,
            supportEmail: config.supportEmail,
            scrollToMessageForm: () => {
                supportFormRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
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
        if (user) {
            const names = (user.fullName || "").split(" ");
            setFirstName(names[0] || "");
            setLastName(names.slice(1).join(" ") || "");
            setEmail(user.email || "");
        }
    }, [user]);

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

    const onSubmitMessage = async (event: FormEvent) => {
        event.preventDefault();
        setFormError(null);
        setFirstNameError(undefined);
        setLastNameError(undefined);
        setEmailError(undefined);
        setTicketPermissionDenied(false);

        const result = supportTicketSchema.safeParse({
            firstName,
            lastName,
            email,
            subject,
            message,
        });

        if (!result.success) {
            const formattedErrors = result.error.format();
            if (formattedErrors.firstName) setFirstNameError(formattedErrors.firstName._errors[0]);
            if (formattedErrors.lastName) setLastNameError(formattedErrors.lastName._errors[0]);
            if (formattedErrors.email) setEmailError(formattedErrors.email._errors[0]);
            if (formattedErrors.subject || formattedErrors.message) {
                setFormError(formattedErrors.subject?._errors[0] || formattedErrors.message?._errors[0] || null);
            }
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

    const openComplaintModal = () => {
        setComplaintError(null);
        setComplaintModalOpen(true);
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
            <div className="px-4 md:px-8 pt-4 md:pt-12 w-full flex flex-col min-h-[calc(100vh-64px)]">
                <div className="flex-1 flex flex-col gap-6 md:gap-8 pb-8 md:pb-20 w-full">
                    <PageHeader
                        title="Support"
                        description="Get help with your account and investments"
                        action={(
                            <Button
                                variant="outline"
                                size="lg"
                                onClick={openComplaintModal}
                                className="h-12 rounded-lg px-5 font-semibold text-white hover:text-white"
                                style={{
                                    borderColor: config.accentColor,
                                }}
                            >
                                Submit a Complaint
                            </Button>
                        )}
                    />

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-5">
                        {supportContactCards.map((card) => (
                            <StatCard
                                key={card.title}
                                title={card.title}
                                subtitle={card.subtitle}
                                value={card.value}
                                icon={card.icon}
                                showInfoIcon={false}
                                action={card.actionLabel ? (
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant="primary"
                                        onClick={handleStartChat}
                                    >
                                        {card.actionLabel}
                                    </Button>
                                ) : undefined}
                                cardClassName="bg-card/35 p-1 md:p-1.5 hover:bg-card/50"
                                valueClassName="text-lg md:text-xl font-bold mt-1 mb-1 truncate w-full"
                            />
                        ))}
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_1fr] gap-6 md:gap-8 mt-2">
                        <section className="rounded-2xl border border-border-subtle bg-card/35 p-5 md:p-6 h-full">
                            <h2 className="text-lg md:text-xl font-bold text-white mb-6">Frequently Asked Questions</h2>
                            {faqItems.length > 0 ? (
                                <div className="flex flex-col gap-3">
                                    {faqItems.map((faq, index) => {
                                        const isOpen = openFaq === index;
                                        return (
                                            <div
                                                key={index}
                                                className="rounded-xl border border-white/15 bg-card/65 overflow-hidden transition-all duration-200"
                                            >
                                                <button
                                                    type="button"
                                                    className="w-full flex items-center justify-between p-4 md:p-5 text-left hover:bg-card/80 transition-colors gap-4"
                                                    onClick={() => setOpenFaq(isOpen ? null : index)}
                                                >
                                                    <span className="text-sm font-medium text-white/90">{faq.question}</span>
                                                    <ChevronDown
                                                        size={18}
                                                        className={cn(
                                                            "text-white/80 transition-transform duration-200 shrink-0",
                                                            isOpen && "rotate-180"
                                                        )}
                                                    />
                                                </button>
                                                <div
                                                    className={cn(
                                                        "grid transition-all duration-200 ease-in-out bg-card/65",
                                                        isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                                                    )}
                                                >
                                                    <div className="overflow-hidden">
                                                        <div className="p-4 md:p-5 pt-4 border-t border-white/15 text-xs md:text-sm text-white/80 leading-relaxed">
                                                            {faq.answer}
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            ) : (
                                <p className="text-sm text-white/70">FAQ is empty.</p>
                            )}
                        </section>
                        {ticketPermissionDenied ? (
                            <AccessDeniedState
                                title="Support Messaging Restricted"
                                message="You do not have permission to submit support messages for this account."
                                className="p-5 md:p-6 h-full bg-card/35 border-border-subtle rounded-2xl"
                            />
                        ) : (
                            <form onSubmit={onSubmitMessage} className="h-full">
                                <div ref={supportFormRef} className="h-full scroll-mt-24 md:scroll-mt-28">
                                <PersonalInformationCard
                                    title="Send a Message"
                                    readOnly={false}
                                    showPhone={false}
                                    showCountry={false}
                                    showSaveButton={false}
                                    firstName={firstName}
                                    lastName={lastName}
                                    email={email}
                                    firstNameError={firstNameError}
                                    lastNameError={lastNameError}
                                    emailError={emailError}
                                    onFirstNameChange={setFirstName}
                                    onLastNameChange={setLastName}
                                    onEmailChange={setEmail}
                                    className="p-5 md:p-6 h-full"
                                >
                                    <div className="flex flex-col gap-4 mt-4">
                                        {formError ? <p className="text-sm text-error-base">{formError}</p> : null}
                                        <Input
                                            label="Subject"
                                            value={subject}
                                            onChange={(event) => setSubject(event.target.value)}
                                            placeholder="Type your subject"
                                            required
                                        />
                                        <div className="flex flex-col gap-1.5 w-full">
                                            <label className="text-sm font-semibold text-white">
                                                Message <span className="text-error-base">*</span>
                                            </label>
                                            <textarea
                                                className="w-full min-h-[120px] rounded-[10px] text-sm text-white placeholder:text-txt-placeholder focus:outline-none focus:ring-2 transition-all duration-200 border-[1.5px] border-border-input bg-input-bg hover:border-border-input-hover focus:border-border-focus focus:ring-border-focus/20 p-4 resize-none"
                                                placeholder="Type your message"
                                                value={message}
                                                onChange={(event) => setMessage(event.target.value)}
                                            />
                                        </div>
                                        <div className="mt-2">
                                            <Button variant="primary" className="!w-auto px-6" type="submit" disabled={sending}>
                                                {sending ? "Sending..." : "Send Message"}
                                            </Button>
                                        </div>
                                    </div>
                                </PersonalInformationCard>
                                </div>
                            </form>
                        )}
                    </div>
                </div>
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
