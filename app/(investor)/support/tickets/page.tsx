"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { PageHeader } from "@/components/dashboard/page-header";
import { Button } from "@/components/ui/button";
import { AccessDeniedState } from "@/components/dashboard/access-denied-state";
import { fetchMySupportTickets } from "@/lib/api/support";
import { ApiRequestError } from "@/lib/api/auth-get";
import type { SupportTicket } from "@/types/support";
import { formatDate, formatEnumLabel } from "@/lib/utils/format";

export default function SupportTicketsPage() {
    const [tickets, setTickets] = useState<SupportTicket[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [permissionDenied, setPermissionDenied] = useState(false);

    useEffect(() => {
        let isMounted = true;
        const load = async () => {
            try {
                const response = await fetchMySupportTickets();
                if (!isMounted) return;
                setTickets(response.data ?? []);
            } catch (err) {
                if (!isMounted) return;
                console.error("Failed to load support tickets:", err);
                if (err instanceof ApiRequestError && err.status === 403) {
                    setPermissionDenied(true);
                    setError(null);
                } else {
                    setError("Unable to load tickets.");
                }
            } finally {
                if (isMounted) setLoading(false);
            }
        };
        load();
        return () => {
            isMounted = false;
        };
    }, []);

    return (
        <DashboardLayout>
            <div className="px-4 md:px-8 pt-4 md:pt-12 w-full flex flex-col min-h-[calc(100vh-64px)]">
                <div className="flex-1 flex flex-col gap-6 md:gap-8 pb-8 md:pb-20 w-full">
                    <PageHeader
                        title="My Tickets"
                        description="Track your support requests."
                        action={
                            <Button asChild>
                                <Link href="/support/tickets/new">New Ticket</Link>
                            </Button>
                        }
                    />

                    {permissionDenied ? (
                        <AccessDeniedState message="You do not have permission to view support tickets." />
                    ) : (
                    <div className="rounded-2xl border border-border-subtle bg-card/40 p-5 md:p-6 flex flex-col gap-3">
                        {loading ? <p className="text-sm text-txt-muted">Loading tickets...</p> : null}
                        {error ? <p className="text-sm text-error-base">{error}</p> : null}

                        {!loading && !tickets.length ? (
                            <p className="text-sm text-txt-muted">No tickets yet.</p>
                        ) : null}

                        {tickets.map((ticket) => (
                            <div key={ticket.id} className="rounded-xl border border-border-subtle bg-card/30 p-4">
                                <p className="text-sm text-white font-semibold">{ticket.subject}</p>
                                <p className="text-xs text-txt-muted mt-1">
                                    {formatEnumLabel(ticket.status)} • {ticket.createdAt ? formatDate(ticket.createdAt) : "-"}
                                </p>
                                {ticket.message ? (
                                    <p className="text-sm text-txt-muted mt-2 line-clamp-2">{ticket.message}</p>
                                ) : null}
                            </div>
                        ))}
                    </div>
                    )}
                </div>
            </div>
        </DashboardLayout>
    );
}
