import { Suspense } from "react";
import { AuthCard } from "@/components/auth/auth-card";
import VerifyEmailClient from "./verify-email-client";

export default function VerifyEmailPage() {
    return (
        <Suspense
            fallback={
                <AuthCard>
                    <div className="flex items-center justify-center py-16">
                        <div className="animate-spin h-8 w-8 border-2 border-primary-base border-t-transparent rounded-full" />
                    </div>
                </AuthCard>
            }
        >
            <VerifyEmailClient />
        </Suspense>
    );
}
