"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import Image from "next/image";
import { TenantConfig, FeatureFlags, TenantContextType } from "@/types/tenant";

const TenantContext = createContext<TenantContextType | undefined>(undefined);

export function TenantProvider({ children }: { children: React.ReactNode }) {
    const [config, setConfig] = useState<TenantConfig | null>(null);
    const [features, setFeatures] = useState<FeatureFlags>({});
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<Error | null>(null);

    useEffect(() => {
        async function fetchTenantConfig() {
            try {
                const baseUrl = process.env.NEXT_PUBLIC_API_URL || "/api/v1";
                const [brandingRes, featuresRes] = await Promise.all([
                    fetch(`${baseUrl}/tenant/branding`),
                    fetch(`${baseUrl}/tenant/features`)
                ]);

                if (!brandingRes.ok) throw new Error("Failed to fetch tenant branding");
                if (!featuresRes.ok) throw new Error("Failed to fetch tenant features");

                const brandingData = await brandingRes.json();
                const featuresData = await featuresRes.json();

                setConfig(brandingData);
                setFeatures(featuresData.features || {});

                applyDynamicTheme(brandingData.branding);
            } catch (err) {
                console.error("Error loading tenant config:", err);
                setError(err as Error);
            } finally {
                setIsLoading(false);
            }
        }

        fetchTenantConfig();
        // Fail-safe: when tenant API bootstrap is disabled, do not block the whole app shell.
        setIsLoading(false);
    }, []);

    const applyDynamicTheme = (branding: TenantConfig["branding"]) => {
        if (typeof document === "undefined") return;
        const root = document.documentElement;

        // Primary / Accent Color
        const primary = branding.primaryColor || branding.accent;
        if (primary) {
            root.style.setProperty("--color-primary", primary);
            root.style.setProperty("--color-primary-hover", `${primary}ee`); // Slight darken/opacity for hover
            root.style.setProperty("--color-primary-active", `${primary}cc`);
        }

        // Backgrounds (Force global black via globals.css)
        /*change this color when need to change the theme as per tenant
        if (branding.bgPrimary) {
            root.style.setProperty("--color-bg-base", branding.bgPrimary);
        }
        if (branding.bgSecondary) {
            root.style.setProperty("--color-bg-card", branding.bgSecondary);
        }
        if (branding.bgTertiary) {
            root.style.setProperty("--color-bg-tertiary", branding.bgTertiary);
        }
        */

        // Text Colors
        if (branding.textPrimary) {
            root.style.setProperty("--color-text-primary", branding.textPrimary);
        }
        if (branding.textSecondary) {
            root.style.setProperty("--color-text-secondary", branding.textSecondary);
        }
        if (branding.textMuted) {
            root.style.setProperty("--color-text-muted", branding.textMuted);
        }

        // Status Colors
        if (branding.error) {
            root.style.setProperty("--color-error", branding.error);
        }
        if (branding.success) {
            root.style.setProperty("--color-success", branding.success);
        }
        if (branding.warning) {
            root.style.setProperty("--color-warning", branding.warning);
        }
        if (branding.info) {
            root.style.setProperty("--color-info", branding.info);
        }

        // Borders
        if (branding.border) {
            root.style.setProperty("--color-border-subtle", branding.border);
        }

        // Fonts
        if (branding.fontFamily) {
            root.style.setProperty("--font-family-base", branding.fontFamily);
        }
        if (branding.headingFont) {
            root.style.setProperty("--font-family-heading", branding.headingFont);
        }

        const favicon = branding.logoFaviconUrl || branding.faviconUrl;
        if (favicon) {
            let link: HTMLLinkElement | null = document.querySelector("link[rel~='icon']");
            if (!link) {
                link = document.createElement('link');
                link.rel = 'icon';
                document.getElementsByTagName('head')[0].appendChild(link);
            }
            link.href = favicon;
        }
    };

    return (
        <TenantContext.Provider value={{ config, features, isLoading, error }}>
            {isLoading ? (
                <div className="min-h-screen w-full bg-card flex flex-col items-center justify-center gap-4">
                    <div className="relative w-24 h-24">
                        <Image src="/logo.svg" alt="OpenReal" fill className="object-contain" priority />
                    </div>
                    <div className="h-6 w-6 rounded-full border-2 border-primary-base/30 border-t-primary-base animate-spin" />
                </div>
            ) : (
                children
            )}
        </TenantContext.Provider>
    );
}

export function useTenant() {
    const context = useContext(TenantContext);
    if (context === undefined) {
        throw new Error("useTenant must be used within a TenantProvider");
    }
    return context;
}
