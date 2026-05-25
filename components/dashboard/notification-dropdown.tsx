"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeftRight, ShieldCheck, Info, CheckCircle2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useNotification } from "@/components/dashboard/notification-provider";
import { AppNotification } from "@/types/notifications";
import { getNotifications, markAllNotificationsAsRead, markNotificationAsRead } from "@/lib/api/notifications";
import { cn, getRelativeTime } from "@/lib/utils";
import { NotificationDropdownProps } from '@/types/notifications'


export function NotificationDropdown({ onClose }: NotificationDropdownProps) {
    const router = useRouter();
    const { unreadCount, clearCount, decrementCount, refreshUnreadCount } = useNotification();
    const [notifications, setNotifications] = useState<AppNotification[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        let isMounted = true;
        const fetchList = async () => {
            setIsLoading(true);
            const res = await getNotifications(1, 20);
            if (isMounted) {
                if (res && res.data) {
                    setNotifications(res.data);
                }
                setIsLoading(false);
            }
        };

        fetchList();

        return () => { isMounted = false; };
    }, []);

    const handleMarkAllRead = async () => {
        const success = await markAllNotificationsAsRead();
        if (success) {
            setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
            clearCount();
        }
    };

    const handleItemClick = async (n: AppNotification) => {
        if (!n.isRead) {
            // Optimistic update locally
            setNotifications(prev => prev.map(item => item.id === n.id ? { ...item, isRead: true } : item));
            decrementCount();

            // Fire to backend
            const success = await markNotificationAsRead(n.id);
            if (!success) {
                // If failed, we should probably rollback, but optimistic is standard.
                // Re-sync unread count:
                refreshUnreadCount();
            }
        }

        const transferId = typeof n.metadata?.transferId === 'string' ? n.metadata.transferId : null;
        if (transferId) {
            const adminTypes = ['PAYMENT_EVIDENCE_SUBMITTED'];
            router.push(adminTypes.includes(n.type) ? `/admin/transfers/${transferId}` : `/transfer-hub/${transferId}`);
            onClose();
        }
    };

    const getIconForType = (type: string) => {
        switch (type) {
            case 'TRANSFER_UPDATE':
            case 'PAYMENT_EVIDENCE_SUBMITTED':
            case 'PAYMENT_EVIDENCE_REJECTED':
            case 'TRANSFER_COMPLETED':
                return <ArrowLeftRight size={16} className="text-blue-500" />;
            case 'COMPLIANCE':
                return <ShieldCheck size={16} className="text-green-500" />;
            case 'SYSTEM':
            default:
                return <Info size={16} className="text-gray-400" />;
        }
    };

    const getIconBgForType = (type: string) => {
        switch (type) {
            case 'TRANSFER_UPDATE':
            case 'PAYMENT_EVIDENCE_SUBMITTED':
            case 'PAYMENT_EVIDENCE_REJECTED':
            case 'TRANSFER_COMPLETED':
                return 'bg-blue-500/20';
            case 'COMPLIANCE':
                return 'bg-green-500/20';
            case 'SYSTEM':
            default:
                return 'bg-gray-500/20';
        }
    };

    return (
        <div className="absolute right-0 top-12 mt-2 w-[340px] bg-card border border-border-subtle rounded-xl shadow-2xl shadow-black/80 z-50 overflow-hidden animate-in slide-in-from-top-2 fade-in duration-200">
            <div className="p-4 border-b border-border-subtle flex items-center justify-between bg-white/[0.02]">
                <h3 className="font-semibold text-white">Notifications</h3>
                {unreadCount > 0 && (
                    <span className="text-xs text-primary-base font-medium bg-primary-base/10 px-2.5 py-0.5 rounded-full border border-primary-base/20">
                        {unreadCount} New
                    </span>
                )}
            </div>

            <div className="flex flex-col max-h-[350px] overflow-y-auto custom-scrollbar">
                {isLoading ? (
                    <div className="p-8 flex justify-center items-center">
                        <Loader2 className="animate-spin text-primary-base" />
                    </div>
                ) : notifications.length === 0 ? (
                    <div className="p-8 flex flex-col items-center justify-center text-center gap-2">
                        <CheckCircle2 size={32} className="text-txt-placeholder/30" />
                        <p className="text-sm text-txt-placeholder">You&apos;re all caught up!</p>
                    </div>
                ) : (
                    notifications.map((n) => (
                        <div
                            key={n.id}
                            onClick={() => handleItemClick(n)}
                            className={cn(
                                "p-4 border-b border-border-subtle hover:bg-white/[0.04] cursor-pointer transition-colors flex gap-3",
                                !n.isRead ? "bg-primary-base/5" : ""
                            )}
                        >
                            <div className={cn("mt-0.5 rounded-full w-8 h-8 flex items-center justify-center shrink-0", getIconBgForType(n.type))}>
                                {getIconForType(n.type)}
                            </div>
                            <div className="flex flex-col gap-1 w-full">
                                <div className="flex justify-between items-start w-full">
                                    <p className={cn("text-sm font-medium", !n.isRead ? "text-white" : "text-white/80")}>
                                        {n.title}
                                    </p>
                                    {!n.isRead && <span className="w-2 h-2 rounded-full bg-primary-base mt-1.5 shrink-0" />}
                                </div>
                                <p className="text-xs text-txt-muted line-clamp-2 leading-relaxed">{n.body}</p>
                                <span className="text-[10px] text-txt-placeholder mt-1 font-medium tracking-wide uppercase">
                                    {getRelativeTime(n.createdAt)}
                                </span>
                            </div>
                        </div>
                    ))
                )}
            </div>

            {notifications.length > 0 && unreadCount > 0 && (
                <div className="p-3 border-t border-border-subtle bg-card/60">
                    <Button variant="ghost" className="w-full text-sm text-primary-base hover:text-primary-base/80 hover:bg-white/5" onClick={handleMarkAllRead}>
                        Mark all as read
                    </Button>
                </div>
            )}
        </div>
    );
}
