import type { IconType } from "react-icons";
import { AiOutlineGold } from "react-icons/ai";
import { HiOutlineBanknotes } from "react-icons/hi2";
import { IoSearchOutline } from "react-icons/io5";
import { LuSquareActivity } from "react-icons/lu";

import {  MdOutlineInsertChart, MdOutlinePayments } from "react-icons/md";
import { RiBankLine } from "react-icons/ri";
import {
    TbBuildingSkyscraper,
    TbCoins,
    TbNews,
    TbWallet,
} from "react-icons/tb";

export type InvestorOverviewNavItem = {
    label: string;
    icon: IconType;
    kind: "path";
    path: string;
} | {
    label: string;
    icon: IconType;
    kind: "listings";
    /** Omit for the main screener (no ?category=). */
    category?: string;
};

export const INVESTOR_OVERVIEW_NAV: InvestorOverviewNavItem[] = [
    { label: "Market Overview", icon: MdOutlineInsertChart , kind: "path", path: "/overview" },
    { label: "News", icon: TbNews , kind: "path", path: "/news" },
    { label: "Asset Screener", icon: IoSearchOutline, kind: "path", path: "/asset-screener" },
    { label: "Stablecoins", icon: TbCoins, kind: "path", path: "/stablecoins" },
    { label: "U.S Treasuries", icon: RiBankLine , kind: "path", path: "/us-treasuries" },
    { label: "Non-U.S Govt Debt", icon: HiOutlineBanknotes , kind: "path", path: "/non-us-govt-debt" },
    { label: "Credit", icon: MdOutlinePayments , kind: "path", path: "/credit" },
    { label: "Commodities", icon: AiOutlineGold , kind: "path", path: "/commodities" },
    { label: "Institutional Funds", icon: TbWallet, kind: "path", path: "/institutional-funds" },


    { label: "Stocks", icon: LuSquareActivity , kind: "path", path: "/stocks" },
    { label: "Real Estate", icon: TbBuildingSkyscraper, kind: "path", path: "/real-estate" },
];

export function resolveInvestorNavHref(item: InvestorOverviewNavItem): string {
    if (item.kind === "path") return item.path;
    const q = item.category ? `?category=${encodeURIComponent(item.category)}` : "";
    return `/listings${q}`;
}

export function isInvestorNavActive(
    item: InvestorOverviewNavItem,
    pathname: string,
    categoryParam: string | null,
): boolean {
    if (item.kind === "path") {
        return pathname === item.path;
    }
    if (pathname !== "/listings") return false;
    if (item.category) return categoryParam === item.category;
    return categoryParam === null || categoryParam === "";
}
