"use client";

import { useState } from "react";
import Link from "next/link";
import { Mail, ArrowLeft, CheckCircle } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";

import { resendVerificationSchema } from "@/lib/validations/auth";
import { ResendVerificationPayload } from "@/types/auth";
import { AUTH_ROUTES } from "@/lib/constants/routes";
import { resendVerification, ApiError } from "@/lib/api/auth";
import { AuthCard } from "@/components/auth/auth-card";
import { AuthHeader } from "@/components/auth/auth-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";

export default function ResendVerificationPage() {
  const { toast } = useToast();
  const [isSuccess, setIsSuccess] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResendVerificationPayload>({
    resolver: zodResolver(resendVerificationSchema),
  });

  const onSubmit = async (data: ResendVerificationPayload) => {
    setServerError(null);
    try {
      await resendVerification(data.email);
      setIsSuccess(true);
      toast({
        variant: "success",
        title: "Link Sent",
        description: "If an account exists, a new verification link has been sent.",
      });
    } catch (err) {
      const message = err instanceof ApiError ? err.message : "Something went wrong. Please try again.";
      setServerError(message);
    }
  };

  if (isSuccess) {
    return (
      <AuthCard>
        <div className="flex flex-col items-center gap-6 py-4 text-center">
          <div className="w-16 h-16 rounded-full bg-success-base/10 border border-success-base/20 flex items-center justify-center">
            <CheckCircle size={32} className="text-success-base" />
          </div>
          <div>
            <h1 className="text-xl font-semibold text-white">Check your email</h1>
            <p className="mt-2 text-sm text-txt-muted max-w-[280px] mx-auto leading-relaxed">
              We&apos;ve sent a new verification link to your email address. Please check your inbox and spam folder.
            </p>
          </div>
          <Link href={AUTH_ROUTES.LOGIN} className="w-full">
            <Button variant="primary" fullWidth size="lg">
              Return to Login
            </Button>
          </Link>
        </div>
      </AuthCard>
    );
  }

  return (
    <AuthCard>
      <div className="pt-4">
        <AuthHeader
          title="Resend Verification"
          subtitle="Enter your email address and we'll send you a new verification link."
        />

        <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-6">
          <Input
            label="Email Address"
            type="email"
            placeholder="name@example.com"
            autoComplete="email"
            error={errors.email?.message}
            leftIcon={<Mail className="w-[18px] h-[18px]" />}
            {...register("email")}
          />

          {serverError && (
            <div className="rounded-lg bg-error-base/10 border border-error-base/20 px-4 py-3">
              <p className="text-sm text-error-base">{serverError}</p>
            </div>
          )}

          <div className="flex flex-col gap-4">
            <Button
              type="submit"
              variant="primary"
              size="lg"
              fullWidth
              loading={isSubmitting}
            >
              Resend Verification Link
            </Button>

            <Link href={AUTH_ROUTES.LOGIN} className="inline-flex items-center justify-center gap-2 text-sm text-txt-muted hover:text-white transition-colors py-2">
              <ArrowLeft size={16} />
              Back to Login
            </Link>
          </div>
        </form>
      </div>
    </AuthCard>
  );
}
