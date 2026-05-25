import type { UserRole } from "@/types/auth";

export type VerificationResponse = {
    status?: string;
    eligibilityStatus?: string;
    provider?: string;
    flowType?: "redirect" | "embedded" | "manual";
    reviewedAt?: string;
    providerData?: Record<string, unknown> | null;
};

export type SumsubVerificationPayload = {
    accessToken?: string;
    sdkAccessToken?: string;
    sumsubAccessToken?: string;
    token?: string;
    refreshUrl?: string;
    tokenRefreshUrl?: string;
    accessTokenRefreshUrl?: string;
    userEmail?: string;
    email?: string;
    userPhone?: string;
    phone?: string;
    lang?: string;
    locale?: string;
};

export type InitiateVerificationResponse = {
    providerUrl?: string;
    url?: string;
    sessionId?: string;
    status?: string;
    message?: string;
    provider?: string;
    flowType?: "redirect" | "embedded" | "manual";
    providerData?: Record<string, unknown> | null;
    sumsub?: SumsubVerificationPayload | null;
    accessToken?: string;
    sdkAccessToken?: string;
    sumsubAccessToken?: string;
    token?: string;
    refreshUrl?: string;
    tokenRefreshUrl?: string;
    accessTokenRefreshUrl?: string;
    email?: string;
    phone?: string;
    lang?: string;
    locale?: string;
};

export type BankDetailsResponse = {
    id?: string;
    accountHolderName?: string;
    iban?: string;
    accountNumber?: string;
    bankName?: string;
    swiftBic?: string;
    sortCode?: string;
    currency?: string;
    createdAt?: string;
    updatedAt?: string;
};

export type UpdateBankDetailsPayload = {
    accountHolderName: string;
    iban?: string;
    accountNumber?: string;
    bankName: string;
    swiftBic?: string;
    sortCode?: string;
    currency?: string;
};

export type UserProfileResponse = {
    id: string;
    email: string;
    fullName: string;
    phone: string | null;
    role: UserRole;
    emailVerified: boolean;
    mfaEnabled: boolean;
    status: string;
    createdAt: string;
    updatedAt: string;
};

export type UpdateProfilePayload = {
    fullName: string;
    phone?: string;
};

export type ChangePasswordPayload = {
    currentPassword: string;
    newPassword: string;
};

export type MfaSetupResponse = {
    secret: string;
    qrCodeUrl: string;
    otpauthUrl: string;
};
