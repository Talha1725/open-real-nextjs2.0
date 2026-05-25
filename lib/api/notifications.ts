import { AppNotification, PaginatedNotifications } from "@/types/notifications";
import { authGet, authRequest } from "@/lib/api/auth-get";

export const getUnreadNotificationCount = async (): Promise<number> => {
    try {
        const data = await authGet<{ count: number }>("/notifications/unread-count");
        return data.count;
    } catch (error) {
        console.error("Error fetching unread notification count", error);
        return 0; // Graceful fallback
    }
};

export const getNotifications = async (
    page: number = 1,
    limit: number = 20
): Promise<PaginatedNotifications | null> => {
    try {
        const data = await authGet<PaginatedNotifications>(`/notifications?page=${page}&limit=${limit}`);
        return data;
    } catch (error) {
        console.error("Error fetching notifications", error);
        return null; // Graceful fallback
    }
};

export const markNotificationAsRead = async (id: string): Promise<boolean> => {
    try {
        await authRequest<void>(`/notifications/${id}/read`, {
            method: "PATCH",
        });
        return true;
    } catch (error) {
        console.error("Error marking notification as read", error);
        return false;
    }
};

export const markAllNotificationsAsRead = async (): Promise<boolean> => {
    try {
        await authRequest<void>("/notifications/read-all", {
            method: "PATCH",
        });
        return true;
    } catch (error) {
        console.error("Error marking all notifications as read", error);
        return false;
    }
};

