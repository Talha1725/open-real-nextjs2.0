"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "./auth-provider";
import { useTenant } from "@/components/tenant/tenant-provider";
import { RouteGuardProps } from "@/types/auth";

export function RouteGuard({
    children,
    requiredRole,
    requiredFeature,
    redirectUrl = "/auth/login",
}: RouteGuardProps) {
    const { user, isAuthenticated, isLoading } = useAuth();
    const { features } = useTenant();
    const router = useRouter();

    useEffect(() => {
        if (isLoading) return;

        if (!isAuthenticated) {
            router.push(redirectUrl);
            return;
        }

        if (requiredRole) {
            const roles = Array.isArray(requiredRole) ? requiredRole : [requiredRole];
            if (user && !roles.includes(user.role)) {
                router.push("/home");
            }
        }

        if (requiredFeature && !features[requiredFeature]) {
            router.push("/home");
            return;
        }
    }, [isAuthenticated, isLoading, user, requiredRole, requiredFeature, features, router, redirectUrl]);

    if (isLoading || !isAuthenticated) {
        return (
            <div className="flex items-center justify-center min-h-screen bg-card">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-base"></div>
            </div>
        );
    }

    // Fix H-1: Role check in render to prevent useEffect flash
    if (requiredRole) {
        const roles = Array.isArray(requiredRole) ? requiredRole : [requiredRole];
        if (user && !roles.includes(user.role)) {
            return null;
        }
    }

    // Feature check in render
    if (requiredFeature && !features[requiredFeature]) {
        return null;
    }

    return <>{children}</>;
}
