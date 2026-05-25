import type { Metadata } from "next";
import { backgroundImage } from "@/public/assets/auth";

export const metadata: Metadata = {
    title: {
        default: "Auth",
        template: "%s",
    },
};

export default function AuthLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <div
            className="relative min-h-screen w-full flex items-center justify-center overflow-hidden"
            style={{
                backgroundColor: "var(--auth-bg-base)",
                backgroundImage: [
                    `url(${backgroundImage})`,
                    "radial-gradient(700px 380px at 50% 92%, var(--auth-bg-glow) 0%, rgba(81, 112, 150, 0) 65%)",
                    "radial-gradient(1200px 700px at 50% 60%, rgba(0, 0, 0, 0) 0%, var(--auth-bg-vignette) 100%)",
                    "radial-gradient(900px 520px at 50% -140px, var(--auth-bg-glow-soft) 0%, rgba(81, 112, 150, 0) 60%)",
                    "linear-gradient(180deg, var(--auth-bg-top) 0%, var(--auth-bg-mid) 35%, var(--auth-bg-base) 100%)",
                ].join(", "),
                backgroundSize: "cover, auto, auto, auto, auto",
                backgroundPosition: "center, center, center, center, center",
            }}
        >
            {/* Subtle halo behind the card for depth */}
            <div
                className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[1200px] h-[900px] z-0 pointer-events-none opacity-40"
                style={{
                    background: "radial-gradient(ellipse at center, var(--auth-bg-glow) 0%, transparent 70%)",
                    filter: "blur(60px)",
                }}
            />

            {/* Page content */}
            <div className="relative z-10 w-full px-4 py-12 pt-0">
                {children}
            </div>
        </div>
    );
}
