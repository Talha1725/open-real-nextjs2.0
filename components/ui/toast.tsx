"use client";

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { ToastContextType, ToastInput, ToastItem } from "@/types/components";
import { TOAST_VARIANT_COLORS } from "@/lib/constants/colors";

const ToastContext = createContext<ToastContextType | undefined>(undefined);

const DEFAULT_DURATION = 4000;

export function ToastProvider({ children }: { children: React.ReactNode }) {
    const [toasts, setToasts] = useState<ToastItem[]>([]);
    const timers = useRef<Map<string, number>>(new Map());

    const removeToast = useCallback((id: string) => {
        setToasts((prev) => prev.filter((toast) => toast.id !== id));
        const timer = timers.current.get(id);
        if (timer) {
            window.clearTimeout(timer);
            timers.current.delete(id);
        }
    }, []);

    const toast = useCallback(
        (input: ToastInput) => {
            const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
            const duration = input.duration ?? DEFAULT_DURATION;
            const nextToast: ToastItem = {
                id,
                title: input.title,
                description: input.description,
                variant: input.variant ?? "info",
                duration,
            };

            setToasts((prev) => [...prev, nextToast].slice(-4));

            if (duration > 0) {
                const timer = window.setTimeout(() => removeToast(id), duration);
                timers.current.set(id, timer);
            }
        },
        [removeToast]
    );

    useEffect(() => {
        return () => {
            timers.current.forEach((timer) => window.clearTimeout(timer));
            timers.current.clear();
        };
    }, []);

    return (
        <ToastContext.Provider value={{ toast }}>
            {children}
            <Toaster toasts={toasts} onClose={removeToast} />
        </ToastContext.Provider>
    );
}

function Toaster({ toasts, onClose }: { toasts: ToastItem[]; onClose: (id: string) => void }) {
    return (
        <div className="fixed right-4 bottom-4 z-50 flex w-[340px] max-w-[90vw] flex-col gap-3">
            {toasts.map((toast) => {
                const accent = TOAST_VARIANT_COLORS[toast.variant];
                return (
                    <div
                        key={toast.id}
                        className="rounded-xl border border-white/10 bg-black/50 px-4 py-3 shadow-lg backdrop-blur-sm border-l-[3px]"
                        style={{ borderLeftColor: accent }}
                    >
                        <div className="flex items-start justify-between gap-3">
                            <div className="flex-1">
                                {toast.title && (
                                    <p className="text-sm font-semibold text-white">{toast.title}</p>
                                )}
                                <p className="text-sm text-txt-muted">{toast.description}</p>
                            </div>
                            <button
                                type="button"
                                onClick={() => onClose(toast.id)}
                                className="text-txt-muted transition-colors hover:text-white"
                                aria-label="Dismiss notification"
                            >
                                <X size={16} />
                            </button>
                        </div>
                    </div>
                );
            })}
        </div>
    );
}

export function useToast() {
    const context = useContext(ToastContext);
    if (!context) {
        throw new Error("useToast must be used within a ToastProvider");
    }
    return context;
}
