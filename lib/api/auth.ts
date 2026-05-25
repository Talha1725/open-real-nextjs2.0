import { AuthTokens, LoginResponse, RegisterResponse, MessageResponse, SafeUser } from "@/types/auth";
import { refreshTokensRaw } from "./auth-base";
import { synchronizedRefresh } from "./auth-sync";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "/api/v1";

export async function authFetch<T>(
    path: string,
    body?: Record<string, unknown>,
    token?: string,
    method: "POST" | "GET" | "PATCH" | "DELETE" = "POST",
    _isRetry = false
): Promise<T> {
    const headers: Record<string, string> = {
        "Content-Type": "application/json",
    };
    const fetchOptions: RequestInit = {
        method,
        headers,
        credentials: "include",
    };
    if (body) fetchOptions.body = JSON.stringify(body);

    const res = await fetch(`${API_BASE}${path}`, fetchOptions);

    const data = await res.json().catch(() => ({}));
    if (res.status === 401 && path !== "/auth/login" && path !== "/auth/refresh" && !_isRetry) {
        try {
            await synchronizedRefresh();
            return authFetch<T>(path, body, undefined, method, true);
        } catch {
            throw new ApiError("Session expired. Please log in again.", 401);
        }
    }

    if (!res.ok) {
        const msg =
            Array.isArray(data?.message)
                ? data.message[0]
                : (data?.message ?? "Something went wrong. Please try again.");
        const error = new ApiError(msg, res.status);
        if (res.status === 429) {
            const retryAfter = res.headers.get("Retry-After");
            if (retryAfter) {
                error.retryAfter = parseInt(retryAfter, 10);
            }
        }
        throw error;
    }

    return data as T;
}

export class ApiError extends Error {
    public retryAfter?: number;
    constructor(
        message: string,
        public readonly status: number,
    ) {
        super(message);
        this.name = "ApiError";
    }

    get type(): "invalid_credentials" | "email_exists" | "forbidden" | "rate_limited" | "unknown" {
        if (this.status === 401) return "invalid_credentials";
        if (this.status === 409) return "email_exists";
        if (this.status === 403) return "forbidden";
        if (this.status === 429) return "rate_limited";
        return "unknown";
    }
}

export async function loginUser(email: string, password: string): Promise<LoginResponse> {
    return authFetch<LoginResponse>("/auth/login", { email, password });
}

export async function loginWithGoogle(credential: string): Promise<LoginResponse> {
    return authFetch<LoginResponse>("/auth/google", { credential });
}

type VerifyMfaOptions = {
    code?: string;
    recoveryCode?: string;
    mfaToken: string;
};

export async function verifyMfa(options: VerifyMfaOptions): Promise<{ user: SafeUser }> {
    const payload: Record<string, unknown> = {
        code: options.code,
        recoveryCode: options.recoveryCode,
        mfaToken: options.mfaToken,
    };
    return authFetch<{ user: SafeUser }>("/auth/login/mfa", payload);
}

export async function registerUser(
    firstName: string,
    lastName: string,
    email: string,
    password: string,
): Promise<RegisterResponse> {
    return authFetch<RegisterResponse>("/auth/register", {
        fullName: `${firstName.trim()} ${lastName.trim()}`,
        email,
        password,
    });
}

export async function forgotPassword(email: string): Promise<MessageResponse> {
    return authFetch<MessageResponse>("/auth/forgot-password", { email });
}

export async function resetPassword(
    token: string,
    password: string,
): Promise<MessageResponse> {
    return authFetch<MessageResponse>("/auth/reset-password", { token, password });
}

export async function verifyEmail(token: string): Promise<MessageResponse> {
    return authFetch<MessageResponse>("/auth/verify-email", { token });
}

export async function resendVerification(email: string): Promise<MessageResponse> {
    return authFetch<MessageResponse>("/auth/resend-verification", { email });
}

export async function refreshTokens(refreshToken?: string): Promise<AuthTokens> {
    return refreshTokensRaw(refreshToken);
}

export async function logoutUser(accessToken: string): Promise<MessageResponse> {
    void accessToken;
    return authFetch<MessageResponse>("/auth/logout", {}, undefined);
}
