export type NotificationType =
  | "TRANSFER_UPDATE"
  | "SYSTEM"
  | "COMPLIANCE"
  | "PAYMENT_EVIDENCE_SUBMITTED"
  | "PAYMENT_EVIDENCE_REJECTED"
  | "TRANSFER_COMPLETED";

export interface AppNotification {
  id: string;
  tenantId: string;
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  metadata?: Record<string, unknown>;
  isRead: boolean;
  createdAt: string; // ISO Date String
}

export interface PaginatedNotifications {
  data: AppNotification[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface NotificationContextType {
  unreadCount: number;
  setUnreadCount: React.Dispatch<React.SetStateAction<number>>;
  refreshUnreadCount: () => Promise<void>;
  decrementCount: () => void;
  clearCount: () => void;
}

export interface NotificationDropdownProps {
  onClose: () => void;
}