import { authGet, authRequest } from "@/lib/api/auth-get";
import type {
    CreateSupportTicketPayload,
    SupportFaqItem,
    SupportTicket,
    SupportTicketsResponse,
} from "@/types/support";

export async function fetchMySupportTickets(): Promise<SupportTicketsResponse> {
    return authGet<SupportTicketsResponse>("/support/tickets");
}

export async function createSupportTicket(
    payload: CreateSupportTicketPayload,
): Promise<SupportTicket> {
    return authRequest<SupportTicket>("/support/tickets", {
        method: "POST",
        body: payload,
    });
}

export async function fetchSupportFaq(): Promise<SupportFaqItem[]> {
    return authGet<SupportFaqItem[]>("/support/faq");
}
