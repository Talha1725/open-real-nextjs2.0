export const DEFAULT_OPPORTUNITY_IMAGE = "/logo.svg";

const MISSING_REMOTE_IMAGE_PATHS = [
    "/openreal-storage/openreal/opportunities/sample/hero.jpg",
    "/openreal/opportunities/sample/hero.jpg",
];

export function isRemoteImageSrc(src?: string | null): boolean {
    return typeof src === "string" && /^https?:\/\//i.test(src);
}

export function isKnownMissingRemoteImage(src?: string | null): boolean {
    if (!src || !isRemoteImageSrc(src)) return false;

    try {
        const { pathname } = new URL(src);
        return MISSING_REMOTE_IMAGE_PATHS.some((missingPath) =>
            pathname.endsWith(missingPath),
        );
    } catch {
        return false;
    }
}

export function resolveOpportunityImageSrc(
    src?: string | null,
): string;
export function resolveOpportunityImageSrc(
    src: string | null | undefined,
    fallback: string,
): string;
export function resolveOpportunityImageSrc(
    src: string | null | undefined,
    fallback: null,
): string | null;
export function resolveOpportunityImageSrc(
    src?: string | null,
    fallback: string | null = DEFAULT_OPPORTUNITY_IMAGE,
): string | null {
    if (!src || isKnownMissingRemoteImage(src)) return fallback;
    return src;
}
