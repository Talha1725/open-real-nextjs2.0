export const AUTH_ROUTES = {
    OVERVIEW: "/overview",
    LOGIN: "/auth/login",
    REGISTER: "/auth/register",
    FORGOT_PASSWORD: "/auth/forgot-password",
    RESET_PASSWORD: "/auth/reset-password",
    VERIFY_EMAIL: "/auth/verify-email",
    RESEND_VERIFICATION: "/auth/resend-verification",
} as const;

export const PROTECTED_ROUTES = {
    DASHBOARD: "/dashboard",
} as const;
