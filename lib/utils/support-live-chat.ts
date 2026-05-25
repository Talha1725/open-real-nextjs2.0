function isAllowedHttpUrl(value: string): boolean {
    try {
        const u = new URL(value);
        return u.protocol === "http:" || u.protocol === "https:";
    } catch {
        return false;
    }
}

function firstConfiguredHttpUrl(...values: Array<string | null | undefined>): string | null {
    for (const v of values) {
        const t = v?.trim();
        if (t && isAllowedHttpUrl(t)) return t;
    }
    return null;
}

export type OpenSupportLiveChatParams = {
    /** Tenant-configured help center or docs URL */
    helpCenterUrl?: string | null;
    /** Shown in mailto fallback */
    supportEmail?: string | null;
    /** When no external channel works, scroll the message form into view */
    scrollToMessageForm?: () => void;
    /** Called when the user still needs in-app guidance (no URL/mailto, or pop-up blocked with no mailto) */
    onNoChannelConfigured?: (reason: "no_channel" | "popup_blocked") => void;
};

/**
 * Handles "Start chat" / live support for production:
 * 1. `NEXT_PUBLIC_SUPPORT_CHAT_URL` (widget, help center, etc.)
 * 2. Tenant `support.helpCenterUrl`
 * 3. `mailto:` using support email
 * 4. Scroll to on-page message form + callback
 */
export function openSupportLiveChat(params: OpenSupportLiveChatParams): void {
    if (typeof window === "undefined") return;

    const envUrl =
        typeof process !== "undefined" ? process.env.NEXT_PUBLIC_SUPPORT_CHAT_URL?.trim() : undefined;
    const url = firstConfiguredHttpUrl(envUrl, params.helpCenterUrl);

    if (url) {
        const opened = window.open(url, "_blank", "noopener,noreferrer");
        if (opened) return;
    }

    const email = params.supportEmail?.trim();
    if (email?.includes("@")) {
        const subject = encodeURIComponent("Support request");
        const body = encodeURIComponent("Hi,\n\nI would like to reach the support team.\n\n");
        window.location.assign(`mailto:${email}?subject=${subject}&body=${body}`);
        return;
    }

    if (url && !email) {
        params.scrollToMessageForm?.();
        params.onNoChannelConfigured?.("popup_blocked");
        return;
    }

    params.scrollToMessageForm?.();
    params.onNoChannelConfigured?.("no_channel");
}
