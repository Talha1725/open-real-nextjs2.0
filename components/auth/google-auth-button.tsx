"use client";

import { useEffect, useRef, useState } from "react";
import Script from "next/script";

interface GoogleAuthButtonProps {
    onSuccess: (credential: string) => void;
    onError: (error: string) => void;
    isLoading?: boolean;
}

export function GoogleAuthButton({ onSuccess, onError, isLoading }: GoogleAuthButtonProps) {
    const containerRef = useRef<HTMLDivElement>(null);
    const [scriptLoaded, setScriptLoaded] = useState(false);
    const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || "422064113914-k09ebli40ech1c37gmcd3b7l51j6mdkk.apps.googleusercontent.com";

    useEffect(() => {
        const initializeGoogle = () => {
            if (!clientId) {
                console.warn("Google client ID is not configured.");
                return;
            }

            try {
                const google = (window as any).google;
                if (!google?.accounts?.id) return;

                google.accounts.id.initialize({
                    client_id: clientId,
                    callback: (response: any) => {
                        if (response.credential) {
                            onSuccess(response.credential);
                        } else {
                            onError("No credential received from Google sign-in.");
                        }
                    },
                    auto_select: false,
                    context: "signin",
                });

                if (containerRef.current) {
                    google.accounts.id.renderButton(containerRef.current, {
                        type: "standard",
                        theme: "outline", // Sleek, modern outline theme matching our visual design
                        size: "large",
                        text: "continue_with",
                        shape: "rectangular",
                        logo_alignment: "left",
                        width: containerRef.current.clientWidth || 382,
                    });
                }
            } catch (err) {
                console.error("Failed to initialize Google Sign-In:", err);
                onError("Failed to initialize Google Sign-In.");
            }
        };

        if ((window as any).google?.accounts?.id) {
            initializeGoogle();
        } else if (scriptLoaded) {
            initializeGoogle();
        }

        // Set up a resize listener to re-render the button with correct width when screen size changes
        const handleResize = () => {
            if ((window as any).google?.accounts?.id) {
                initializeGoogle();
            }
        };

        window.addEventListener("resize", handleResize);
        return () => {
            window.removeEventListener("resize", handleResize);
        };
    }, [scriptLoaded, clientId, onSuccess, onError]);

    if (!clientId) {
        // In local development or production, if Google Client ID is not provided,
        // we display a disabled button with a clear developer tooltip/state, rather than breaking the application.
        return (
            <button
                type="button"
                disabled
                className="w-full h-[44px] flex items-center justify-center gap-3 px-4 border border-border-subtle rounded-lg bg-card text-[15px] font-medium text-txt-muted opacity-50 cursor-not-allowed"
                title="Google client ID is not configured"
            >
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                    <path
                        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                        fill="#4285F4"
                    />
                    <path
                        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                        fill="#34A853"
                    />
                    <path
                        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                        fill="#FBBC05"
                    />
                    <path
                        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                        fill="#EA4335"
                    />
                </svg>
                Google Sign-In Unavailable
            </button>
        );
    }

    return (
        <div className="w-full relative">
            <Script
                src="https://accounts.google.com/gsi/client"
                onLoad={() => setScriptLoaded(true)}
                strategy="afterInteractive"
            />
            {/* Native Google Sign-In Button Container */}
            <div
                ref={containerRef}
                className="w-full flex justify-center min-h-[44px] transition-opacity"
                style={{ opacity: isLoading ? 0.6 : 1, pointerEvents: isLoading ? "none" : "auto" }}
            />
        </div>
    );
}

// Global window typescript declaration extension
declare global {
    interface Window {
        google?: any;
    }
}
