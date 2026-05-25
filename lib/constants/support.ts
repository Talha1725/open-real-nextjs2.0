import type { SupportContactCardConfig } from "@/types/support";
import type { StatItem } from "@/types/overview";
import { chat, contact, inbox } from "@/public/assets/Investor-portal/support";
import { legalEmail, supportEmail } from "@/public/assets/public-portal/contact";

export const supportQuickActions = [
    {
        title: "Live Chat",
        subtitle: "Chat with our support team",
        href: "/support",
        icon: chat,
    },
    {
        title: "Knowledge Base",
        subtitle: "Browse FAQs & guides",
        href: "/education",
        icon: inbox,
    },
    {
        title: "Schedule a Call",
        subtitle: "Speak with our team/support",
        href: "/support",
        icon: contact,
    },
] as const;

export const getSupportContactCards = (
    supportEmail: string,
    supportPhone: string,
): SupportContactCardConfig[] => [
    {
        title: "Email",
        subtitle: "Get a response within 24 hours",
        value: supportEmail,
        icon: inbox,
    },
    {
        title: "Phone",
        subtitle: "Mon-Fri, 9am-6pm EST.",
        value: supportPhone,
        icon: contact,
    },
    {
        title: "Live Chat",
        subtitle: "Chat with our team",
        value: "",
        icon: chat,
        actionLabel: "Start Chat",
    },
];

export const legalContactCards: StatItem[] = [
    {
        title: "Email",
        value: "legal@openreal.com",
        icon: legalEmail,
    },
    {
        title: "Phone",
        value: "+1 (555) 123-4567",
        icon: supportEmail,
    },
];
