import { authRequest } from "@/lib/api/auth-get";
import type { AdminNewsCreatePayload, AdminNewsPatchPayload } from "../../types/admin-content";

export async function createAdminNewsArticle(payload: AdminNewsCreatePayload): Promise<unknown> {
    return authRequest("/admin/content", {
        method: "POST",
        body: payload,
    });
}

export async function patchAdminNewsArticle(
    id: string,
    payload: AdminNewsPatchPayload,
): Promise<unknown> {
    return authRequest(`/admin/content/${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: payload,
    });
}

