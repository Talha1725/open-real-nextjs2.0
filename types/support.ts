export type SupportContactCardConfig = {
    title: string;
    subtitle: string;
    value: string;
    icon: string;
    actionLabel?: string;
};

export type SupportTicket = {
    id: string;
    subject: string;
    message?: string;
    status: string;
    createdAt?: string;
    updatedAt?: string;
};

export type SupportTicketsResponse = {
    data: SupportTicket[];
    meta: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    };
};

export type CreateSupportTicketPayload = {
    subject: string;
    message: string;
};

export type SupportFaqItem = {
    id: string;
    slug: string;
    title: string;
    body: string;
    category?: string;
};
