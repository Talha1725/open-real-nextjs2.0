"use client";

import { useState, useRef, useEffect } from "react";
import { SearchInput } from "@/components/dashboard/search-input";
import { Button } from "@/components/ui/button";
import { Drawer, DrawerBody, DrawerContent, DrawerFooter, DrawerHeader, useDisclosure } from "@heroui/react";
import Image from "next/image";
import Link from "next/link";
import { X, Bell, ChevronDown, LogOut, TriangleAlert } from "lucide-react";
import { NotificationDropdown } from "@/components/dashboard/notification-dropdown";
import { useAuth } from "@/components/auth/auth-provider";
import { useTenant } from "@/components/tenant/tenant-provider";
import { useNotification } from "@/components/dashboard/notification-provider";
import { cn } from "@/lib/utils";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useToast } from "@/components/ui/toast";
import { sanitizeSearchQuery } from "@/lib/frontend-search";
import type { HeaderSearchFormProps } from "@/types/components";
import { resolvePortalNavigation } from "@/lib/portal-navigation";
import {
    INVESTOR_OVERVIEW_NAV,
    isInvestorNavActive,
    resolveInvestorNavHref,
} from "@/lib/constants/investor-overview-nav";
import { useTenantConfig } from "@/lib/hooks/use-tenant-config";

function HeaderSearchForm({ initialQuery, onSubmitSearch }: HeaderSearchFormProps) {
    const [searchQuery, setSearchQuery] = useState(initialQuery);

    const handleSearchSubmit = () => {
        onSubmitSearch(searchQuery);
    };

    return (
        <form
            className="hidden md:block flex-1 md:max-w-[180px] lg:max-w-md "
            role="search"
            onSubmit={(event) => {
                event.preventDefault();
                handleSearchSubmit();
            }}
        >
            <SearchInput
                value={searchQuery}
                onChange={setSearchQuery}
                onSubmit={handleSearchSubmit}
                submitLabel="Run header search"
            />
        </form>
    );
}

