"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { User, Mail, Lock } from "lucide-react";

import { registerSchema, RegisterFormValues } from "@/lib/validations/auth";
import { AUTH_ROUTES } from "@/lib/constants/routes";
import { registerUser, loginWithGoogle, ApiError } from "@/lib/api/auth";
import { useAuth } from "@/components/auth/auth-provider";
import { AuthCard } from "@/components/auth/auth-card";
import { AuthHeader } from "@/components/auth/auth-header";
import { GoogleAuthButton } from "@/components/auth/google-auth-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/components/ui/toast";
import type { SafeUser } from "@/types/auth";

import { useTenantConfig } from "@/lib/hooks/use-tenant-config";

export default function RegisterPage() {
    const router = useRouter();
    const { login } = useAuth();
    const { termsUrl, privacyUrl } = useTenantConfig();
    const { toast } = useToast();
    const [serverError, setServerError] = useState<string | null>(null);
    const [isGoogleLoading, setIsGoogleLoading] = useState(false);

    const {
        register,
        handleSubmit,
        formState: { errors, isSubmitting },
    } = useForm<RegisterFormValues>({
        resolver: zodResolver(registerSchema),
        defaultValues: { acceptTerms: false },
    });

    const onSubmit = async (data: RegisterFormValues) => {
        setServerError(null);
        try {
            const result = await registerUser(
                data.firstName,
                data.lastName,
                data.email,
                data.password,
            );
            // login(result.accessToken, result.refreshToken, result.user); // Removed auto-login to fix redirect flow
            toast({
                variant: "success",
                title: "Account created",
                description: "Check your inbox to verify your email.",
            });
            router.push(AUTH_ROUTES.VERIFY_EMAIL);
        } catch (err) {
            let message = "Something went wrong. Please try again.";
            let variant: "warning" | "error" = "error";
            if (err instanceof ApiError) {
                variant = "warning";
                switch (err.type) {
                    case "email_exists":
                        message = "An account with this email already exists.";
                        break;
                    case "rate_limited":
                        message = "Too many attempts. Please wait a moment and try again.";
                        break;
                    default:
                        message = err.message;
                }
            } else {
                message = "Something went wrong. Please try again.";
            }
            setServerError(message);
            toast({
                variant,
                title: "Registration failed",
                description: message,
            });
        }
    };

    const handleGoogleSuccess = (user: SafeUser) => {
        login(user);
        toast({
            variant: "success",
            title: "Signed in with Google",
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

    const onGoogleSuccess = async (credential: string) => {
        setServerError(null);
        setIsGoogleLoading(true);
        try {
            const result = await loginWithGoogle(credential);
            if ("requiresMfa" in result) {
                toast({
                    variant: "warning",
                    title: "MFA Required",
                    description: "Please sign in through the login page to complete 2FA verification.",
                });
                router.push(AUTH_ROUTES.LOGIN);
                return;
            }
            handleGoogleSuccess(result.user);
        } catch (err) {
            let message = "Something went wrong. Please try again.";
            let variant: "warning" | "error" = "error";
            if (err instanceof ApiError) {
                variant = "warning";
                switch (err.type) {
                    case "email_exists":
                        message = "An account with this email already exists.";
                        break;
                    case "rate_limited":
                        message = "Too many attempts. Please wait a moment and try again.";
                        break;
                    default:
                        message = err.message;
                }
            } else {
                message = "Something went wrong. Please try again.";
            }
            setServerError(message);
            toast({
                variant,
                title: "Google authentication failed",
                description: message,
            });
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

    return (
        <AuthCard>
            {/* Custom Tabs to match Figma */}
            <div className="absolute top-0 left-0 right-0 flex border-b border-border-subtle h-[56px]">
                <Link href={AUTH_ROUTES.LOGIN} className="flex-1 flex items-center justify-center border-r border-border-subtle bg-transparent text-txt-muted text-[14px] font-medium hover:text-white transition-colors">
                    Log In
                </Link>
                <div className="flex-1 flex items-center justify-center border-b-2 border-primary-base bg-transparent text-white text-[14px] font-medium">
                    Create Account
                </div>
            </div>

            <div className="pt-10">
                <AuthHeader
                    title="Create Your Account"
                    subtitle="Enter your credentials to create your account."
                />

                <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-5">
                    {/* Name row */}
                    <div className="grid grid-cols-2 gap-4">
                        <Input
                            label="First Name"
                            placeholder="James"
                            autoComplete="given-name"
                            error={errors.firstName?.message}
                            leftIcon={<User className="w-[18px] h-[18px]" />}
                            {...register("firstName")}
                        />
                        <Input
                            label="Last Name"
                            placeholder="Anderson"
                            autoComplete="family-name"
                            error={errors.lastName?.message}
                            leftIcon={<User className="w-[18px] h-[18px]" />}
                            {...register("lastName")}
                        />
                    </div>

                    <Input
                        label="Email"
                        type="email"
                        placeholder="Type here"
                        autoComplete="email"
                        error={errors.email?.message}
                        leftIcon={<Mail className="w-[18px] h-[18px]" />}
                        {...register("email")}
                    />

                    {/* Password row */}
                    <div className="grid grid-cols-2 gap-4">
                        <PasswordInput
                            label="Password"
                            placeholder="Type here"
                            autoComplete="new-password"
                            error={errors.password?.message}
                            leftIcon={<Lock className="w-[18px] h-[18px]" />}
                            {...register("password")}
                        />
                        <PasswordInput
                            label="Confirm Password"
                            placeholder="Type here"
                            autoComplete="new-password"
                            error={errors.confirmPassword?.message}
                            leftIcon={<Lock className="w-[18px] h-[18px]" />}
                            {...register("confirmPassword")}
                        />
                    </div>

                    <Checkbox
                        id="acceptTerms"
                        label={
                            <span className="text-[13px] text-txt-muted">
                                I agree to the <Link href={termsUrl} className="text-white underline hover:text-primary-base transition-colors">Terms of Service</Link> and <Link href={privacyUrl} className="text-white underline hover:text-primary-base transition-colors">Privacy Policy</Link>. I understand OpenReal is an institutional tokenized asset platform.
                            </span>
                        }
                        error={errors.acceptTerms?.message}
                        {...register("acceptTerms")}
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
                        loading={isSubmitting || isGoogleLoading}
                        disabled={isSubmitting || isGoogleLoading}
                        className="mt-1 h-[44px] bg-[#4A7FC1] hover:bg-[#4A7FC1]/90 rounded-lg text-[15px] font-semibold"
                    >
                        Sign Up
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

                <div className="w-full flex justify-center min-h-[44px]">
                    <GoogleAuthButton
                        onSuccess={onGoogleSuccess}
                        onError={onGoogleError}
                        isLoading={isGoogleLoading}
                    />
                </div>

                <div className="mt-6 flex items-center justify-center">
                    <p className="text-[13px] text-txt-muted">
                        Already have an account?{" "}
                        <Link
                            href={AUTH_ROUTES.LOGIN}
                            className="text-primary-base hover:text-primary-hover transition-colors font-medium"
                        >
                            Sign in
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
        </AuthCard>
    );
}
