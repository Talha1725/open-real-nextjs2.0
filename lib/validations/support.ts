import { z } from "zod";

export const supportTicketSchema = z.object({
    firstName: z
        .string()
        .min(1, "First name is required"),
    lastName: z
        .string()
        .min(1, "Last name is required"),
    email: z
        .string()
        .min(1, "Email is required")
        .email("Please enter a valid email address"),
    subject: z
        .string()
        .min(1, "Subject and message are required."),
    message: z
        .string()
        .min(1, "Subject and message are required."),
});

export type SupportTicketFormValues = z.infer<typeof supportTicketSchema>;
