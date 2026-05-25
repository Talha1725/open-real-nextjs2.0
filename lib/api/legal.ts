
import type { LegalPageContent } from "@/types/legal";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "/api/v1";

export async function fetchLegalPage(slug: string): Promise<LegalPageContent> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000); // 10s timeout

    try {
        const res = await fetch(
            `${API_BASE}/public/legal/${encodeURIComponent(slug)}`,
            {
                cache: "no-store",
                signal: controller.signal,
            }
        );
        clearTimeout(timeoutId);

        if (!res.ok) {
            if (res.status === 404) {
                throw new Error(`Legal page not found: ${slug}`);
            }
            throw new Error(`Failed to fetch legal page: ${slug}`);
        }

        return res.json();
    } catch (error) {
        clearTimeout(timeoutId);
        throw error;
    }
}
