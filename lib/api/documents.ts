import { authFetch } from "@/lib/api/auth";

export type SignedDocumentUrlResponse = {
    url: string;
    fileName?: string | null;
};

export async function fetchSignedDocumentUrl(downloadUrlPath: string): Promise<SignedDocumentUrlResponse> {
    // Accept either `/api/v1/...` or `/...`
    const normalized = downloadUrlPath.startsWith("/api/v1")
        ? downloadUrlPath.replace(/^\/api\/v1/, "")
        : downloadUrlPath;

    return authFetch<SignedDocumentUrlResponse>(normalized, undefined, undefined, "GET");
}

