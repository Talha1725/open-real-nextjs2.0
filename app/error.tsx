"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

type ErrorProps = {
    error: Error & { digest?: string };
    reset: () => void;
};

export default function GlobalError({ error, reset }: ErrorProps) {
    useEffect(() => {
        console.error("Global app error:", error);
    }, [error]);

    return (
        <main className="min-h-screen bg-[#0b0f17] px-4 py-16 text-white">
            <div className="mx-auto flex min-h-[calc(100vh-8rem)] max-w-3xl flex-col items-start justify-center gap-6">
                <div className="space-y-3">
                    <p className="text-sm font-semibold uppercase tracking-[0.22em] text-primary-base">OpenReal</p>
                    <h1 className="text-4xl font-semibold tracking-tight md:text-5xl">Something went wrong</h1>
                    <p className="max-w-xl text-sm leading-6 text-[#D0D2D8] md:text-base">
                        We hit an unexpected issue while loading the app. You can try again or return to the market overview.
                    </p>
                </div>
                <div className="flex flex-wrap gap-3">
                    <Button size="lg" onClick={reset}>
                        Try again
                    </Button>
                    <Button variant="outline" size="lg" asChild>
                        <Link href="/overview">Go to Overview</Link>
                    </Button>
                </div>
            </div>
        </main>
    );
}
