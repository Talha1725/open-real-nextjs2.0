"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle, AlertCircle } from "lucide-react";

import { resetPasswordSchema, ResetPasswordFormValues } from "@/lib/validations/auth";
import { AUTH_ROUTES } from "@/lib/constants/routes";
import { resetPassword, ApiError } from "@/lib/api/auth";
import { AuthCard } from "@/components/auth/auth-card";
import { AuthHeader } from "@/components/auth/auth-header";
import { Button } from "@/components/ui/button";
import { PasswordInput } from "@/components/ui/password-input";
import { useToast } from "@/components/ui/toast";

export function ResetPasswordForm() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const token = searchParams.get("token");

    const [submitted, setSubmitted] = useState(false);
    const [serverError, setServerError] = useState<string | null>(null);
    const { toast } = useToast();

    const {
        register,
        handleSubmit,
        formState: { errors, isSubmitting },
    } = useForm<ResetPasswordFormValues>({
        resolver: zodResolver(resetPasswordSchema),
    });

    const hasToken = Boolean(token);

    const onSubmit = async (data: ResetPasswordFormValues) => {
        if (!token) return;
        setServerError(null);
        try {
            await resetPassword(token, data.password);
            setSubmitted(true);
            toast({
                variant: "success",
                title: "Password updated",
                description: "Your password has been reset successfully.",
            });
            setTimeout(() => router.push(AUTH_ROUTES.LOGIN), 3000);
        } catch (err) {
            let message = "Something went wrong. Please try again.";
            let variant: "warning" | "error" = "error";
            if (err instanceof ApiError) {
                variant = "warning";
                if (err.status === 401) {
                    message = "This reset link is invalid or has expired. Please request a new one.";
                } else {
                    message = err.message;
                }
            } else {
                message = "Something went wrong. Please try again.";
            }
            setServerError(message);
            toast({
                variant,
                title: "Reset failed",
                description: message,
            });
        }
    };

    if (!hasToken) {
        return (
            <AuthCard>
                <div className="flex flex-col items-center gap-5 py-4 text-center">
                    <div className="w-14 h-14 rounded-full bg-error-base/10 border border-error-base/20 flex items-center justify-center">
                        <AlertCircle size={28} className="text-error-base" />
                    </div>
                    <div>
                        <h2 className="text-xl font-semibold text-white">Invalid Link</h2>
                        <p className="mt-2 text-sm text-txt-muted max-w-[280px] mx-auto leading-relaxed">
                            This password reset link is invalid or has expired. Please request a new one.
                        </p>
                    </div>
                    <Link href={AUTH_ROUTES.FORGOT_PASSWORD} className="w-full">
                        <Button variant="primary" fullWidth>
                            Request New Link
                        </Button>
                    </Link>
                </div>
            </AuthCard>
        );
    }

    // Success state
    if (submitted) {
        return (
            <AuthCard>
                <div className="flex flex-col items-center gap-5 py-4 text-center">
                    <div className="w-14 h-14 rounded-full bg-success-base/10 border border-success-base/20 flex items-center justify-center">
                        <CheckCircle size={28} className="text-success-base" />
                    </div>
                    <div>
                        <h2 className="text-xl font-semibold text-white">Password reset</h2>
                        <p className="mt-2 text-sm text-txt-muted max-w-[280px] mx-auto leading-relaxed">
                            Your password has been successfully reset. Redirecting to login...
                        </p>
                    </div>
                    <div className="mt-2 flex items-center justify-center">
                        <Link
                            href={AUTH_ROUTES.LOGIN}
                            className="inline-flex items-center gap-2 text-sm font-medium text-[#E6E6E6] hover:text-white transition-colors"
                        >
                            <Image
                                src="/assets/auth/backToLogin.png"
                                alt=""
                                width={18}
                                height={18}
                                className="w-[18px] h-[18px]"
                            />
                            Back to Login
                        </Link>
                    </div>
                </div>
            </AuthCard>
        );
    }

    return (
        <AuthCard>
            <AuthHeader
                title="Create New Password"
                subtitle="Your new password must be different from previous passwords"
            />

            <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-5">
                <PasswordInput
                    label="New Password"
                    placeholder="Type here"
                    autoComplete="new-password"
                    error={errors.password?.message}
                    {...register("password")}
                />

                <PasswordInput
                    label="Confirm New Password"
                    placeholder="Type here"
                    autoComplete="new-password"
                    error={errors.confirmPassword?.message}
                    {...register("confirmPassword")}
                />

                {serverError && (
                    <div className="rounded-lg bg-error-base/10 border border-error-base/20 px-4 py-3">
                        <p className="text-sm text-error-base">{serverError}</p>
                    </div>
                )}

                <Button
                    type="submit"
                    variant="primary"
                    size="lg"
                    fullWidth
                    loading={isSubmitting}
                >
                    Reset Password
                </Button>
            </form>
        </AuthCard>
    );
}
