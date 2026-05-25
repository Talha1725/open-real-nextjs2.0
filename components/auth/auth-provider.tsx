"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { logoutUser } from "@/lib/api/auth";
import { AUTH_ROUTES } from "@/lib/constants/routes";
import { AuthContextType, SafeUser } from "@/types/auth";
import { fetchMyProfile } from "@/lib/api/account";

const AuthContext = createContext<AuthContextType | undefined>(undefined);
const isProd = process.env.NODE_ENV === "production";
const AUTH_MARKER_COOKIE = `or_authenticated=true; path=/; sameSite=lax${isProd ? "; secure" : ""}`;
const AUTH_MARKER_COOKIE_CLEAR =
    `or_authenticated=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT${isProd ? "; secure" : ""}`;

function extractSafeUser(payload: SafeUser | { user: SafeUser }): SafeUser {
    return "user" in payload ? payload.user : payload;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
    const [user, setUser] = useState<SafeUser | null>(null);
    const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
    const [isLoading, setIsLoading] = useState<boolean>(true);
    const router = useRouter();

    useEffect(() => {
        // Hydration-safe auth sync: validate session via cookie-authenticated /users/me.
        (async () => {
            const hasAuthMarker = document.cookie.split("; ").some((row) => row.startsWith("or_authenticated="));
            if (!hasAuthMarker) {
                setIsLoading(false);
                return;
            }

            try {
                const me = await fetchMyProfile();
                const nextUser = extractSafeUser(me);
                setUser(nextUser);
                document.cookie = AUTH_MARKER_COOKIE;
                setIsAuthenticated(true);
            } catch {
                // Not authenticated (or session expired)
                document.cookie = AUTH_MARKER_COOKIE_CLEAR;
                setUser(null);
                setIsAuthenticated(false);
            } finally {
                setIsLoading(false);
            }
        })();
    }, []);
    const login = (userData: SafeUser) => {
        document.cookie = AUTH_MARKER_COOKIE;
        setUser(userData);
        setIsAuthenticated(true);
    };

    const updateUser = (updater: (prevUser: SafeUser | null) => SafeUser | null) => {
        setUser((prevUser) => {
            const nextUser = updater(prevUser);
            return nextUser;
        });
    };

    const logout = async () => {
        try {
            await logoutUser("");
        } catch (error) {
            console.error("Logout API call failed:", error);
        }
        document.cookie = AUTH_MARKER_COOKIE_CLEAR;
        setUser(null);
        setIsAuthenticated(false);
        router.push(AUTH_ROUTES.OVERVIEW);
    };

    const isVerified = user?.role === "VERIFIED";
    const isIssuer = user?.role === "ISSUER";
    const isAdmin = user?.role === "ADMIN";
    const isSuperAdmin = user?.role === "SUPER_ADMIN";

    return (
        <AuthContext.Provider value={{
            user,
            isAuthenticated,
            isLoading,
            isVerified,
            isIssuer,
            isAdmin,
            isSuperAdmin,
            login,
            updateUser,
            logout
        }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error("useAuth must be used within an AuthProvider");
    }
    return context;
}
