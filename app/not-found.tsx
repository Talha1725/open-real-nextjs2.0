import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
    return (
        <main className="min-h-screen bg-[#0b0f17] px-4 py-16 text-white">
            <div className="mx-auto flex min-h-[calc(100vh-8rem)] max-w-3xl flex-col items-start justify-center gap-6">
                <div className="space-y-3">
                    <p className="text-sm font-semibold uppercase tracking-[0.22em] text-primary-base">OpenReal</p>
                    <h1 className="text-4xl font-semibold tracking-tight md:text-5xl">Page not found</h1>
                    <p className="max-w-xl text-sm leading-6 text-[#D0D2D8] md:text-base">
                        The page you&apos;re looking for does not exist, was moved, or the URL was typed incorrectly.
                    </p>
                </div>
                <Button asChild size="lg">
                    <Link href="/overview">Go to Overview</Link>
                </Button>
            </div>
        </main>
    );
}
