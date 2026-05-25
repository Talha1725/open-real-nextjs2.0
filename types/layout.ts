import { LucideIcon } from "lucide-react";
import { ReactNode } from "react";

export interface NavItem {
    icon: LucideIcon;
    href: string;
    label: string;
}

export interface DashboardLayoutProps {
    children: ReactNode;
}
