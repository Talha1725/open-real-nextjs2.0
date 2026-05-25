"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle } from "lucide-react";

import { forgotPasswordSchema, ForgotPasswordFormValues } from "@/lib/validations/auth";
import { AUTH_ROUTES } from "@/lib/constants/routes";
import { forgotPassword, ApiError } from "@/lib/api/auth";
import { AuthCard } from "@/components/auth/auth-card";
import { AuthHeader } from "@/components/auth/auth-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";

export default function ForgotPasswordPage() {
    const [submitted, setSubmitted] = useState(false);
    const [serverError, setServerError] = useState<string | null>(null);
    const { toast } = useToast();

    const {
        register,
        handleSubmit,
        formState: { errors, isSubmitting },
    } = useForm<ForgotPasswordFormValues>({
        resolver: zodResolver(forgotPasswordSchema),
    });

    const onSubmit = async (data: ForgotPasswordFormValues) => {
        setServerError(null);
        try {
            await forgotPassword(data.email);
            setSubmitted(true);
            toast({
                variant: "success",
                title: "Reset link sent",
                description: "If the email is registered, you'll receive a reset link shortly.",
            });
        } catch (err) {
            if (err instanceof ApiError && err.type === "rate_limited") {
                const message = "Too many attempts. Please wait a moment and try again.";
                setServerError(message);
                toast({
                    variant: "warning",
                    title: "Please wait",
                    description: message,
                });
            } else {
                setSubmitted(true);
            }
        }
    };

    if (submitted) {
        return (
            <AuthCard>
                <div className="flex flex-col items-center gap-5 py-4 text-center">
                    <div className="w-14 h-14 rounded-full bg-success-base/10 border border-success-base/20 flex items-center justify-center">
                        <CheckCircle size={28} className="text-success-base" />
                    </div>
                    <div>
                        <h2 className="text-xl font-semibold text-white">Check your inbox</h2>
                        <p className="mt-2 text-sm text-txt-muted max-w-[280px] mx-auto leading-relaxed">
                            If this email is registered, you will receive a reset link.
                        </p>
                    </div>
                    <div className="w-full flex flex-col gap-3 mt-2">
                        <Button
                            type="button"
                            variant="outline"
                            size="md"
                            fullWidth
                            onClick={() => setSubmitted(false)}
                        >
                            Resend email
                        </Button>
                        <Link href={AUTH_ROUTES.LOGIN} className="w-full">
                            <Button variant="ghost" size="md" fullWidth>
                                Back to Login
                            </Button>
                        </Link>
                    </div>
                </div>
            </AuthCard>
        );
    }

    return (
        <AuthCard>
            <AuthHeader
                title="Reset Password"
                subtitle="Enter your email and we'll send you a link to reset your password"
            />

            <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-5">
                <Input
                    label="Email"
                    type="email"
                    placeholder="Type here"
                    autoComplete="email"
                    error={errors.email?.message}
                    {...register("email")}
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
                    className="mt-1"
                >
                    Send Reset Link
                </Button>
            </form>

            <div className="mt-7 flex items-center justify-center">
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
        </AuthCard>
    );
}
