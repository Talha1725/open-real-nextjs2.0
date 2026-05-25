import { synchronizedRefresh } from "./auth-sync";
import type { ApiErrorPayload, AuthRequestOptions } from "@/types/auth";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "/api/v1";

export class ApiRequestError extends Error {
    status: number;
    path: string;
    payload?: ApiErrorPayload;

    constructor(path: string, status: number, message: string, payload?: ApiErrorPayload) {
        super(message);
        this.name = "ApiRequestError";
        this.status = status;
        this.path = path;
        this.payload = payload;
    }
}

export async function authRequest<T>(
    path: string,
    options: AuthRequestOptions = {},
): Promise<T> {
    const { method = "GET", body } = options;
    const request = async () =>
        fetch(`${API_BASE}${path}`, {
            method,
            headers: {
                "Content-Type": "application/json",
            },
            credentials: "include",
            body: body !== undefined ? JSON.stringify(body) : undefined,
            cache: "no-store",
        });

    let res = await request();

    if (res.status === 401) {
        try {
            await synchronizedRefresh();
            res = await request();
        } catch (error) {
            // If refresh fails, authRequest will proceed to handle the non-ok response
        }
    }

    if (!res.ok) {
        let apiMessage = `Failed to fetch ${path}`;
        let apiPayload: ApiErrorPayload | undefined;
        try {
            const payload = (await res.json()) as ApiErrorPayload;
            apiPayload = payload;
            if (Array.isArray(payload.reasons) && payload.reasons.length > 0) {
                apiMessage = payload.reasons[0];
            } else if (Array.isArray(payload.message) && payload.message.length > 0) {
                apiMessage = payload.message.join(", ");
            } else if (typeof payload.message === "string" && payload.message.trim()) {
                apiMessage = payload.message;
            }
        } catch {
            // Ignore parse failure and use fallback message.
        }
        throw new ApiRequestError(path, res.status, apiMessage, apiPayload);
    }

    if (res.status === 204) {
        return undefined as T;
    }

    return res.json() as Promise<T>;
}

export async function authGet<T>(path: string): Promise<T> {
    return authRequest<T>(path, { method: "GET" });
}
