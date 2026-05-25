"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Mail, CheckCircle, AlertCircle } from "lucide-react";
import { AUTH_ROUTES } from "@/lib/constants/routes";
import { verifyEmail, logoutUser, ApiError } from "@/lib/api/auth";
import { AuthCard } from "@/components/auth/auth-card";
import { TenantLogo } from "@/components/auth/tenant-logo";
import { Button } from "@/components/ui/button";
import { EmailVerificationState } from "@/types/auth";
import { useToast } from "@/components/ui/toast";



export default function VerifyEmailClient() {
    const searchParams = useSearchParams();
    const token = searchParams.get("token");

    const [state, setState] = useState<EmailVerificationState>(token ? "loading" : "no_token");
    const [isLeavingForLogin, setIsLeavingForLogin] = useState(false);
    const [errorMessage, setErrorMessage] = useState("");
    const { toast } = useToast();

    const continueToLogin = async () => {
        setIsLeavingForLogin(true);
        try {
            await logoutUser("");
        } catch {
            // Ignore logout failures here; the login screen should still be reachable.
        } finally {
            window.location.assign(AUTH_ROUTES.LOGIN);
        }
    };

    useEffect(() => {
        if (!token) return;
        verifyEmail(token)
            .then(() => {
                setState("success");
                toast({
                    variant: "success",
                    title: "Email verified",
                    description: "Your email has been verified successfully.",
                });
            })
            .catch((err) => {
                const message = err instanceof ApiError ? err.message : "Verification failed. Please try again.";
                setErrorMessage(message);
                toast({
                    variant: "warning",
                    title: "Verification failed",
                    description: message,
                });
                setState("error");
            });
    }, [token, toast]);

    if (state === "no_token") {
        return (
            <AuthCard>
                <div className="flex flex-col items-center gap-6 py-2 text-center">
                    <TenantLogo />
                    <div className="relative">
                        <div className="w-16 h-16 rounded-2xl bg-primary-base/10 border border-primary-base/20 flex items-center justify-center">
                            <Mail size={30} className="text-primary-base" strokeWidth={1.5} />
                        </div>
                        <div className="absolute inset-0 rounded-2xl bg-primary-base/5 blur-xl" />
                    </div>
                    <div>
                        <h1 className="text-xl font-semibold text-white">Verify your email</h1>
                        <p className="mt-2 text-sm text-txt-muted max-w-[280px] mx-auto leading-relaxed">
                            We&apos;ve sent a verification link to your email address. Click the link to activate your account.
                        </p>
                    </div>
                    <div className="w-full rounded-xl bg-white/[0.03] border border-white/[0.06] px-4 py-4 text-left">
                        <p className="text-xs font-medium text-txt-muted mb-2.5">Didn&apos;t receive the email?</p>
                        <ul className="flex flex-col gap-1.5 text-xs text-txt-muted list-disc list-inside">
                            <li>Check your spam or junk folder</li>
                            <li>Make sure you entered the correct email</li>
                            <li>Wait a few minutes and try again</li>
                        </ul>
                        <div className="mt-4 pt-4 border-t border-white/5">
                            <Link 
                                href={AUTH_ROUTES.RESEND_VERIFICATION}
                                className="text-xs text-primary-base hover:text-primary-hover font-medium transition-colors"
                            >
                                Resend verification link
                            </Link>
                        </div>
                    </div>
                    <div className="mt-2 flex items-center justify-center">
                        <Button
                            type="button"
                            onClick={continueToLogin}
                            disabled={isLeavingForLogin}
                            className="inline-flex items-center gap-2 text-sm font-medium text-[#E6E6E6] transition-colors hover:text-white disabled:opacity-60"
                        >
                            <Image src="/assets/auth/backToLogin.png" alt="" width={18} height={18} className="w-[18px] h-[18px]" />
                            Back to Login
                        </Button>
                    </div>
                </div>
            </AuthCard>
        );
    }

    if (state === "loading") {
        return (
            <AuthCard>
                <div className="flex flex-col items-center gap-5 py-8 text-center">
                    <div className="animate-spin h-10 w-10 border-2 border-primary-base border-t-transparent rounded-full" />
                    <p className="text-sm text-txt-muted">Verifying your email…</p>
                </div>
            </AuthCard>
        );
    }

    if (state === "success") {
        return (
            <AuthCard>
                <div className="flex flex-col items-center gap-5 py-4 text-center">
                    <div className="w-14 h-14 rounded-full bg-success-base/10 border border-success-base/20 flex items-center justify-center">
                        <CheckCircle size={28} className="text-success-base" />
                    </div>
                    <div>
                        <h1 className="text-xl font-semibold text-white">Email Verified!</h1>
                        <p className="mt-2 text-sm text-txt-muted max-w-[280px] mx-auto leading-relaxed">
                            Your email has been verified successfully. You can now log in to your account.
                        </p>
                    </div>
                    <Button
                        variant="primary"
                        fullWidth
                        loading={isLeavingForLogin}
                        onClick={continueToLogin}
                    >
                        Continue to Login
                    </Button>
                </div>
            </AuthCard>
        );
    }

    return (
        <AuthCard>
            <div className="flex flex-col items-center gap-5 py-4 text-center">
                <div className="w-14 h-14 rounded-full bg-error-base/10 border border-error-base/20 flex items-center justify-center">
                    <AlertCircle size={28} className="text-error-base" />
                </div>
                <div>
                    <h1 className="text-xl font-semibold text-white">Verification Failed</h1>
                    <p className="mt-2 text-sm text-txt-muted max-w-[280px] mx-auto leading-relaxed">{errorMessage}</p>
                </div>
                <Button
                    variant="outline"
                    fullWidth
                    loading={isLeavingForLogin}
                    onClick={continueToLogin}
                >
                    Back to Login
                </Button>
            </div>
        </AuthCard>
    );
}
