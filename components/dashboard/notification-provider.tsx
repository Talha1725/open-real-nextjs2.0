"use client";

import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from "react";
import { useAuth } from "@/components/auth/auth-provider";
import { getUnreadNotificationCount } from "@/lib/api/notifications";
import { NotificationContextType } from '@/types/notifications'

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

const POLLING_INTERVAL_MS = 60000; // 60 seconds

export function NotificationProvider({ children }: { children: React.ReactNode }) {
    const { isAuthenticated, user } = useAuth();
    const [unreadCount, setUnreadCount] = useState<number>(0);
    const intervalRef = useRef<NodeJS.Timeout | null>(null);

    const refreshUnreadCount = useCallback(async () => {
        if (!isAuthenticated || !user) return;
        const count = await getUnreadNotificationCount();
        setUnreadCount(count);
    }, [isAuthenticated, user]);

    // Initial fetch and polling setup
    useEffect(() => {
        if (isAuthenticated && user) {
            // Fetch immediately on mount or re-authentication
            refreshUnreadCount();

            // Set up polling
            intervalRef.current = setInterval(refreshUnreadCount, POLLING_INTERVAL_MS);
        } else {
            // Clear interval and reset count if logged out
            if (intervalRef.current) {
                clearInterval(intervalRef.current);
            }
            setUnreadCount(0);
        }

        return () => {
            if (intervalRef.current) {
                clearInterval(intervalRef.current);
            }
        };
    }, [isAuthenticated, user, refreshUnreadCount]);

    const decrementCount = useCallback(() => {
        setUnreadCount((prev) => Math.max(0, prev - 1));
    }, []);

    const clearCount = useCallback(() => {
        setUnreadCount(0);
    }, []);

    return (
        <NotificationContext.Provider value={{
            unreadCount,
            setUnreadCount,
            refreshUnreadCount,
            decrementCount,
            clearCount
        }}>
            {children}
        </NotificationContext.Provider>
    );
}

export function useNotification() {
    const context = useContext(NotificationContext);
    if (context === undefined) {
        throw new Error("useNotification must be used within a NotificationProvider");
    }
    return context;
}
