import { refreshTokensRaw } from "./auth-base";

let localRefreshPromise: Promise<void> | null = null;

/**
 * Synchronizes token refresh across multiple concurrent requests and browser tabs.
 * 
 * @param failedToken The token that failed with a 401. 
 * ensures we don't return the same failed token from a background refresh.
 */
export async function synchronizedRefresh(): Promise<void> {
    // If this tab instance is already performing a refresh, reuse its promise.
    if (localRefreshPromise) {
        return localRefreshPromise;
    }

    const performRefresh = async (): Promise<void> => {
        // Cookie-based refresh: backend reads HttpOnly refresh cookie and rotates tokens.
        await refreshTokensRaw();
    };

    localRefreshPromise = performRefresh().finally(() => {
        localRefreshPromise = null;
    });

    return localRefreshPromise;
}
