import {
    adminNavItems,
    authenticatedNavItems,
    buyerNavItems,
    issuerNavItems,
    navItems,
    superAdminNavItems,
} from "@/lib/constants/navigation";
import type { NavItem } from "@/types/overview";
import type { UserRole } from "@/types/auth";

type PortalNavigationArgs = {
    pathname: string;
    isAuthenticated: boolean;
    isAdmin: boolean;
    isIssuer: boolean;
    isSuperAdmin: boolean;
    userRole?: UserRole;
};

type PortalNavigationContext = {
    currentNavItems: NavItem[];
    homeHref: string;
    portalLabel: string;
    isInvestorOverviewPortal: boolean;
};

export function resolvePortalNavigation({
    pathname,
    isAuthenticated,
    isAdmin,
    isIssuer,
    isSuperAdmin,
    userRole,
}: PortalNavigationArgs): PortalNavigationContext {
    let currentNavItems = navItems;
    let homeHref = "/overview";
    let portalLabel = "Public Portal";
    let isInvestorOverviewPortal = false;

    const isBuyer = pathname.startsWith("/buyer");
    const isStaffPortal = Boolean(isAuthenticated && (isSuperAdmin || isAdmin || isIssuer));

    if (isBuyer && isAuthenticated) {
        currentNavItems = buyerNavItems;
        homeHref = "/buyer/home";
        portalLabel = "Buyer Portal";
    } else if (isStaffPortal) {
        if (isSuperAdmin) {
            currentNavItems = superAdminNavItems;
            homeHref = "/super-admin";
            portalLabel = "Super Admin";
        } else if (isAdmin) {
            currentNavItems = adminNavItems;
            homeHref = "/admin";
            portalLabel = "Tenant Admin";
        } else {
            currentNavItems = issuerNavItems;
            homeHref = "/issuer/dashboard";
            portalLabel = "Issuer Portal";
        }
    } else if (!isAuthenticated) {
        currentNavItems = navItems;
        homeHref = "/overview";
        portalLabel = "Public Portal";
        isInvestorOverviewPortal = true;
    } else {
        currentNavItems = authenticatedNavItems;
        homeHref = userRole === "VERIFIED" ? "/home/verified" : "/home";
        portalLabel = "Investor Portal";
    }

    return {
        currentNavItems,
        homeHref,
        portalLabel,
        isInvestorOverviewPortal,
    };
}
