export interface BrandingConfig {
    primaryColor?: string;
    secondaryColor?: string;
    logoUrl?: string;
    faviconUrl?: string;
    fontFamily?: string;
    customCss?: string;
    // Expanded Branding Fields
    info?: string;
    error?: string;
    accent?: string;
    border?: string;
    success?: string;
    warning?: string;
    bgPrimary?: string;
    textMuted?: string;
    bgTertiary?: string;
    bgSecondary?: string;
    textPrimary?: string;
    textSecondary?: string;
    headingFont?: string;
    logoPrimaryUrl?: string | null;
    logoMonochromeUrl?: string | null;
    logoFaviconUrl?: string | null;
}

export interface TenantInfo {
    id: string;
    name: string;
    slug: string;
    domain: string;
}

export interface TenantConfig {
    tenant: TenantInfo;
    branding: BrandingConfig;
    legal: {
        termsUrl?: string;
        privacyUrl?: string;
        cookiePolicyUrl?: string;
    };
    support: {
        email?: string;
        phone?: string;
        helpCenterUrl?: string;
    };
}

export interface FeatureFlags {
    [key: string]: boolean;
}

export interface TenantContextType {
    config: TenantConfig | null;
    features: FeatureFlags;
    isLoading: boolean;
    error: Error | null;
}
