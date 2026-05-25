import { Suspense } from "react";
import { ResetPasswordForm } from "./reset-password-form";
import { AuthCard } from "@/components/auth/auth-card";

export default function ResetPasswordPage() {
    return (
        <Suspense
            fallback={
                <AuthCard>
                    <div className="flex items-center justify-center py-16">
                        <svg
                            className="animate-spin h-6 w-6 text-[#5490D8]"
                            xmlns="http://www.w3.org/2000/svg"
                            fill="none"
                            viewBox="0 0 24 24"
                        >
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                        </svg>
                    </div>
                </AuthCard>
            }
        >
            <ResetPasswordForm />
        </Suspense>
    );
}
