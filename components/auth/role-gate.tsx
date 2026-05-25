"use client";

import React from "react";
import { useAuth } from "./auth-provider";
import { useTenant } from "@/components/tenant/tenant-provider";
import type { RoleGateProps } from "@/types/auth";

export function RoleGate({
    children,
    requiredRole,
    requiredFeature,
    fallback = null,
}: RoleGateProps) {
    const { user, isAuthenticated, isLoading } = useAuth();
    const { features } = useTenant();

    const hasRole = React.useMemo(() => {
        if (!requiredRole) return true;
        if (!user) return false;

        const roles = Array.isArray(requiredRole) ? requiredRole : [requiredRole];
        return roles.includes(user.role);
    }, [user, requiredRole]);

    const hasFeature = React.useMemo(() => {
        if (!requiredFeature) return true;
        return !!features[requiredFeature];
    }, [features, requiredFeature]);

    if (isLoading) {
        return null;
    }

    if (!isAuthenticated || !hasRole || !hasFeature) {
        return <>{fallback}</>;
    }

    return <>{children}</>;
}
