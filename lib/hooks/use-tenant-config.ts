"use client";
import { useMemo } from "react";
import { useTenant } from "@/components/tenant/tenant-provider";

export function useTenantConfig() {
    const { config } = useTenant();

    return useMemo(() => {
        const branding = config?.branding;
        return {
            tenantName: config?.tenant.name || "OpenReal",
            logoUrl: branding?.logoPrimaryUrl || branding?.logoUrl || "/logo.svg",
            accentColor: branding?.accent || branding?.primaryColor || "#5490D8",
            termsUrl: config?.legal.termsUrl || "/terms",
            privacyUrl: config?.legal.privacyUrl || "/privacy",
            supportsMfa: true,
            typography: {
                fontFamily: branding?.fontFamily || "Inter, sans-serif",
                headingFont: branding?.headingFont || branding?.fontFamily || "Inter, sans-serif",
            },
            supportEmail: config?.support.email || "support@openreal.io",
            supportPhone: config?.support.phone || "",
            // New branding fields
            colors: {
                primary: branding?.primaryColor || branding?.accent,
                secondary: branding?.secondaryColor,
                error: branding?.error,
                success: branding?.success,
                warning: branding?.warning,
                info: branding?.info,
            },
            backgrounds: {
                primary: branding?.bgPrimary,
                secondary: branding?.bgSecondary,
                tertiary: branding?.bgTertiary,
            },
            text: {
                primary: branding?.textPrimary,
                secondary: branding?.textSecondary,
                muted: branding?.textMuted,
            }
        };
    }, [config]);
}
