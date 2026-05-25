import { BookOpen, HelpCircle, Home, UserRound, Users } from "lucide-react";
import { book, home, legal, listings, portfolio, settings, support, transferHub, complianceMonitor, opportunityReview, kycQueue, kybQueue, auditLog } from "@/public/assets/side-bar"
import {
    home as adminHome,
    kybQueue as adminKybQueue,
    kycQueue as adminKycQueue,
    opportunityReview as adminOpportunityReview,
    requestMonitor as adminRequestMonitor,
    auditLog as adminAuditLog,
} from "@/public/assets/admin-portal/side-bar";
import { NavItem } from "@/types/overview";

export const navItems: NavItem[] = [
    { icon: home, href: "/overview", label: "Market Overview" },
    { icon: book, href: "/news", label: "News" },
    { icon: book, href: "/education", label: "Education" },
    { icon: legal, href: "/legal", label: "Legal" },
];

export const authenticatedNavItems: NavItem[] = [
    { icon: home, href: "/home", label: "Home" },
    { icon: listings, href: "/listings", label: "Listings" },
    { icon: portfolio, href: "/portfolio", label: "Portfolio" },
    { icon: transferHub, href: "/transfer-hub", label: "Transfer Hub" },
    { icon: complianceMonitor, href: "/buyer/transfer-invitations", label: "Transfer Invitations" },
    { icon: settings, href: "/account", label: "Account Settings" },
    { icon: support, href: "/support", label: "Support" },
];

export const issuerNavItems: NavItem[] = [
    { icon: home, href: "/issuer/dashboard", label: "Dashboard", requiredRole: "ISSUER" },
    { icon: opportunityReview, href: "/issuer/opportunities", label: "Opportunity Review", requiredRole: "ISSUER" },
    { icon: transferHub, href: "/issuer/transfer", label: "Transfer Queue", requiredRole: "ISSUER" },
    { icon: UserRound, href: "/issuer/profile", label: "Profile", requiredRole: "ISSUER" },
    { icon: HelpCircle, href: "/issuer/support", label: "Support", requiredRole: "ISSUER" },
];

export const adminNavItems: NavItem[] = [
    { icon: home, href: "/admin", label: "Dashboard", requiredRole: "ADMIN" },
    { icon: adminKycQueue, href: "/admin/kyc", label: "KYC Queue", requiredRole: "ADMIN" },
    { icon: Users, href: "/admin/users", label: "User Management", requiredRole: "ADMIN" },
    { icon: kybQueue, href: "/admin/kyb", label: "KYB Queue", requiredRole: "ADMIN" },
    { icon: opportunityReview, href: "/admin/opportunities", label: "Opportunity Review", requiredRole: "ADMIN" },
    { icon: adminRequestMonitor, href: "/admin/requests", label: "Request Monitor", requiredRole: "ADMIN" },
    { icon: complianceMonitor, href: "/admin/transfers", label: "Transfer monitor", requiredRole: "ADMIN" },
    { icon: auditLog, href: "/admin/audit", label: "Audit Log", requiredRole: "ADMIN" },
    { icon: settings, href: "/admin/settings", label: "Settings", requiredRole: "ADMIN" },
];

export const superAdminNavItems: NavItem[] = [
    { icon: adminHome, href: "/super-admin", label: "Platform", requiredRole: "SUPER_ADMIN" },
    { icon: listings, href: "/super-admin/tenants", label: "Tenants", requiredRole: "SUPER_ADMIN" },
    { icon: adminKycQueue, href: "/super-admin/platform", label: "Health", requiredRole: "SUPER_ADMIN" },
    { icon: adminOpportunityReview, href: "/super-admin/platform/jobs", label: "Job Queues", requiredRole: "SUPER_ADMIN" },
    { icon: adminAuditLog, href: "/super-admin/platform/logs", label: "Audit Logs", requiredRole: "SUPER_ADMIN" },
    { icon: settings, href: "/super-admin/billing", label: "Billing", requiredRole: "SUPER_ADMIN" },
];

export const buyerNavItems: NavItem[] = [
    { icon: home, href: "/buyer/home", label: "Home" },
    { icon: portfolio, href: "/buyer/portfolio", label: "Portfolio" },
    { icon: transferHub, href: "/buyer/transfer", label: "Transfer" },
    { icon: UserRound, href: "/buyer/profile", label: "Profile" },
];
