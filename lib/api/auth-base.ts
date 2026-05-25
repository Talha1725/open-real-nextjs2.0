import { AuthTokens } from "@/types/auth";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "/api/v1";

export async function refreshTokensRaw(refreshToken?: string): Promise<AuthTokens> {
    const res = await fetch(`${API_BASE}/auth/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: refreshToken ? JSON.stringify({ refreshToken }) : JSON.stringify({}),
    });
    
    if (!res.ok) {
        throw new Error("Refresh failed");
    }
    
    return res.json();
}
