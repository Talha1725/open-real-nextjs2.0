"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { AUTH_ROUTES } from "@/lib/constants/routes";
import type { ThrottleModalProps } from "@/types/components";

export function ThrottleModal({ throttleUntil, setThrottleUntil }: ThrottleModalProps) {
    const [countdown, setCountdown] = useState<number | null>(null);

    useEffect(() => {
        if (!throttleUntil) {
            setCountdown(null);
            return;
        }

        const tick = () => {
            const now = Math.floor(Date.now() / 1000);
            const remaining = throttleUntil - now;
            if (remaining <= 0) {
                setThrottleUntil(null);
                setCountdown(null);
                localStorage.removeItem("auth_throttle_until");
            } else {
                setCountdown(remaining);
            }
        };

        tick();
        const id = setInterval(tick, 1000);
        return () => clearInterval(id);
    }, [throttleUntil, setThrottleUntil]);

    const formatCountdown = (seconds: number) => {
        if (seconds < 60) return `${seconds} seconds`;
        const minutes = Math.floor(seconds / 60);
        const remainingSeconds = seconds % 60;
        if (remainingSeconds === 0) {
            return `${minutes} minute${minutes > 1 ? "s" : ""}`;
        }
        return `${minutes} minute${minutes > 1 ? "s" : ""} and ${remainingSeconds} second${remainingSeconds !== 1 ? "s" : ""}`;
    };

    return (
        <Dialog
            open={!!throttleUntil}
            onOpenChange={(open) => {
                if (!open) {
                    setThrottleUntil(null);
                    localStorage.removeItem("auth_throttle_until");
                }
            }}
        >
            <DialogContent className="max-w-md p-6">
                <DialogHeader>
                    <DialogTitle className="text-xl">Account Temporarily Locked</DialogTitle>
                    <DialogDescription className="pt-3 text-[15px] leading-relaxed text-txt-muted">
                        For your security, we&apos;ve paused sign-in attempts for this account.
                        {countdown !== null
                            ? ` Please try again in ${formatCountdown(countdown)}.`
                            : " Please try again in a moment."}
                    </DialogDescription>
                </DialogHeader>
                <div className="flex flex-col gap-4 mt-2">
                    <Link
                        href={AUTH_ROUTES.FORGOT_PASSWORD}
                        className="text-[15px] text-primary-base hover:text-primary-hover font-medium transition-colors"
                        onClick={() => {
                            setThrottleUntil(null);
                            localStorage.removeItem("auth_throttle_until");
                        }}
                    >
                        Forgot your password? Reset it here
                    </Link>
                    <Button
                        variant="ghost"
                        size="lg"
                        onClick={() => {
                            setThrottleUntil(null);
                            localStorage.removeItem("auth_throttle_until");
                        }}
                    >
                        Close
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
}
