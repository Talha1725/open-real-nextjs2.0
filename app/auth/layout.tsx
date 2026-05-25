import type { Metadata } from "next";


export const metadata: Metadata = {
    title: {
        default: "Auth",
        template: "%s",
    },
};

import Image from "next/image";

import { CheckCircle2 } from "lucide-react";
import { TenantLogo } from "@/components/auth/tenant-logo";

export default function AuthLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <div className="min-h-screen w-full flex flex-col items-center justify-center bg-black overflow-hidden py-12 px-4 relative">
            {/* Top Logo */}
            <div className="absolute top-10 left-1/2 -translate-x-1/2 flex flex-col items-center">
                <TenantLogo />
            </div>

            {/* Main Content Container */}
            <div className="relative z-10 w-full max-w-[980px] mt-24 flex flex-col gap-6">

                {/* Top Notification Bar */}
                <div className="w-full bg-card border border-border-subtle rounded-xl p-2 flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-primary-green/20 flex items-center justify-center shrink-0">
                        <CheckCircle2 className="w-5 h-5 text-primary-green" />
                    </div>
                    <p className="text-xs text-txt-muted">
                        You are signing in to continue with <strong className="text-white font-medium">Prime Real Credit Fund I (PRCF-I)</strong>. Your access and available actions will depend on your investor eligibility.
                    </p>
                </div>

                {/* Two Column Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_0.8fr] gap-6 items-start w-full">

                    {/* Left: Auth Form */}
                    <div className="w-full">
                        {children}
                    </div>

                    {/* Right: Info Cards */}
                    <div className="w-full flex flex-col gap-6">

                        {/* Benefits Card */}
                        <div className="bg-card border border-border-subtle rounded-[20px] p-6 flex flex-col gap-4">
                            <h3 className="text-base font-semibold text-white">Investor Account Benefits</h3>
                            <ul className="flex flex-col gap-3">
                                {[
                                    "Access your tokenized asset holdings",
                                    "Execute buy, sell, and transfer orders",
                                    "Track order status and settlement",
                                    "View compliance documents & reports",
                                    "Receive distribution notifications"
                                ].map((benefit, i) => (
                                    <li key={i} className="flex items-center gap-2.5 text-sm text-txt-muted">
                                        <CheckCircle2 className="w-[18px] h-[18px] text-primary-green shrink-0" />
                                        <span>{benefit}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>

                        {/* Regulated Card */}
                        <div className="bg-card border border-border-subtle rounded-[20px] p-6 flex flex-col gap-3">
                            <h3 className="text-base font-semibold text-white">Regulated Platform</h3>
                            <p className="text-sm text-txt-muted leading-relaxed">
                                OpenReal is a regulated tokenized real-world asset platform. Investor eligibility verification (KYC/AML) is required for all accounts. Actions are governed by applicable securities law.
                            </p>
                        </div>

                    </div>
                </div>
            </div>
        </div>
    );
}
