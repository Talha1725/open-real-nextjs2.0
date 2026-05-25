import { authGet, authRequest } from "@/lib/api/auth-get";
import { profileSchema } from "@/lib/validations/account";
import { splitName } from "@/lib/utils/format";
import type {
    BankDetailsResponse,
    ChangePasswordPayload,
    InitiateVerificationResponse,
    MfaSetupResponse,
    UpdateProfilePayload,
    UpdateBankDetailsPayload,
    UserProfileResponse,
    VerificationResponse,
} from "@/types/account";

export async function fetchMyVerification(): Promise<VerificationResponse> {
    return authGet<VerificationResponse>("/users/me/verification");
}

export async function initiateMyVerification(): Promise<InitiateVerificationResponse> {
    return authRequest<InitiateVerificationResponse>("/users/me/verification/initiate", {
        method: "POST",
    });
}

export async function fetchMyBankDetails(): Promise<BankDetailsResponse> {
    const response = await authGet<{ data: BankDetailsResponse | null }>("/users/me/bank-details");
    return response.data ?? {};
}

export async function updateMyBankDetails(
    payload: UpdateBankDetailsPayload,
): Promise<BankDetailsResponse> {
    return authRequest<BankDetailsResponse>("/users/me/bank-details", {
        method: "PUT",
        body: payload,
    });
}

export async function fetchMyProfile(): Promise<UserProfileResponse> {
    return authGet<UserProfileResponse>("/users/me");
}

export async function updateMyProfile(
    payload: UpdateProfilePayload,
): Promise<UserProfileResponse> {
    const { firstName, lastName } = splitName(payload.fullName);
    profileSchema.parse({
        firstName,
        lastName,
        phone: payload.phone ?? "",
    });

    return authRequest<UserProfileResponse>("/users/me", {
        method: "PATCH",
        body: payload,
    });
}

export async function changeMyPassword(
    payload: ChangePasswordPayload,
): Promise<{ message: string }> {
    return authRequest<{ message: string }>("/users/me/password", {
        method: "PATCH",
        body: payload,
    });
}

export async function setupMfa(): Promise<MfaSetupResponse> {
    return authRequest<MfaSetupResponse>("/users/me/mfa", {
        method: "PUT",
        body: { action: "setup" },
    });
}

export async function enableMfa(payload: {
    secret: string;
    code: string;
}): Promise<{ message: string; mfaEnabled: boolean }> {
    return authRequest<{ message: string; mfaEnabled: boolean }>("/users/me/mfa", {
        method: "PUT",
        body: { action: "enable", secret: payload.secret, code: payload.code },
    });
}

export async function disableMfa(payload: {
    code: string;
}): Promise<{ message: string; mfaEnabled: boolean }> {
    return authRequest<{ message: string; mfaEnabled: boolean }>("/users/me/mfa", {
        method: "PUT",
        body: { action: "disable", code: payload.code },
    });
}
