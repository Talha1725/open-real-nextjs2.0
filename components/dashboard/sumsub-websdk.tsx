"use client";

import { useEffect, useRef, useState } from "react";
import { authRequest } from "@/lib/api/auth-get";
import { cn } from "@/lib/utils";
import type { SumsubWebSdkProps } from "@/types/components";
import type { SumsubSdkInstance } from "@/types/sumsub";

const SUMSUB_WEBSDK_URL = "https://static.sumsub.com/idensic/static/sns-websdk-builder.js";

let sumsubScriptPromise: Promise<void> | null = null;

function loadSumsubScript() {
    if (typeof window === "undefined") {
        return Promise.reject(new Error("Sumsub WebSDK can only load in the browser."));
    }

    if (window.snsWebSdk) {
        return Promise.resolve();
    }

    if (sumsubScriptPromise) {
        return sumsubScriptPromise;
    }

    sumsubScriptPromise = new Promise<void>((resolve, reject) => {
        const existingScript = document.querySelector<HTMLScriptElement>(
            `script[src="${SUMSUB_WEBSDK_URL}"]`,
        );

        if (existingScript) {
            existingScript.addEventListener("load", () => resolve(), { once: true });
            existingScript.addEventListener(
                "error",
                () => reject(new Error("Failed to load Sumsub WebSDK.")),
                { once: true },
            );
            return;
        }

        const script = document.createElement("script");
        script.src = SUMSUB_WEBSDK_URL;
        script.async = true;
        script.onload = () => resolve();
        script.onerror = () => reject(new Error("Failed to load Sumsub WebSDK."));
        document.head.appendChild(script);
    });

    return sumsubScriptPromise;
}

async function refreshSumsubAccessToken(refreshUrl?: string) {
    if (!refreshUrl) {
        throw new Error("Sumsub access token refresh URL was not provided by the backend.");
    }

    const response = await authRequest<{
        accessToken?: string;
        sdkAccessToken?: string;
        sumsubAccessToken?: string;
        token?: string;
    }>(refreshUrl, {
        method: "POST",
    });

    const nextToken =
        response.accessToken ??
        response.sdkAccessToken ??
        response.sumsubAccessToken ??
        response.token;

    if (!nextToken) {
        throw new Error("Backend did not return a refreshed Sumsub access token.");
    }

    return nextToken;
}

export function SumsubWebSdk({
    config,
    className,
    onApplicantLoaded,
    onApplicantSubmitted,
    onError,
}: SumsubWebSdkProps) {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let cancelled = false;
        let sdkInstance: SumsubSdkInstance | null = null;
        const container = containerRef.current;

        const mountSdk = async () => {
            try {
                setLoading(true);
                await loadSumsubScript();

                if (cancelled || !container || !window.snsWebSdk) {
                    return;
                }

                const sdk = window.snsWebSdk;
                const builder = (
                    config.refreshUrl
                        ? sdk.init(config.accessToken, () => refreshSumsubAccessToken(config.refreshUrl))
                        : sdk.init(config.accessToken)
                )
                    .withConf({
                        lang: config.lang,
                        email: config.email,
                        phone: config.phone,
                    })
                    .withOptions({
                        addViewportTag: false,
                        adaptIframeHeight: true,
                    })
                    .on("idCheck.onStepCompleted", () => {
                        onApplicantLoaded?.();
                    })
                    .on("idCheck.onApplicantSubmitted", () => {
                        onApplicantSubmitted?.();
                    })
                    .on("idCheck.onError", (payload: unknown) => {
                        const message =
                            payload instanceof Error
                                ? payload.message
                                : typeof payload === "string"
                                    ? payload
                                    : "Sumsub verification failed.";
                        onError?.(message);
                    });

                sdkInstance = builder.build();
                sdkInstance.launch(container);
            } catch (error) {
                const message =
                    error instanceof Error ? error.message : "Unable to launch Sumsub verification.";
                onError?.(message);
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        };

        void mountSdk();

        return () => {
            cancelled = true;
            sdkInstance?.destroy?.();
            if (container) {
                container.innerHTML = "";
            }
        };
    }, [
        config.accessToken,
        config.email,
        config.lang,
        config.phone,
        config.refreshUrl,
        onApplicantLoaded,
        onApplicantSubmitted,
        onError,
    ]);

    return (
        <div className={cn("rounded-2xl border border-border-subtle bg-card/40 p-4 md:p-5", className)}>
            {loading ? <p className="text-sm text-txt-muted">Loading Sumsub verification...</p> : null}
            <div ref={containerRef} className={cn("min-h-[520px] overflow-hidden rounded-xl", loading && "hidden")} />
        </div>
    );
}