export function Header() {
    const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
    const { logoUrl, tenantName } = useTenantConfig();

    const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
    const notificationsRef = useRef<HTMLDivElement>(null);
    const { isOpen: isMenuOpen, onOpen: onMenuOpen, onClose: onMenuClose, onOpenChange: onMenuOpenChange } = useDisclosure();

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (notificationsRef.current && !notificationsRef.current.contains(event.target as Node)) {
                setIsNotificationsOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const { isAuthenticated, logout, user, isAdmin, isIssuer, isSuperAdmin } = useAuth();
    const { config } = useTenant();
    const { unreadCount } = useNotification();
    const pathname = usePathname();
    const router = useRouter();
    const searchParams = useSearchParams();
    const { toast } = useToast();
    const categoryParam = searchParams.get("category");
    const { currentNavItems, homeHref, isInvestorOverviewPortal } = resolvePortalNavigation({
        pathname,
        isAuthenticated,
        isAdmin,
        isIssuer,
        isSuperAdmin,
        userRole: user?.role,
    });

    const getStatusStyles = (status: string | undefined) => {
        const s = (status || "").toLowerCase();
        if (s === "failed") return "text-error-base bg-error-base/10 border-error-base/20";
        if (s === "active" || s === "success") return "text-success-base bg-success-base/10 border-success-base/20";
        return "text-warning-base bg-warning-base/10 border-warning-base/20";
    };

    const displayStatus = user?.status || "Not Started";
    const showVerificationBadge =
        isAuthenticated &&
        !isAdmin &&
        !isIssuer &&
        !isSuperAdmin &&
        user?.role !== "VERIFIED";
    const currentQuery = searchParams.get("q") ?? "";
    const searchFormKey = `${pathname}:${currentQuery}`;
    const mobileNavItems = isInvestorOverviewPortal
        ? INVESTOR_OVERVIEW_NAV.map((item) => ({
            label: item.label,

            href: resolveInvestorNavHref(item),
            icon: item.icon,
            isActive: isInvestorNavActive(item, pathname, categoryParam),
        }))
        : currentNavItems.map((item) => {
            const isHomeItem =
                item.label === "Market Overview" ||
                item.label === "Home" ||
                item.label === "Dashboard" ||
                item.label === "Platform";
            const href = isHomeItem ? homeHref : item.href;

            return {
                label: item.label,
                href,
                icon: item.icon,
                isActive: pathname === href,
            };
        });

    const handleSearchSubmit = (rawQuery: string) => {
        const normalizedQuery = sanitizeSearchQuery(rawQuery);

        if (!normalizedQuery) {
            toast({
                title: "Search query required",
                description: "Enter a keyword to search the platform.",
                variant: "warning",
            });
            return;
        }

        const params = new URLSearchParams({ q: normalizedQuery });
        router.push(`/search?${params.toString()}`);
    };

    return (
        <header className="h-18 flex items-center border-b border-border-subtle sticky top-0 bg-card md:bg-transparent z-[100]">
            <div className="w-full px-4 md:px-6 flex items-center justify-between">
                {/* Mobile Branding */}
                <div className="flex md:hidden items-center gap-2">
                    <Link href={homeHref}>
                        <div className="w-8 h-8 relative">
                            <Image
                                src={config?.branding?.logoUrl || "/logo.svg"}
                                alt={config?.tenant?.name || "OpenReal"}
                                fill
                                className="object-contain"
                            />
                        </div>
                    </Link>
                </div>

                <HeaderSearchForm
                    key={searchFormKey}
                    initialQuery={currentQuery}
                    onSubmitSearch={handleSearchSubmit}
                />

                <div className="flex items-center gap-3 md:gap-4 self-center">
                    <div className="hidden md:flex items-center gap-4 self-center">
                        {!isAuthenticated ? (
                            <>
                                <Button
                                    asChild
                                    variant="ghost"
                                    className="h-[46px] px-4 gap-2.5 border border-primary-base bg-white/5 rounded-xl hover:bg-primary-base/5 text-white text-sm font-semibold"
                                >
                                    <Link href="/auth/login">
                                        <div className="relative w-6 h-4">
                                            <Image
                                                src="/assets/public-portal/profile-Icon.svg"
                                                alt="Profile"
                                                fill
                                                className="object-contain"
                                            />
                                        </div>
                                        Login
                                    </Link>
                                </Button>
                                <Button asChild variant="primary" className="h-11 px-4 rounded-[10px] text-sm font-semibold">
                                    <Link href="/auth/register">
                                        Create Account
                                    </Link>
                                </Button>
                            </>
                        ) : (
                            <div className="flex items-center gap-2.5">
                                {/* <Button may be used in future.
                                    variant="ghost"
                                    size="icon"
                                    className="w-10 h-10 rounded-[10px] border border-border-subtle bg-card/40 text-txt-muted hover:text-white hover:bg-white/5"
                                    onClick={() => {
                                        const nextTheme = theme === "dark" ? "light" : "dark";
                                        setTheme(nextTheme);
                                        document.documentElement.classList.toggle("light-mode", nextTheme === "light");
                                        // toast({. may be used in future
                                        //     title: "Theme Mode Changed",
                                        //     description: `Switched to ${nextTheme} mode.`,
                                        // });
                                    }}
                                >
                                    {theme === "dark" ? <Moon size={18} /> : <Sun size={18} />}
                                </Button> */}

                                {showVerificationBadge ? (
                                    <Link
                                        href="/account/verification"
                                        className="hidden md:inline-flex h-10 items-center gap-2 rounded-full border border-warning-base px-4 text-sm font-medium text-warning-base transition-colors hover:bg-warning-base/10"
                                    >
                                        <TriangleAlert size={14} />
                                        <span>Verification Required</span>
                                    </Link>
                                ) : null}

                                <div className="relative" ref={notificationsRef}>
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className={cn(
                                            "w-10 h-10 rounded-[10px] border border-border-subtle bg-card/40 transition-colors",
                                            isNotificationsOpen ? "text-white bg-white/10" : "text-txt-muted hover:text-white hover:bg-white/5"
                                        )}
                                        onClick={() => setIsNotificationsOpen((prev) => !prev)}
                                    >
                                        <Bell size={18} />
                                        {/* Notification unread indicator */}
                                        {unreadCount > 0 && (
                                            <span className="absolute top-1.5 right-1.5 w-4 h-4 bg-error-base text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                                                {unreadCount > 99 ? '99+' : unreadCount}
                                            </span>
                                        )}
                                    </Button>

                                    {/* Dropdown Panel */}
                                    {isNotificationsOpen && (
                                        <NotificationDropdown onClose={() => setIsNotificationsOpen(false)} />
                                    )}
                                </div>

                                <div className="flex items-center gap-2.5 pl-1.5">
                                    <div className="w-10 h-10 rounded-full border border-border-subtle overflow-hidden bg-card/60 flex items-center justify-center">
                                        <Image
                                            src="/assets/public-portal/profile-Icon.svg"
                                            alt="Profile"
                                            width={20}
                                            height={20}
                                        />
                                    </div>
                                    <div className="hidden lg:flex flex-col items-start">
                                        <span className="text-white text-[12px] font-semibold leading-tight">
                                            {user?.fullName || "Member"}
                                        </span>
                                        <span className={cn(
                                            "text-[10px] leading-tight border rounded-full px-1.5 py-0.5 mt-0.5 font-bold uppercase tracking-wider",
                                            getStatusStyles(user?.status)
                                        )}>
                                            {displayStatus}
                                        </span>
                                    </div>
                                    <div className="relative">
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            onClick={() => setIsProfileMenuOpen((prev) => !prev)}
                                            className="w-6 h-6 text-white hover:bg-white/10 rounded-lg transition-all"
                                        >
                                            <ChevronDown size={14} strokeWidth={3} />
                                        </Button>
                                        {isProfileMenuOpen && (
                                            <div className="absolute right-0 mt-2 w-32 rounded-xl border border-border-subtle bg-card p-1.5 shadow-lg z-[120]">
                                                <Button
                                                    variant="ghost"
                                                    onClick={() => {
                                                        setIsProfileMenuOpen(false);
                                                        logout();
                                                    }}
                                                    className="w-full h-9 justify-start text-sm text-white/80 hover:text-white"
                                                >
                                                    Logout
                                                </Button>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>

                    {!isAuthenticated ? (
                        <div className="flex md:hidden items-center gap-2">
                            <Button
                                asChild
                                variant="ghost"
                                className="h-9 px-3 border border-primary-base bg-white/5 rounded-xl hover:bg-primary-base/5 text-white text-xs font-semibold"
                            >
                                <Link href="/auth/login">Login</Link>
                            </Button>
                            <Button
                                asChild
                                variant="primary"
                                className="h-9 px-3 rounded-xl text-xs font-semibold"
                            >
                                <Link href="/auth/register">Create</Link>
                            </Button>
                        </div>
                    ) : null}

                    {/* Mobile Menu Icon */}
                    <Button
                        variant="ghost"
                        size="icon"
                        className="md:hidden w-10 h-10 p-0 relative z-[110] hover:bg-transparent"
                        onClick={isMenuOpen ? onMenuClose : onMenuOpen}
                        aria-label={isMenuOpen ? "Close menu" : "Open menu"}
                    >
                        {isMenuOpen ? (
                            <div className="w-10 h-10 bg-primary-base rounded-xl flex items-center justify-center shadow-lg shadow-primary-base/20 transition-all active:scale-95">
                                <X className="w-6 h-6 text-white" />
                            </div>
                        ) : (
                            <div className="w-10 h-10 relative transition-all active:scale-95">
                                <Image
                                    src="/assets/harm-burger.svg"
                                    alt="Menu"
                                    fill
                                    className="object-contain"
                                />
                            </div>
                        )}
                    </Button>
                </div>
            </div>

            <Drawer
                isOpen={isMenuOpen}
                onOpenChange={onMenuOpenChange}
                placement="left"
                scrollBehavior="inside"
                backdrop="blur"
                className="md:hidden"
                classNames={{
                    base: "max-w-full h-full",
                    backdrop: "md:hidden bg-black/20",
                    closeButton: "right-4 top-4 z-10",
                }}
            >
                <DrawerContent className="bg-card border-l border-border-subtle shadow-[0_0_104px_color-mix(in_srgb,var(--color-primary)_28%,transparent)]">
                    {(onClose) => (
                        <>
                            <div className="absolute inset-0 light-blue-gradient opacity-50 pointer-events-none" />
                            <DrawerHeader className="flex flex-col gap-1">
                                <Link href={homeHref} className="flex flex-col items-center gap-2 text-center">
                                    <div className="relative">
                                        <Image
                                            src={logoUrl}
                                            alt={tenantName}
                                            className="object-contain"
                                            height={71}
                                            width={88}
                                        />
                                    </div>

                                </Link>
                            </DrawerHeader>

                            <DrawerBody
                                className="relative z-10 px-4 py-5"
                                style={{ paddingBottom: "calc(1.5rem + env(safe-area-inset-bottom))" }}
                            >


                                <nav className="flex flex-col gap-2">
                                    {mobileNavItems.map((item) => {
                                        const Icon = item.icon;

                                        return (
                                            <Link
                                                key={item.label}
                                                href={item.href}
                                                className={cn(
                                                    "flex items-center gap-3 px-4 py-3 rounded-xl transition-colors text-white group",
                                                    item.isActive ? "bg-white/10" : "hover:bg-white/5",
                                                )}
                                                onClick={onClose}
                                            >
                                                <div
                                                    className={cn(
                                                        "w-10 h-10 rounded-lg flex items-center justify-center transition-colors shrink-0",
                                                        item.isActive
                                                            ? "bg-primary-base/20 text-primary-base"
                                                            : "bg-white/5 text-txt-muted group-hover:text-primary-base",
                                                    )}
                                                >
                                                    {typeof Icon === "string" ? (
                                                        <Image
                                                            src={Icon}
                                                            alt={item.label}
                                                            width={20}
                                                            height={20}
                                                            className="object-contain"
                                                        />
                                                    ) : (
                                                        <Icon size={20} className="shrink-0" />
                                                    )}
                                                </div>
                                                <span className="text-sm font-bold">{item.label}</span>
                                            </Link>
                                        );
                                    })}
                                </nav>
                                <DrawerFooter className="flex flex-col">
                                    {!isAuthenticated ? (
                                        <div className="grid grid-cols-2 gap-2 pb-3">
                                            <Button
                                                asChild
                                                variant="ghost"
                                                className="h-10 rounded-xl border border-white/10 bg-white/5 text-white font-semibold"
                                                onClick={onClose}
                                            >
                                                <Link href="/auth/login">Login</Link>
                                            </Button>
                                            <Button
                                                asChild
                                                variant="primary"
                                                className="h-10 rounded-xl font-semibold"
                                                onClick={onClose}
                                            >
                                                <Link href="/auth/register">Sign up</Link>
                                            </Button>
                                        </div>
                                    ) : null}

                                    {isAuthenticated ? (
                                        <>
                                            <div className="h-px bg-white/10 my-3" />
                                            <Button
                                                variant="ghost"
                                                className="h-11 w-full justify-start gap-3 px-4 rounded-xl hover:bg-white/5 text-white"
                                                onClick={() => {
                                                    onClose();
                                                    logout();
                                                }}
                                            >
                                                <div className="w-10 h-10 rounded-lg bg-white/5 flex items-center justify-center text-txt-muted shrink-0">
                                                    <LogOut size={20} />
                                                </div>
                                                <span className="text-sm font-bold">Logout</span>
                                            </Button>
                                        </>
                                    ) : null}
                                </DrawerFooter>

                            </DrawerBody>
                        </>
                    )}
                </DrawerContent>
            </Drawer>
        </header>

    );
}
