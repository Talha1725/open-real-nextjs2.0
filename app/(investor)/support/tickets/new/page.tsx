"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { PageHeader } from "@/components/dashboard/page-header";
import { Button } from "@/components/ui/button";
import { AccessDeniedState } from "@/components/dashboard/access-denied-state";
import { createSupportTicket } from "@/lib/api/support";
import { ApiRequestError } from "@/lib/api/auth-get";
import { useToast } from "@/components/ui/toast";

export default function NewSupportTicketPage() {
    const router = useRouter();
    const { toast } = useToast();
    const [subject, setSubject] = useState("");
    const [message, setMessage] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [permissionDenied, setPermissionDenied] = useState(false);

    const onSubmit = async (event: FormEvent) => {
        event.preventDefault();
        if (!subject.trim() || !message.trim()) {
            setError("Subject and message are required.");
            return;
        }

        setSubmitting(true);
        setError(null);
        try {
            await createSupportTicket({
                subject: subject.trim(),
                message: message.trim(),
            });
            toast({
                variant: "success",
                title: "Ticket created",
                description: "Your support ticket has been submitted.",
            });
            router.push("/support/tickets");
        } catch (err) {
            console.error("Failed to create support ticket:", err);
            if (err instanceof ApiRequestError && err.status === 403) {
                setPermissionDenied(true);
            } else {
                const description =
                    err instanceof ApiRequestError
                        ? err.message
                        : "Unable to create ticket. Please try again.";
                setError(description);
                toast({
                    variant: "error",
                    title: "Create ticket failed",
                    description,
                });
            }
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <DashboardLayout>
            <div className="px-4 md:px-8 pt-4 md:pt-12 w-full flex flex-col min-h-[calc(100vh-64px)]">
                <div className="flex-1 flex flex-col gap-6 md:gap-8 pb-8 md:pb-20 w-full">
                    <PageHeader
                        title="New Ticket"
                        description="Describe your issue and our team will respond."
                    />

                    {permissionDenied ? (
                        <AccessDeniedState message="You do not have permission to create support tickets." />
                    ) : (
                    <form
                        onSubmit={onSubmit}
                        className="rounded-2xl border border-border-subtle bg-card/40 p-5 md:p-6 flex flex-col gap-4 max-w-2xl"
                    >
                        {error ? <p className="text-sm text-error-base">{error}</p> : null}

                        <input
                            value={subject}
                            onChange={(e) => setSubject(e.target.value)}
                            placeholder="Subject"
                            className="rounded-lg border border-border-subtle bg-input-bg px-3 py-2 text-sm text-white"
                        />
                        <textarea
                            value={message}
                            onChange={(e) => setMessage(e.target.value)}
                            placeholder="Message"
                            rows={6}
                            className="rounded-lg border border-border-subtle bg-input-bg px-3 py-2 text-sm text-white"
                        />
                        <div className="flex gap-3">
                            <Button type="submit" disabled={submitting}>
                                {submitting ? "Submitting..." : "Create Ticket"}
                            </Button>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => router.push("/support/tickets")}
                            >
                                Cancel
                            </Button>
                        </div>
                    </form>
                    )}
                </div>
            </div>
        </DashboardLayout>
    );
}
