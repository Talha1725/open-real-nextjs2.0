import type { EducationArticleDetail, EducationArticleSummary } from "@/types/education";

// Use the production API as the default fallback to avoid relative path issues on Vercel
const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "/api/v1";

export async function fetchEducationArticles(
    category?: string
): Promise<EducationArticleSummary[]> {
    const url = category
        ? `${API_BASE}/public/education?category=${encodeURIComponent(category)}`
        : `${API_BASE}/public/education`;

    // Using no-store and no-cache to ensure fresh data and prevent build-time hangs
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) throw new Error("Failed to fetch education articles");
    return res.json();
}

export async function fetchEducationArticle(
    slug: string
): Promise<EducationArticleDetail> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000); // 10s timeout

    try {
        const res = await fetch(
            `${API_BASE}/public/education/${encodeURIComponent(slug)}`,
            {
                cache: "no-store",
                signal: controller.signal
            }
        );
        clearTimeout(timeoutId);
        if (!res.ok) throw new Error(`Failed to fetch article: ${slug}`);
        return res.json();
    } catch (error) {
        clearTimeout(timeoutId);
        throw error;
    }
}
