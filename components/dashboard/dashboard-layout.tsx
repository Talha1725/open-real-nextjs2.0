"use client";

import { Sidebar } from "./sidebar";
import { Header } from "./header";
import { DashboardLayoutProps } from "@/types/layout";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Footer } from "./footer";
import { useAuth } from "@/components/auth/auth-provider";

export function DashboardLayout({ children }: DashboardLayoutProps) {
    const { isAuthenticated } = useAuth();
    return (
        <TooltipProvider>
            <div className="flex min-h-screen flex-col overflow-hidden text-foreground font-sans selection:bg-primary-base/30 md:h-screen md:flex-row">
                <Sidebar />
                <div className="relative flex min-h-0 min-w-0 flex-1 flex-col bg-card">
                    {/* Refined Radial Glow (Top-Centered) */}
                    <div
                        className="absolute inset-0 pointer-events-none"
                        style={{
                            background:
                                "radial-gradient(circle at 50% 0%, rgba(74, 127, 193, 0.12) 0%, rgba(74, 127, 193, 0.02) 40%, transparent 100%)",
                        }}
                    />
                    <main className="z-50 flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
                        <Header />
                        <div className="hide-scrollbar min-h-0 min-w-0 flex-1 overflow-y-auto scroll-smooth">
                            {children}
                        </div>
                         {/* {isAuthenticated && <Footer />}  */}
                    </main>
                </div>
            </div>
        </TooltipProvider>
    );
}
