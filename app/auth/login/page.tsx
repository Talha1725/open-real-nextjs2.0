"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Mail, Lock } from "lucide-react";

import { loginSchema, LoginFormValues, mfaSchema, MFAFormValues } from "@/lib/validations/auth";
import { AUTH_ROUTES } from "@/lib/constants/routes";
import { loginUser, loginWithGoogle, verifyMfa, ApiError } from "@/lib/api/auth";
import { useAuth } from "@/components/auth/auth-provider";
import { AuthCard } from "@/components/auth/auth-card";
import { AuthHeader } from "@/components/auth/auth-header";
import { GoogleAuthButton } from "@/components/auth/google-auth-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { useToast } from "@/components/ui/toast";
import { ThrottleModal } from "@/components/auth/throttle-modal";
import type { PendingMfaLogin, SafeUser } from "@/types/auth";

export default function LoginPage() {
    const router = useRouter();
    const { login } = useAuth();
    const { toast } = useToast();
    const [serverError, setServerError] = useState<string | null>(null);
    const [showMfa, setShowMfa] = useState(false);
    const [isRecoveryMode, setIsRecoveryMode] = useState(false);
    const [pendingMfaLogin, setPendingMfaLogin] = useState<PendingMfaLogin | null>(null);
    const [isGoogleLoading, setIsGoogleLoading] = useState(false);
    const [throttleUntil, setThrottleUntil] = useState<number | null>(null);

    useEffect(() => {
        const stored = localStorage.getItem('auth_throttle_until');
        if (stored) {
            const until = parseInt(stored, 10);
            if (until > Math.floor(Date.now() / 1000)) {
                setThrottleUntil(until);
            } else {
                localStorage.removeItem('auth_throttle_until');
            }
        }
    }, []);

    const loginForm = useForm<LoginFormValues>({
        resolver: zodResolver(loginSchema),
    });

    const mfaForm = useForm<MFAFormValues>({
        resolver: zodResolver(mfaSchema),
    });

    const handleLoginSuccess = (user: SafeUser) => {
        login(user);
        setPendingMfaLogin(null);
        setShowMfa(false);
        setIsRecoveryMode(false);
        loginForm.reset();
        mfaForm.reset();
        toast({
            variant: "success",
            title: "Signed in",
            description: "Welcome back.",
        });
        const role = user?.role;
        if (role === "SUPER_ADMIN") {
            router.push("/super-admin");
        } else if (role === "ADMIN") {
            router.push("/admin");
        } else if (role === "ISSUER") {
            router.push("/issuer/dashboard");
        } else {
            router.push("/home");
        }
    };

    const onSubmit = async (data: LoginFormValues) => {
        setServerError(null);
        try {
            const result = await loginUser(data.email, data.password);
            if ("requiresMfa" in result) {
                if (!result.mfaToken) {
                    throw new ApiError(
                        "MFA login could not be completed. Please try signing in again.",
                        500,
                    );
                }
                setPendingMfaLogin({
                    mfaToken: result.mfaToken,
                    message: result.message,
                });
                setShowMfa(true);
                setIsRecoveryMode(false);
                mfaForm.reset();
                return;
            }
            handleLoginSuccess(result.user);
        } catch (err) {
            handleError(err);
        }
    };

    const onGoogleSuccess = async (credential: string) => {
        setServerError(null);
        setIsGoogleLoading(true);
        try {
            const result = await loginWithGoogle(credential);
            if ("requiresMfa" in result) {
                if (!result.mfaToken) {
                    throw new ApiError(
                        "MFA login could not be completed. Please try signing in again.",
                        500,
                    );
                }
                setPendingMfaLogin({
                    mfaToken: result.mfaToken,
                    message: result.message,
                });
                setShowMfa(true);
                setIsRecoveryMode(false);
                mfaForm.reset();
                return;
            }
            handleLoginSuccess(result.user);
        } catch (err) {
            handleError(err);
        } finally {
            setIsGoogleLoading(false);
        }
    };

    const onGoogleError = (error: string) => {
        setServerError(error);
        toast({
            variant: "error",
            title: "Google sign in failed",
            description: error,
        });
    };

    const onMfaSubmit = async (data: MFAFormValues) => {
        setServerError(null);
        try {
            const result = await verifyMfa({
                code: isRecoveryMode ? undefined : data.code,
                recoveryCode: isRecoveryMode ? data.recoveryCode : undefined,
                mfaToken: pendingMfaLogin?.mfaToken ?? "",
            });
            handleLoginSuccess(result.user);
        } catch (err) {
            handleError(err);
        }
    };

    const handleError = (err: unknown) => {
        let message = "Something went wrong. Please try again.";
        let variant: "warning" | "error" = "error";
        if (err instanceof ApiError) {
            variant = "warning";
            switch (err.type) {
                case "invalid_credentials":
                    message = showMfa
                        ? err.message
                        : "Invalid email or password. Please try again.";
                    break;
                case "rate_limited":
                    const waitTime = err.retryAfter || 900;
                    const until = Math.floor(Date.now() / 1000) + waitTime;
                    localStorage.setItem('auth_throttle_until', String(until));
                    setThrottleUntil(until);
                    return;
                default:
                    message = err.message;
            }
        } else {
            message = "Something went wrong. Please try again.";
        }
        setServerError(message);
        toast({
            variant,
            title: showMfa ? "Verification failed" : "Sign in failed",
            description: message,
        });
    };

    if (showMfa) {
        return (
            <AuthCard>
                <AuthHeader
                    title={isRecoveryMode ? "MFA Recovery" : "Two-Factor Verification"}
                    subtitle={
                        isRecoveryMode
                            ? "Enter your secret recovery code (e.g. A1B2C3-D4E5F6) to sign in"
                            : "Enter the 6-digit code from your authenticator app"
                    }
                />

                <form onSubmit={mfaForm.handleSubmit(onMfaSubmit)} noValidate className="flex flex-col gap-6">
                    <div className="flex flex-col gap-2">
                        {!isRecoveryMode ? (
                            <Input
                                label="Verification Code"
                                type="text"
                                inputMode="numeric"
                                autoComplete="one-time-code"
                                placeholder="000000"
                                error={mfaForm.formState.errors.code?.message}
                                {...mfaForm.register("code")}
                            />
                        ) : (
                            <Input
                                label="Recovery Code"
                                type="text"
                                placeholder="A1B2C3-D4E5F6"
                                error={mfaForm.formState.errors.recoveryCode?.message}
                                {...mfaForm.register("recoveryCode")}
                            />
                        )}
                        <p className="text-xs text-txt-muted px-1">
                            {isRecoveryMode
                                ? "Recovery codes are one-time use only."
                                : "Check your authenticator app for a verification code."}
                        </p>
                        {pendingMfaLogin?.message ? (
                            <p className="text-xs text-txt-muted px-1">
                                {pendingMfaLogin.message}
                            </p>
                        ) : null}
                    </div>

                    {serverError && (
                        <div className="rounded-lg bg-error-base/10 border border-error-base/20 px-4 py-3">
                            <p className="text-sm text-error-base">{serverError}</p>
                        </div>
                    )}

                    <div className="flex flex-col gap-3">
                        <Button
                            type="submit"
                            variant="primary"
                            size="lg"
                            fullWidth
                            loading={mfaForm.formState.isSubmitting}
                        >
                            {isRecoveryMode ? "Verify & Sign In" : "Verify & Sign In"}
                        </Button>

                        <div className="flex flex-col gap-2">
                            <button
                                type="button"
                                onClick={() => {
                                    setIsRecoveryMode(!isRecoveryMode);
                                    mfaForm.reset();
                                    setServerError(null);
                                }}
                                className="text-sm text-primary-base hover:text-primary-hover transition-colors font-medium text-center py-2"
                            >
                                {isRecoveryMode
                                    ? "Use authenticator app"
                                    : "Cannot access app? Use recovery code"}
                            </button>

                            <Button
                                type="button"
                                variant="ghost"
                                size="lg"
                                fullWidth
                                onClick={() => {
                                    setShowMfa(false);
                                    setIsRecoveryMode(false);
                                    setPendingMfaLogin(null);
                                    setServerError(null);
                                    mfaForm.reset();
                                }}
                            >
                                Back to sign in
                            </Button>
                        </div>
                    </div>
                </form>
            </AuthCard>
        );
    }

    return (
        <AuthCard>
            {/* Custom Tabs to match Figma */}
            <div className="absolute top-0 left-0 right-0 flex border-b border-border-subtle h-[56px]">
                <div className="flex-1 flex items-center justify-center border-r border-border-subtle border-b-2 border-primary-base bg-transparent text-white text-[14px] font-medium">
                    Log In
                </div>
                <Link href={AUTH_ROUTES.REGISTER} className="flex-1 flex items-center justify-center bg-transparent text-txt-muted text-[14px] font-medium hover:text-white transition-colors">
                    Create Account
                </Link>
            </div>

            <div className="pt-10">
                <AuthHeader
                    title="Welcome back"
                    subtitle="Sign in to your OpenReal investor account."
                />

                <form onSubmit={loginForm.handleSubmit(onSubmit)} noValidate className="flex flex-col gap-5">
                    <Input
                        label="Email"
                        type="email"
                        placeholder="Type here"
                        autoComplete="email"
                        error={loginForm.formState.errors.email?.message}
                        leftIcon={<Mail className="w-[18px] h-[18px]" />}
                        {...loginForm.register("email")}
                    />

                    <div className="relative">
                        <PasswordInput
                            label="Password"
                            placeholder="Type here"
                            autoComplete="current-password"
                            error={loginForm.formState.errors.password?.message}
                            leftIcon={<Lock className="w-[18px] h-[18px]" />}
                            {...loginForm.register("password")}
                        />
                        <div className="absolute top-0 right-0">
                            <Link
                                href={AUTH_ROUTES.FORGOT_PASSWORD}
                                className="text-[13px] text-primary-base hover:text-primary-hover transition-colors font-medium"
                            >
                                Forgot password?
                            </Link>
                        </div>
                    </div>

                    {serverError && (
                        <div className="rounded-lg bg-error-base/10 border border-error-base/20 px-4 py-3 mt-2">
                            <p className="text-sm text-error-base">{serverError}</p>
                        </div>
                    )}

                    <Button
                        type="submit"
                        variant="primary"
                        size="lg"
                        fullWidth
                        loading={loginForm.formState.isSubmitting || isGoogleLoading}
                        disabled={loginForm.formState.isSubmitting || isGoogleLoading}
                        className="mt-1 h-[44px] bg-[#4A7FC1] hover:bg-[#4A7FC1]/90 rounded-lg text-[15px] font-semibold"
                    >
                        Sign In
                    </Button>
                </form>

                <div className="relative my-5">
                    <div className="absolute inset-0 flex items-center">
                        <div className="w-full border-t border-border-subtle"></div>
                    </div>
                    <div className="relative flex justify-center text-[12px] uppercase">
                        <span className="bg-card px-2 text-txt-muted">Or continue with</span>
                    </div>
                </div>

                <div className="flex justify-center min-h-[44px]">
                    <GoogleAuthButton
                        onSuccess={onGoogleSuccess}
                        onError={onGoogleError}
                        isLoading={isGoogleLoading}
                    />
                </div>

                <div className="mt-4 text-center">
                    <Link
                        href={AUTH_ROUTES.RESEND_VERIFICATION}
                        className="text-[13px] text-txt-muted hover:text-white transition-colors"
                    >
                        Didn&apos;t receive verification email?
                    </Link>
                </div>

                <div className="mt-6 flex items-center justify-center">
                    <p className="text-[13px] text-txt-muted">
                        Don&apos;t have an account?{" "}
                        <Link
                            href={AUTH_ROUTES.REGISTER}
                            className="text-primary-base hover:text-primary-hover font-medium transition-colors"
                        >
                            Create Account
                        </Link>
                    </p>
                </div>
            </div>

            {/* Bottom Security Badge */}
            <div className="absolute -bottom-10 left-0 right-0 flex items-center justify-center gap-2">
                <Lock className="w-3.5 h-3.5 text-txt-muted" />
                <span className="text-[12px] text-txt-muted">
                    256-bit SSL encrypted · SOC 2 Type II · Your data is never sold or shared
                </span>
            </div>

            {/* Throttle Modal */}
            <ThrottleModal throttleUntil={throttleUntil} setThrottleUntil={setThrottleUntil} />
        </AuthCard>
    );
}
