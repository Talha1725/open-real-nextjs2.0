"use client";

import { useEffect, useMemo, useState } from "react";
import { Loader2 } from "lucide-react";
import { MethodologyBar } from "@/components/dashboard/methodology-bar";
import { Button } from "@/components/ui/button";
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatCard } from "@/components/dashboard/stat-card";
import { MarketValueChart } from "@/components/public/market-value-chart";
import { fetchPublicAssetScreener } from "@/lib/api/market";
import { useLiveMarketContext } from "@/lib/hooks/use-live-market-context";
import type { NetValueFlowItem } from "@/components/dashboard/credit/netValueFlowChart";
import { FundManagerRankings, type FundManagerRankingRow } from "./fundmanagerRankings";
import { LiquidityProfileDistribution, type LiquidityProfileRow, type LiquidityProfileSummaryStat } from "./liquidityprofile-data";
import { NetFlowFlagData, type NetFlowJurisdictionRow } from "./netflow-flagdata";
import { InstitutionalFundsExplorerTable } from "./institutional-funds-explorer-table";
import type { InstitutionalFundsExplorerRow } from "@/types/institutional-funds-explorer";
import { TokenizedCommodityRow } from "../commodities/tokenized-commodities-universe-table";
import { AssetDistributionChart } from "../asset-distribution-chart";
import type { PublicAssetScreenerItem } from "@/types/market";


type HistoricalPoint = { date: string; totalValue: number };

const INSTITUTIONAL_SECTION = "institutional-funds";

const ALL_OPTION = [{ value: "all", label: "All" }];
const ASSET_TYPE_OPTIONS = [
    ...ALL_OPTION,
    { value: "fund", label: "Fund" },
    { value: "mining", label: "Mining" },
    { value: "structured", label: "Structured" },
    { value: "institutional", label: "Institutional" },
];
const NETWORK_OPTIONS = [
    ...ALL_OPTION,
    { value: "ethereum", label: "Ethereum" },
    { value: "solana", label: "Solana" },
    { value: "base", label: "Base" },
];
const ISSUER_OPTIONS = [
    ...ALL_OPTION,
    { value: "syrup", label: "Syrup" },
    { value: "blockstream", label: "Blockstream" },
    { value: "pkh", label: "PKH" },
    { value: "janus", label: "Janus" },
    { value: "stable-return", label: "Stable Return" },
    { value: "matrixdock", label: "Matrixdock" },
    { value: "onre", label: "OnRe" },
    { value: "apollo", label: "Apollo" },
];

function countryFlag(label: string) {
    const normalized = label.toLowerCase();
    const map: Record<string, string> = {
        "united states": "🇺🇸",
        usa: "🇺🇸",
        "united kingdom": "🇬🇧",
        uk: "🇬🇧",
        canada: "🇨🇦",
        germany: "🇩🇪",
        australia: "🇦🇺",
        brazil: "🇧🇷",
        france: "🇫🇷",
        china: "🇨🇳",
        japan: "🇯🇵",
        india: "🇮🇳",
        sweden: "🇸🇪",
        singapore: "🇸🇬",
        "south korea": "🇰🇷",
        "south africa": "🇿🇦",
    };
    return map[normalized] ?? "🌐";
}

const FUND_MANAGER_RANKINGS: FundManagerRankingRow[] = [
    { id: 1, rank: 1, manager: "BlackRock", subtitle: "3 funds · Money Market", initials: "BR", amount: 1_245_000, changePct: -0.05, bracket: "$0 - $100k" },
    { id: 2, rank: 2, manager: "Vanguard", subtitle: "5 funds · Index Funds", initials: "VW", amount: 1_245_000, changePct: 12.6, bracket: "$0 - $100k" },
    { id: 3, rank: 3, manager: "Fidelity", subtitle: "4 funds · Active Management", initials: "FS", amount: 1_245_000, changePct: 12.6, bracket: "$0 - $100k" },
    { id: 4, rank: 4, manager: "Schwab", subtitle: "3 funds · ETFs", initials: "SW", amount: 1_245_000, changePct: -0.05, bracket: "$0 - $100k" },
    { id: 5, rank: 5, manager: "T. Rowe Price", subtitle: "6 funds · Target Date", initials: "TP", amount: 1_245_000, changePct: 12.6, bracket: "$0 - $100k" },
    { id: 6, rank: 6, manager: "American Funds", subtitle: "2 funds · Balanced Funds", initials: "AM", amount: 1_245_000, changePct: -0.05, bracket: "$0 - $100k" },
];

const FUND_VALUE_DISTRIBUTION = [
    { label: "Money Market", value: 16.2, color: "#8b5cf6", valueDisplay: "16.2%" },
    { label: "Private Credit", value: 1.3, color: "#10b981", valueDisplay: "1.3%" },
    { label: "Gov. Securities", value: 22.8, color: "#f59e0b", valueDisplay: "22.8%" },
    { label: "Real Estate", value: 18.1, color: "#3b82f6", valueDisplay: "18.1%" },
    { label: "Diversified Income", value: 2.1, color: "#ec4899", valueDisplay: "2.1%" },
    { label: "Structured Products", value: 14.5, color: "#8b5cf6", valueDisplay: "14.5%" },
];

const LIQUIDITY_PROFILE_SUMMARY: LiquidityProfileSummaryStat[] = [
    { value: "$18.4B", label: "Total AUM" },
    { value: "54.3%", label: "Daily + Weekly", accentClassName: "text-[#3B82F6]" },
    { value: "142", label: "Funds tracked" },
];

const LIQUIDITY_PROFILE_ROWS: LiquidityProfileRow[] = [
    {
        id: "daily-1",
        label: "Daily",
        barWidthPct: 94,
        barColor: "#3B82F6",
        amountDisplay: "$7.22B",
        percentDisplay: "39.3%",
        fundsDisplay: "58 funds",
    },
    {
        id: "daily-2",
        label: "Daily",
        barWidthPct: 42,
        barColor: "#2F93C7",
        amountDisplay: "$7.22B",
        percentDisplay: "39.3%",
        fundsDisplay: "58 funds",
    },
    {
        id: "monthly",
        label: "Monthly",
        barWidthPct: 72,
        barColor: "#5B5BE0",
        amountDisplay: "$210.5B",
        percentDisplay: "34.2%",
        fundsDisplay: "450 funds",
    },
    {
        id: "weekly",
        label: "Weekly",
        barWidthPct: 78,
        barColor: "#10B981",
        amountDisplay: "$50.1B",
        percentDisplay: "28.7%",
        fundsDisplay: "120 funds",
    },
    {
        id: "quarterly",
        label: "Quarterly",
        barWidthPct: 38,
        barColor: "#D18A07",
        amountDisplay: "$50.1B",
        percentDisplay: "28.7%",
        fundsDisplay: "120 funds",
    },
    {
        id: "yearly",
        label: "Yearly",
        barWidthPct: 80,
        barColor: "#D64E4E",
        amountDisplay: "$2.5T",
        percentDisplay: "45.1%",
        fundsDisplay: "1,500 funds",
    },
];

const INSTITUTIONAL_FUNDS_EXPLORER_ROWS: InstitutionalFundsExplorerRow[] = [
    {
        id: "1",
        sortIndex: 1,
        fundName: "Tesla Tokenized Stock",
        fundSub: "Circle International",
        manager: "Backed Assets GmbH",
        strategy: "Precious Metals",
        totalValueB: 142.8,
        liquidity: "Daily",
        domicile: { code: "USA", label: "United States", flag: "🇺🇸" },
        structure: "Backed",
    },
    {
        id: "2",
        sortIndex: 2,
        fundName: "Adobe Tokenized Stock",
        fundSub: "Huobi",
        manager: "Mobile App Studios",
        strategy: "Precious Metals",
        totalValueB: 172.4,
        liquidity: "Daily",
        domicile: { code: "South Korea", label: "South Korea", flag: "🇰🇷" },
        structure: "Mobile App",
    },
    {
        id: "3",
        sortIndex: 3,
        fundName: "Spotify Tokenized Stock",
        fundSub: "Paxos",
        manager: "AI Development Group",
        strategy: "Precious Metals",
        totalValueB: 187.55,
        liquidity: "Quarterly",
        domicile: { code: "Japan", label: "Japan", flag: "🇯🇵" },
        structure: "AI Dev",
    },
    {
        id: "4",
        sortIndex: 4,
        fundName: "Netflix Tokenized Stock",
        fundSub: "Gemini",
        manager: "Cloud Storage Solutions",
        strategy: "Precious Metals",
        totalValueB: 158.75,
        liquidity: "Weekly",
        domicile: { code: "Australia", label: "Australia", flag: "🇦🇺" },
        structure: "Cloud",
    },
    {
        id: "5",
        sortIndex: 5,
        fundName: "Facebook Tokenized Stock",
        fundSub: "Coinbase",
        manager: "Sustainable Foods Corp.",
        strategy: "Precious Metals",
        totalValueB: 203.75,
        liquidity: "Annual",
        domicile: { code: "Brazil", label: "Brazil", flag: "🇧🇷" },
        structure: "Sustainable",
    },
    {
        id: "6",
        sortIndex: 6,
        fundName: "Zoom Tokenized Stock",
        fundSub: "Bittrex",
        manager: "Financial Insights LLC",
        strategy: "Precious Metals",
        totalValueB: 210.6,
        liquidity: "Daily",
        domicile: { code: "Germany", label: "Germany", flag: "🇩🇪" },
        structure: "Financial",
    },
    {
        id: "7",
        sortIndex: 7,
        fundName: "Twitter Tokenized Stock",
        fundSub: "Binance",
        manager: "Healthcare Dynamics",
        strategy: "Precious Metals",
        totalValueB: 218.9,
        liquidity: "Quarterly Review",
        domicile: { code: "India", label: "India", flag: "🇮🇳" },
        structure: "Healthcare",
    },
    {
        id: "8",
        sortIndex: 8,
        fundName: "NVIDIA Tokenized Stock",
        fundSub: "Bitfinex",
        manager: "Digital Marketing Hub",
        strategy: "Precious Metals",
        totalValueB: 225.75,
        liquidity: "Weekly",
        domicile: { code: "United Kingdom", label: "United Kingdom", flag: "🇬🇧" },
        structure: "Digital",
    },
    {
        id: "9",
        sortIndex: 9,
        fundName: "Microsoft Tokenized Stock",
        fundSub: "Bitstamp",
        manager: "Real Estate Ventures",
        strategy: "Silver",
        totalValueB: 285.75,
        liquidity: "Fortnightly",
        domicile: { code: "China", label: "China", flag: "🇨🇳" },
        structure: "Real Estate",
    },
    {
        id: "10",
        sortIndex: 10,
        fundName: "Apple Tokenized Stock",
        fundSub: "Blockchain Valual",
        manager: "Smart Home Technologies",
        strategy: "Gold",
        totalValueB: 150.25,
        liquidity: "Monthly",
        domicile: { code: "Canada", label: "Canada", flag: "🇨🇦" },
        structure: "Smart Home",
    },
    {
        id: "11",
        sortIndex: 11,
        fundName: "Amazon Tokenized Stock",
        fundSub: "Digital Currency Group",
        manager: "Cybersecurity Experts",
        strategy: "Precious Metals",
        totalValueB: 232.4,
        liquidity: "Bimonthly",
        domicile: { code: "South Africa", label: "South Africa", flag: "🇿🇦" },
        structure: "Cybersecurity",
    },
    {
        id: "12",
        sortIndex: 12,
        fundName: "Salesforce Tokenized Stock",
        fundSub: "FTX",
        manager: "Tech Innovations Inc.",
        strategy: "Precious Metals",
        totalValueB: 240.15,
        liquidity: "Biannual",
        domicile: { code: "France", label: "France", flag: "🇫🇷" },
        structure: "Tech Innovations",
    },
    {
        id: "13",
        sortIndex: 13,
        fundName: "Tesla Tokenized Stock",
        fundSub: "Circle International",
        manager: "Green Energy Solutions",
        strategy: "Precious Metals",
        totalValueB: 247.8,
        liquidity: "Triennial",
        domicile: { code: "Russia", label: "Russia", flag: "🇷🇺" },
        structure: "Green Energy",
    },
    {
        id: "14",
        sortIndex: 14,
        fundName: "Google Tokenized Stock",
        fundSub: "Kraken",
        manager: "E-commerce Strategies Inc.",
        strategy: "Precious Metals",
        totalValueB: 255.6,
        liquidity: "Quarterly",
        domicile: { code: "USA", label: "United States", flag: "🇺🇸" },
        structure: "E-commerce",
    },
    {
        id: "15",
        sortIndex: 15,
        fundName: "Snap Tokenized Stock",
        fundSub: "OKEx",
        manager: "Backed Assets GmbH",
        strategy: "Precious Metals",
        totalValueB: 278.3,
        liquidity: "Semi-Annual",
        domicile: { code: "Sweden", label: "Sweden", flag: "🇸🇪" },
        structure: "Backed",
    },
];

const NET_FLOW_JURISDICTION_ROWS: NetFlowJurisdictionRow[] = [
    {
        id: "us-1",
        country: "United States",
        flag: "🇺🇸",
        fundsDisplay: "42 funds",
        barWidthPct: 96,
        barColor: "#3E6FC2",
        amountDisplay: "+$264M",
        percentDisplay: "39.3%",
    },
    {
        id: "uk",
        country: "United Kingdom",
        flag: "🇬🇧",
        fundsDisplay: "35 funds",
        barWidthPct: 41,
        barColor: "#5C59D9",
        amountDisplay: "+$210M",
        percentDisplay: "34.5%",
    },
    {
        id: "ca",
        country: "Canada",
        flag: "🇨🇦",
        fundsDisplay: "25 funds",
        barWidthPct: 72,
        barColor: "#2088C9",
        amountDisplay: "+$120M",
        percentDisplay: "30.7%",
    },
    {
        id: "de",
        country: "Germany",
        flag: "🇩🇪",
        fundsDisplay: "20 funds",
        barWidthPct: 38,
        barColor: "#17A074",
        amountDisplay: "+$150M",
        percentDisplay: "28.1%",
    },
    {
        id: "us-2",
        country: "United States",
        flag: "🇺🇸",
        fundsDisplay: "42 funds",
        barWidthPct: 67,
        barColor: "#7B4FD6",
        amountDisplay: "+$264M",
        percentDisplay: "39.3%",
    },
    {
        id: "au",
        country: "Australia",
        flag: "🇦🇺",
        fundsDisplay: "18 funds",
        barWidthPct: 79,
        barColor: "#3F7DD8",
        amountDisplay: "+$85M",
        percentDisplay: "25.0%",
    },
];

const CREDIT_NET_VALUE_FLOW: NetValueFlowItem[] = [
    { id: "buidl", label: "BUIDL", start: 0.32, value: 2.4 },
    { id: "jotf", label: "JOTF", start: 0.55, value: 1.84 },
    { id: "usyc", label: "USYC", start: 0.84, value: 1.24 },
    { id: "benji", label: "BENJI", start: 1.08, value: 0.84 },
    { id: "ustb", label: "USTB", start: 1.18, value: -0.24 },
    { id: "usdy", label: "USDY", start: 1.34, value: -0.12 },
    { id: "tbt", label: "TBT", start: 1.46, value: -0.08 },
];
void CREDIT_NET_VALUE_FLOW;

const TOKENIZED_CREDIT_ASSET_ROWS_BASE: TokenizedCommodityRow[] = [
    {
        id: "1",
        sortIndex: 1,
        assetName: "Tesla Tokenized Stock",
        assetSub: "Circle International",
        assetIconSrc: "",
        issuer: "Backed Assets GmbH",
        networks: [
            { id: "eth", icon: "/assets/icons/ether.svg", alt: "Ethereum" },
            { id: "poly", icon: "/assets/icons/polygon.svg", alt: "Polygon" },
            { id: "arb", icon: "/assets/icons/bnb.svg", alt: "Arbitrum" },
        ],
        totalValueB: 142.8,
        sectors: ["Precious Metals"],
        holders: 105_000_000,
        change24h: 0.01,
    },
    {
        id: "2",
        sortIndex: 2,
        assetName: "Adobe Tokenized Stock",
        assetSub: "Huobi",
        assetIconSrc: "/assets/icons/usd.svg",
        issuer: "Mobile App Studios",
        networks: [
            { id: "eth", icon: "/assets/icons/ether.svg", alt: "Ethereum" },
            { id: "poly", icon: "/assets/icons/usd.svg", alt: "Polygon" },
            { id: "arb", icon: "/assets/icons/bnb.svg", alt: "Arbitrum" },
        ],
        totalValueB: 172.4,
        sectors: ["Precious Metals"],
        holders: 84_000,
        change24h: -0.01,
    },
    {
        id: "3",
        sortIndex: 3,
        assetName: "Spotify Tokenized Stock",
        assetSub: "Paxos",
        assetIconSrc: "/assets/icons/usd.svg",
        issuer: "AI Development Group",
        networks: [
            { id: "eth", icon: "/assets/icons/ether.svg", alt: "Ethereum" },
            { id: "poly", icon: "/assets/icons/ether.svg", alt: "Polygon" },
            { id: "arb", icon: "/assets/icons/ether.svg", alt: "Arbitrum" },
        ],
        totalValueB: 187.55,
        sectors: ["Precious Metals"],
        holders: 86_000,
        change24h: 0.02,
    },
    {
        id: "4",
        sortIndex: 4,
        assetName: "Netflix Tokenized Stock",
        assetSub: "Gemini",
        assetIconSrc: "/assets/icons/usd.svg",
        issuer: "Cloud Storage Solutions",
        networks: [
            { id: "eth", icon: "/assets/icons/ether.svg", alt: "Ethereum" },
            { id: "poly", icon: "/assets/icons/ether.svg", alt: "Polygon" },
            { id: "arb", icon: "/assets/icons/ether.svg", alt: "Arbitrum" },
        ],
        totalValueB: 158.75,
        sectors: ["Precious Metals"],
        holders: 90_000,
        change24h: -0.03,
    },
    {
        id: "5",
        sortIndex: 5,
        assetName: "Facebook Tokenized Stock",
        assetSub: "Coinbase",
        assetIconSrc: "/assets/icons/usd.svg",
        issuer: "Sustainable Foods Corp.",
        networks: [
            { id: "eth", icon: "/assets/icons/ether.svg", alt: "Ethereum" },
            { id: "poly", icon: "/assets/icons/ether.svg", alt: "Polygon" },
            { id: "arb", icon: "/assets/icons/ether.svg", alt: "Arbitrum" },
        ],
        totalValueB: 203.75,
        sectors: ["Precious Metals"],
        holders: 91_000,
        change24h: -0.05,
    },
    {
        id: "6",
        sortIndex: 6,
        assetName: "Zoom Tokenized Stock",
        assetSub: "Bittrex",
        assetIconSrc: "/assets/icons/usd.svg",
        issuer: "Financial Insights LLC",
        networks: [
            { id: "eth", icon: "/assets/icons/ether.svg", alt: "Ethereum" },
            { id: "poly", icon: "/assets/icons/ether.svg", alt: "Polygon" },
            { id: "arb", icon: "/assets/icons/ether.svg", alt: "Arbitrum" },
        ],
        totalValueB: 210.6,
        sectors: ["Precious Metals"],
        holders: 92_000,
        change24h: 0.05,
    },
    {
        id: "7",
        sortIndex: 7,
        assetName: "Twitter Tokenized Stock",
        assetSub: "Binance",
        assetIconSrc: "/assets/icons/usd.svg",
        issuer: "Healthcare Dynamics",
        networks: [
            { id: "eth", icon: "/assets/icons/ether.svg", alt: "Ethereum" },
            { id: "poly", icon: "/assets/icons/ether.svg", alt: "Polygon" },
            { id: "arb", icon: "/assets/icons/ether.svg", alt: "Arbitrum" },
        ],
        totalValueB: 218.9,
        sectors: ["Precious Metals"],
        holders: 93_000,
        change24h: 0.01,
    },
    {
        id: "8",
        sortIndex: 8,
        assetName: "NVIDIA Tokenized Stock",
        assetSub: "Bitfinex",
        assetIconSrc: "/assets/icons/usd.svg",
        issuer: "Digital Marketing Hub",
        networks: [
            { id: "eth", icon: "/assets/icons/ether.svg", alt: "Ethereum" },
            { id: "poly", icon: "/assets/icons/ether.svg", alt: "Polygon" },
            { id: "arb", icon: "/assets/icons/ether.svg", alt: "Arbitrum" },
        ],
        totalValueB: 225.75,
        sectors: ["Precious Metals"],
        holders: 85_000,
        change24h: 0.04,
    },
    {
        id: "9",
        sortIndex: 9,
        assetName: "Microsoft Tokenized Stock",
        assetSub: "Bitstamp",
        assetIconSrc: "/assets/icons/usd.svg",
        issuer: "Real Estate Ventures",
        networks: [
            { id: "eth", icon: "/assets/icons/ether.svg", alt: "Ethereum" },
            { id: "poly", icon: "/assets/icons/ether.svg", alt: "Polygon" },
            { id: "arb", icon: "/assets/icons/ether.svg", alt: "Arbitrum" },
        ],
        totalValueB: 285.75,
        sectors: ["Silver"],
        holders: 89_000,
        change24h: 0.06,
    },
    {
        id: "10",
        sortIndex: 10,
        assetName: "Apple Tokenized Stock",
        assetSub: "Blockchain Valual",
        assetIconSrc: "/assets/icons/usd.svg",
        issuer: "Smart Home Technologies",
        networks: [
            { id: "eth", icon: "/assets/icons/ether.svg", alt: "Ethereum" },
            { id: "poly", icon: "/assets/icons/ether.svg", alt: "Polygon" },
            { id: "arb", icon: "/assets/icons/ether.svg", alt: "Arbitrum" },
        ],
        totalValueB: 150.25,
        sectors: ["Gold"],
        holders: 94_000,
        change24h: 0.03,
    },
    {
        id: "11",
        sortIndex: 11,
        assetName: "Amazon Tokenized Stock",
        assetSub: "Digital Currency Group",
        assetIconSrc: "/assets/icons/usd.svg",
        issuer: "Cybersecurity Experts",
        networks: [
            { id: "eth", icon: "/assets/icons/ether.svg", alt: "Ethereum" },
            { id: "poly", icon: "/assets/icons/ether.svg", alt: "Polygon" },
            { id: "arb", icon: "/assets/icons/ether.svg", alt: "Arbitrum" },
        ],
        totalValueB: 232.4,
        sectors: ["Precious Metals"],
        holders: 98_000,
        change24h: -0.02,
    },
    {
        id: "12",
        sortIndex: 12,
        assetName: "Salesforce Tokenized Stock",
        assetSub: "FTX",
        assetIconSrc: "/assets/icons/usd.svg",
        issuer: "Tech Innovations Inc.",
        networks: [
            { id: "eth", icon: "/assets/icons/ether.svg", alt: "Ethereum" },
            { id: "poly", icon: "/assets/icons/ether.svg", alt: "Polygon" },
            { id: "arb", icon: "/assets/icons/ether.svg", alt: "Arbitrum" },
        ],
        totalValueB: 240.15,
        sectors: ["Precious Metals"],
        holders: 95_000,
        change24h: -0.04,
    },
    {
        id: "13",
        sortIndex: 13,
        assetName: "Tesla Tokenized Stock",
        assetSub: "Circle International",
        assetIconSrc: "/assets/icons/usd.svg",
        issuer: "Green Energy Solutions",
        networks: [
            { id: "eth", icon: "/assets/icons/ether.svg", alt: "Ethereum" },
            { id: "poly", icon: "/assets/icons/ether.svg", alt: "Polygon" },
            { id: "arb", icon: "/assets/icons/ether.svg", alt: "Arbitrum" },
        ],
        totalValueB: 247.8,
        sectors: ["Precious Metals"],
        holders: 102_000,
        change24h: -0.01,
    },
    {
        id: "14",
        sortIndex: 14,
        assetName: "Google Tokenized Stock",
        assetSub: "Kraken",
        assetIconSrc: "/assets/icons/usd.svg",
        issuer: "E-commerce Strategies Inc.",
        networks: [
            { id: "eth", icon: "/assets/icons/ether.svg", alt: "Ethereum" },
            { id: "poly", icon: "/assets/icons/ether.svg", alt: "Polygon" },
            { id: "arb", icon: "/assets/icons/ether.svg", alt: "Arbitrum" },
        ],
        totalValueB: 255.6,
        sectors: ["Precious Metals"],
        holders: 96_000,
        change24h: -0.06,
    },
    {
        id: "15",
        sortIndex: 15,
        assetName: "Snap Tokenized Stock",
        assetSub: "OKEx",
        assetIconSrc: "/assets/icons/usd.svg",
        issuer: "Backed Assets GmbH",
        networks: [
            { id: "eth", icon: "/assets/icons/ether.svg", alt: "Ethereum" },
            { id: "poly", icon: "/assets/icons/ether.svg", alt: "Polygon" },
            { id: "arb", icon: "/assets/icons/ether.svg", alt: "Arbitrum" },
        ],
        totalValueB: 278.3,
        sectors: ["Precious Metals"],
        holders: 87_000,
        change24h: 0.03,
    },
    {
        id: "16",
        sortIndex: 16,
        assetName: "Intel Tokenized Stock",
        assetSub: "Coinbase",
        assetIconSrc: "/assets/icons/usd.svg",
        issuer: "Industrial Holdings",
        networks: [
            { id: "eth", icon: "/assets/icons/ether.svg", alt: "Ethereum" },
            { id: "poly", icon: "/assets/icons/ether.svg", alt: "Polygon" },
            { id: "arb", icon: "/assets/icons/ether.svg", alt: "Arbitrum" },
        ],
        totalValueB: 184.2,
        sectors: ["Precious Metals"],
        holders: 88_000,
        change24h: 0.02,
    },
    {
        id: "17",
        sortIndex: 17,
        assetName: "Meta Tokenized Stock",
        assetSub: "Bittrex",
        assetIconSrc: "/assets/icons/usd.svg",
        issuer: "Consumer Platforms",
        networks: [
            { id: "eth", icon: "/assets/icons/ether.svg", alt: "Ethereum" },
            { id: "poly", icon: "/assets/icons/ether.svg", alt: "Polygon" },
            { id: "arb", icon: "/assets/icons/ether.svg", alt: "Arbitrum" },
        ],
        totalValueB: 192.6,
        sectors: ["Precious Metals"],
        holders: 89_500,
        change24h: -0.03,
    },
    {
        id: "18",
        sortIndex: 18,
        assetName: "Uber Tokenized Stock",
        assetSub: "Huobi",
        assetIconSrc: "",
        issuer: "Mobility Labs",
        networks: [
            { id: "eth", icon: "/assets/icons/ether.svg", alt: "Ethereum" },
            { id: "poly", icon: "/assets/icons/ether.svg", alt: "Polygon" },
            { id: "arb", icon: "/assets/icons/ether.svg", alt: "Arbitrum" },
        ],
        totalValueB: 201.4,
        sectors: ["Precious Metals"],
        holders: 90_500,
        change24h: 0.02,
    },
    {
        id: "19",
        sortIndex: 19,
        assetName: "Airbnb Tokenized Stock",
        assetSub: "Paxos",
        assetIconSrc: "/assets/icons/usd.svg",
        issuer: "Travel Network",
        networks: [
            { id: "eth", icon: "/assets/icons/ether.svg", alt: "Ethereum" },
            { id: "poly", icon: "/assets/icons/ether.svg", alt: "Polygon" },
            { id: "arb", icon: "/assets/icons/ether.svg", alt: "Arbitrum" },
        ],
        totalValueB: 208.9,
        sectors: ["Precious Metals"],
        holders: 91_200,
        change24h: 0.01,
    },
    {
        id: "20",
        sortIndex: 20,
        assetName: "Cisco Tokenized Stock",
        assetSub: "Gemini",
        assetIconSrc: "/assets/icons/usd.svg",
        issuer: "Network Infrastructure",
        networks: [
            { id: "eth", icon: "/assets/icons/ether.svg", alt: "Ethereum" },
            { id: "poly", icon: "/assets/icons/ether.svg", alt: "Polygon" },
            { id: "arb", icon: "/assets/icons/ether.svg", alt: "Arbitrum" },
        ],
        totalValueB: 214.7,
        sectors: ["Precious Metals"],
        holders: 92_100,
        change24h: -0.02,
    },
    {
        id: "21",
        sortIndex: 21,
        assetName: "Oracle Tokenized Stock",
        assetSub: "Binance",
        assetIconSrc: "/assets/icons/usd.svg",
        issuer: "Enterprise Cloud",
        networks: [
            { id: "eth", icon: "/assets/icons/ether.svg", alt: "Ethereum" },
            { id: "poly", icon: "/assets/icons/ether.svg", alt: "Polygon" },
            { id: "arb", icon: "/assets/icons/ether.svg", alt: "Arbitrum" },
        ],
        totalValueB: 221.8,
        sectors: ["Precious Metals"],
        holders: 93_200,
        change24h: 0.04,
    },
    {
        id: "22",
        sortIndex: 22,
        assetName: "IBM Tokenized Stock",
        assetSub: "Bitstamp",
        assetIconSrc: "/assets/icons/usd.svg",
        issuer: "Real Estate Ventures",
        networks: [
            { id: "eth", icon: "/assets/icons/ether.svg", alt: "Ethereum" },
            { id: "poly", icon: "/assets/icons/ether.svg", alt: "Polygon" },
            { id: "arb", icon: "/assets/icons/ether.svg", alt: "Arbitrum" },
        ],
        totalValueB: 229.1,
        sectors: ["Silver"],
        holders: 93_900,
        change24h: -0.01,
    },
    {
        id: "23",
        sortIndex: 23,
        assetName: "AMD Tokenized Stock",
        assetSub: "Blockchain Valueital",
        assetIconSrc: "/assets/icons/usd.svg",
        issuer: "Semiconductor Partners",
        networks: [
            { id: "eth", icon: "/assets/icons/ether.svg", alt: "Ethereum" },
            { id: "poly", icon: "/assets/icons/ether.svg", alt: "Polygon" },
            { id: "arb", icon: "/assets/icons/ether.svg", alt: "Arbitrum" },
        ],
        totalValueB: 236.5,
        sectors: ["Gold"],
        holders: 94_500,
        change24h: 0.01,
    },
    {
        id: "24",
        sortIndex: 24,
        assetName: "Qualcomm Tokenized Stock",
        assetSub: "Digital Currency Group",
        assetIconSrc: "/assets/icons/usd.svg",
        issuer: "Wireless Systems",
        networks: [
            { id: "eth", icon: "/assets/icons/ether.svg", alt: "Ethereum" },
            { id: "poly", icon: "/assets/icons/ether.svg", alt: "Polygon" },
            { id: "arb", icon: "/assets/icons/ether.svg", alt: "Arbitrum" },
        ],
        totalValueB: 241.9,
        sectors: ["Precious Metals"],
        holders: 95_400,
        change24h: -0.02,
    },
    {
        id: "25",
        sortIndex: 25,
        assetName: "Disney Tokenized Stock",
        assetSub: "Circle International",
        assetIconSrc: "/assets/icons/usd.svg",
        issuer: "Media Group",
        networks: [
            { id: "eth", icon: "/assets/icons/ether.svg", alt: "Ethereum" },
            { id: "poly", icon: "/assets/icons/ether.svg", alt: "Polygon" },
            { id: "arb", icon: "/assets/icons/ether.svg", alt: "Arbitrum" },
        ],
        totalValueB: 249.2,
        sectors: ["Precious Metals"],
        holders: 96_800,
        change24h: 0.03,
    },
];

const CREDIT_NETWORK_ICON_SETS: TokenizedCommodityRow["networks"][] = [
    [
        { id: "eth", icon: "/assets/icons/ether.svg", alt: "Ethereum" },
        { id: "poly", icon: "/assets/icons/polygon.svg", alt: "Polygon" },
        { id: "bnb", icon: "/assets/icons/bnb.svg", alt: "BNB Chain" },
    ],
    [
        { id: "poly", icon: "/assets/icons/polygon.svg", alt: "Polygon" },
        { id: "ava", icon: "/assets/icons/avalan.svg", alt: "Avalanche" },
        { id: "eth", icon: "/assets/icons/ether.svg", alt: "Ethereum" },
    ],
    [
        { id: "bnb", icon: "/assets/icons/bnb.svg", alt: "BNB Chain" },
        { id: "usd", icon: "/assets/icons/usd.svg", alt: "Stablecoin" },
        { id: "poly", icon: "/assets/icons/polygon.svg", alt: "Polygon" },
    ],
    [
        { id: "ava", icon: "/assets/icons/avalan.svg", alt: "Avalanche" },
        { id: "eth", icon: "/assets/icons/ether.svg", alt: "Ethereum" },
        { id: "usd", icon: "/assets/icons/usd.svg", alt: "Stablecoin" },
    ],
];

function buildTokenizedCreditAssetRows(baseRows: TokenizedCommodityRow[], total = 2089): TokenizedCommodityRow[] {
    const rows = [...baseRows];
    const templates = baseRows.length > 0 ? baseRows : [];

    while (rows.length < total && templates.length > 0) {
        const index = rows.length;
        const template = templates[index % templates.length]!;
        const nextNumber = index + 1;

        rows.push({
            ...template,
            id: `synthetic-${nextNumber}`,
            sortIndex: nextNumber,
            assetName: `Synthetic Tokenized Stock ${nextNumber}`,
            assetSub: `Program ${(nextNumber % 30) + 1}`,
            issuer: template.issuer,
            totalValueB: Number((template.totalValueB + ((nextNumber % 17) * 0.37)).toFixed(2)),
            holders: template.holders + ((nextNumber * 431) % 9000),
            change24h: Number((((nextNumber % 9) - 4) * 0.01).toFixed(2)),
            childRows: template.childRows,
        });
    }

    return rows;
}

const TOKENIZED_CREDIT_ASSET_ROWS: TokenizedCommodityRow[] = [
    {
        id: "1",
        sortIndex: 1,
        assetName: "Tesla Tokenized Stock",
        assetSub: "Circle International",
        assetIconSrc: "",
        issuer: "Backed Assets GmbH",
        networks: [
            { id: "eth", icon: "/assets/icons/ether.svg", alt: "United States" },
            { id: "poly", icon: "/assets/icons/polygon.svg", alt: "United States" },
        ],
        totalValueB: 142.8,
        sectors: ["Precious Metals"],
        holders: 105_000_000,
        change24h: 0.01,
    },
    {
        id: "2",
        sortIndex: 2,
        assetName: "Adobe Tokenized Stock",
        assetSub: "Huobi",
        assetIconSrc: "",
        issuer: "Mobile App Studios",
        networks: [
            { id: "eth", icon: "/assets/icons/ether.svg", alt: "South Korea" },
            { id: "bnb", icon: "/assets/icons/bnb.svg", alt: "South Korea" },
        ],
        totalValueB: 172.4,
        sectors: ["Precious Metals"],
        holders: 84_000,
        change24h: -0.01,
    },
    {
        id: "3",
        sortIndex: 3,
        assetName: "Spotify Tokenized Stock",
        assetSub: "Paxos",
        assetIconSrc: "",
        issuer: "AI Development Group",
        networks: [
            { id: "eth", icon: "/assets/icons/ether.svg", alt: "Japan" },
            { id: "poly", icon: "/assets/icons/polygon.svg", alt: "Japan" },
        ],
        totalValueB: 187.55,
        sectors: ["Precious Metals"],
        holders: 86_000,
        change24h: 0.02,
    },
    {
        id: "4",
        sortIndex: 4,
        assetName: "Netflix Tokenized Stock",
        assetSub: "Gemini",
        assetIconSrc: "",
        issuer: "Cloud Storage Solutions",
        networks: [
            { id: "eth", icon: "/assets/icons/ether.svg", alt: "Australia" },
            { id: "bnb", icon: "/assets/icons/bnb.svg", alt: "Australia" },
        ],
        totalValueB: 158.75,
        sectors: ["Precious Metals"],
        holders: 90_000,
        change24h: -0.03,
    },
    {
        id: "5",
        sortIndex: 5,
        assetName: "Facebook Tokenized Stock",
        assetSub: "Coinbase",
        assetIconSrc: "",
        issuer: "Sustainable Foods Corp.",
        networks: [
            { id: "eth", icon: "/assets/icons/ether.svg", alt: "Brazil" },
            { id: "poly", icon: "/assets/icons/polygon.svg", alt: "Brazil" },
        ],
        totalValueB: 203.75,
        sectors: ["Precious Metals"],
        holders: 91_000,
        change24h: -0.05,
    },
    {
        id: "6",
        sortIndex: 6,
        assetName: "Zoom Tokenized Stock",
        assetSub: "Bittrex",
        assetIconSrc: "",
        issuer: "Financial Insights LLC",
        networks: [
            { id: "eth", icon: "/assets/icons/ether.svg", alt: "Germany" },
            { id: "arb", icon: "/assets/icons/bnb.svg", alt: "Germany" },
        ],
        totalValueB: 210.6,
        sectors: ["Precious Metals"],
        holders: 92_000,
        change24h: 0.05,
    },
    {
        id: "7",
        sortIndex: 7,
        assetName: "Twitter Tokenized Stock",
        assetSub: "Binance",
        assetIconSrc: "",
        issuer: "Healthcare Dynamics",
        networks: [
            { id: "eth", icon: "/assets/icons/ether.svg", alt: "India" },
            { id: "bnb", icon: "/assets/icons/bnb.svg", alt: "India" },
        ],
        totalValueB: 218.9,
        sectors: ["Precious Metals"],
        holders: 93_000,
        change24h: 0.01,
    },
    {
        id: "8",
        sortIndex: 8,
        assetName: "NVIDIA Tokenized Stock",
        assetSub: "Bitfinex",
        assetIconSrc: "",
        issuer: "Digital Marketing Hub",
        networks: [
            { id: "eth", icon: "/assets/icons/ether.svg", alt: "United Kingdom" },
            { id: "poly", icon: "/assets/icons/polygon.svg", alt: "United Kingdom" },
        ],
        totalValueB: 225.75,
        sectors: ["Precious Metals"],
        holders: 85_000,
        change24h: 0.04,
    },
    {
        id: "9",
        sortIndex: 9,
        assetName: "Microsoft Tokenized Stock",
        assetSub: "Bitstamp",
        assetIconSrc: "",
        issuer: "Real Estate Ventures",
        networks: [
            { id: "eth", icon: "/assets/icons/ether.svg", alt: "China" },
            { id: "arb", icon: "/assets/icons/bnb.svg", alt: "China" },
        ],
        totalValueB: 285.75,
        sectors: ["Silver"],
        holders: 89_000,
        change24h: 0.06,
    },
    {
        id: "10",
        sortIndex: 10,
        assetName: "Apple Tokenized Stock",
        assetSub: "Blockchain Valual",
        assetIconSrc: "",
        issuer: "Smart Home Technologies",
        networks: [
            { id: "eth", icon: "/assets/icons/ether.svg", alt: "Canada" },
            { id: "poly", icon: "/assets/icons/polygon.svg", alt: "Canada" },
        ],
        totalValueB: 150.25,
        sectors: ["Gold"],
        holders: 94_000,
        change24h: 0.03,
    },
    {
        id: "11",
        sortIndex: 11,
        assetName: "Amazon Tokenized Stock",
        assetSub: "Digital Currency Group",
        assetIconSrc: "",
        issuer: "Cybersecurity Experts",
        networks: [
            { id: "eth", icon: "/assets/icons/ether.svg", alt: "South Africa" },
            { id: "bnb", icon: "/assets/icons/bnb.svg", alt: "South Africa" },
        ],
        totalValueB: 232.4,
        sectors: ["Precious Metals"],
        holders: 98_000,
        change24h: -0.02,
    },
    {
        id: "12",
        sortIndex: 12,
        assetName: "Salesforce Tokenized Stock",
        assetSub: "FTX",
        assetIconSrc: "",
        issuer: "Tech Innovations Inc.",
        networks: [
            { id: "eth", icon: "/assets/icons/ether.svg", alt: "France" },
            { id: "poly", icon: "/assets/icons/polygon.svg", alt: "France" },
        ],
        totalValueB: 240.15,
        sectors: ["Precious Metals"],
        holders: 95_000,
        change24h: -0.04,
    },
    {
        id: "13",
        sortIndex: 13,
        assetName: "Tesla Tokenized Stock",
        assetSub: "Circle International",
        assetIconSrc: "",
        issuer: "Green Energy Solutions",
        networks: [
            { id: "eth", icon: "/assets/icons/ether.svg", alt: "Russia" },
            { id: "arb", icon: "/assets/icons/bnb.svg", alt: "Russia" },
        ],
        totalValueB: 247.8,
        sectors: ["Precious Metals"],
        holders: 102_000,
        change24h: -0.01,
    },
    {
        id: "14",
        sortIndex: 14,
        assetName: "Google Tokenized Stock",
        assetSub: "Kraken",
        assetIconSrc: "",
        issuer: "E-commerce Strategies Inc.",
        networks: [
            { id: "eth", icon: "/assets/icons/ether.svg", alt: "United States" },
            { id: "poly", icon: "/assets/icons/polygon.svg", alt: "United States" },
        ],
        totalValueB: 255.6,
        sectors: ["Precious Metals"],
        holders: 96_000,
        change24h: -0.06,
    },
    {
        id: "15",
        sortIndex: 15,
        assetName: "Snap Tokenized Stock",
        assetSub: "OKEx",
        assetIconSrc: "",
        issuer: "Backed Assets GmbH",
        networks: [
            { id: "eth", icon: "/assets/icons/ether.svg", alt: "Sweden" },
            { id: "bnb", icon: "/assets/icons/bnb.svg", alt: "Sweden" },
        ],
        totalValueB: 278.3,
        sectors: ["Precious Metals"],
        holders: 87_000,
        change24h: 0.03,
    },
];

void TOKENIZED_CREDIT_ASSET_ROWS_BASE;
void CREDIT_NETWORK_ICON_SETS;
void buildTokenizedCreditAssetRows;
void TOKENIZED_CREDIT_ASSET_ROWS;

export default function InstitutionalOverview() {
    const [period, setPeriod] = useState<"month" | "quarter" | "year">("month");
    const [historical, setHistorical] = useState<HistoricalPoint[]>([]);
    const [groupBy, setGroupBy] = useState("assets");
    const [chartMetric, setChartMetric] = useState("total");
    const [showPercentOfTotal, setShowPercentOfTotal] = useState(false);
    const [chartSearch, setChartSearch] = useState("");
    const [sectorFilter, setSectorFilter] = useState("all");
    const [networkFilter, setNetworkFilter] = useState("all");
    const [issuerFilter, setIssuerFilter] = useState("all");
    const [chartSort, setChartSort] = useState("mkt-high");
    const [updatedLabel, setUpdatedLabel] = useState("");
    const [totalValueLabel, setTotalValueLabel] = useState("$0");
    const [stats, setStats] = useState({
        totalAssets: 0,
        activeFunds: 0,
        netFlows30d: 0,
        activeManagers: 0,
        distributionRatePct: 0,
    });
    const [explorerRows, setExplorerRows] = useState<InstitutionalFundsExplorerRow[]>([]);
    const [items, setItems] = useState<PublicAssetScreenerItem[]>([]);
    const [totalResults, setTotalResults] = useState(0);
    const [historicalLoaded, setHistoricalLoaded] = useState(false);
    const [summaryLoaded, setSummaryLoaded] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const loading = !historicalLoaded || !summaryLoaded;
    const formatCompactCurrency = (value: number) => {
        if (value >= 1_000_000_000) return `$${(value / 1_000_000_000).toFixed(2)}B`;
        if (value >= 1_000_000) return `$${(value / 1_000_000).toFixed(2)}M`;
        return `$${value.toFixed(0)}`;
    };

    const {
        liveMarket,
        historical: sharedHistorical,
        loading: marketContextLoading,
    } = useLiveMarketContext({
        path: "/public/market/institutional-funds",
        includeHistorical: true,
        period,
    });

    useEffect(() => {
        setHistorical(sharedHistorical);
        setHistoricalLoaded(!marketContextLoading);
    }, [marketContextLoading, sharedHistorical]);

    useEffect(() => {
        let isMounted = true;
        const loadSummary = async () => {
            if (isMounted) setSummaryLoaded(false);
            if (isMounted) setError(null);
            try {
                if (marketContextLoading) return;
                const screener = await fetchPublicAssetScreener({ assetClass: "INSTITUTIONAL_FUNDS", page: 1, limit: 100 });
                if (!isMounted) return;
                const activeRows = screener.data.filter((item) => item.publicMarketSection === INSTITUTIONAL_SECTION);
                const sourceRows = activeRows.length ? activeRows : screener.data;

                const totalValue = sourceRows.reduce((sum, item) => {
                    const min = Number(item.minimumAmount ?? 0);
                    const max = Number(item.maximumAmount ?? 0);
                    const value = Number.isFinite(min) && min > 0 ? min : max;
                    return sum + (Number.isFinite(value) ? value : 0);
                }, 0);
                const lastUpdated = liveMarket?.summary?.lastUpdated ?? new Date().toISOString();
                const uniqueManagers = new Set(
                    sourceRows.map((item) => item.managerLabel ?? item.issuerLabel ?? item.currency).filter(Boolean),
                ).size;
                const activeFunds = sourceRows.filter((item) => item.status === "LIVE").length;
                const avgDistributionRate =
                    sourceRows.reduce((sum, item) => sum + Number(item.distributionRatePct ?? item.yieldApyPct ?? 0), 0) /
                    Math.max(1, sourceRows.length);
                const netFlows30d = sourceRows.reduce(
                    (sum, item) => sum + Number(item.netFlows30d ?? item.monthlyTransferVolume ?? 0),
                    0,
                );

                const mappedRows: InstitutionalFundsExplorerRow[] = sourceRows.map(
                    (item: PublicAssetScreenerItem, idx) => {
                        const min = Number(item.minimumAmount ?? 0);
                        const max = Number(item.maximumAmount ?? 0);
                        const value = Number.isFinite(min) && min > 0 ? min : max;
                        return {
                            id: item.id,
                            sortIndex: idx + 1,
                            fundName: item.publicTicker ?? item.title ?? "Untitled Fund",
                            fundSub: item.summary ?? item.domicileLabel ?? item.region ?? "Global",
                            manager: item.managerLabel ?? item.issuerLabel ?? item.currency ?? "USD",
                            strategy: item.strategyLabel ?? item.displayType ?? item.backingLabel ?? "Institutional",
                            totalValueB: value > 0 ? value / 1_000_000_000 : 0,
                            liquidity: item.liquidityLabel ?? "N/A",
                            domicile: {
                                code: item.domicileCode ?? item.region ?? "GLOBAL",
                                label: item.domicileLabel ?? (item.region ?? "GLOBAL").replace(/_/g, " "),
                                flag: item.domicileFlag ?? "🌐",
                            },
                            structure: item.structureLabel ?? item.displayType ?? item.backingLabel ?? item.status ?? "LIVE",
                            fundCount: Number(item.fundCount ?? 1),
                        };
                    },
                );
                setUpdatedLabel(
                    new Intl.DateTimeFormat("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                        hour: "numeric",
                        minute: "2-digit",
                        timeZone: "UTC",
                        timeZoneName: "short",
                    }).format(new Date(lastUpdated)),
                );
                setTotalValueLabel(formatCompactCurrency(totalValue));
                setStats({
                    totalAssets: sourceRows.length,
                    activeFunds,
                    netFlows30d,
                    activeManagers: uniqueManagers,
                    distributionRatePct: avgDistributionRate,
                });
                setItems(sourceRows);
                setTotalResults(sourceRows.length);
                setExplorerRows(mappedRows);
            } catch (error) {
                console.error("Failed to load institutional summary:", error);
                if (isMounted) setError("Failed to load institutional funds data.");
            } finally {
                if (isMounted) setSummaryLoaded(true);
            }
        };
        loadSummary();
        return () => {
            isMounted = false;
        };
    }, [liveMarket, marketContextLoading]);

    const filterAssetTypeOptions = useMemo(() => {
        const opts = Array.from(
            new Set(
                items
                    .map((i) => i.strategyLabel ?? i.displayType ?? i.backingLabel)
                    .filter((value): value is string => Boolean(value)),
            ),
        ).map((value) => ({
            value,
            label: value.replace(/_/g, " "),
        }));
        return [{ value: "all", label: "All" }, ...opts];
    }, [items]);

    const filterNetworkOptions = useMemo(() => {
        const opts = Array.from(
            new Set(
                items
                    .map((i) => i.domicileLabel ?? i.region)
                    .filter((value): value is string => Boolean(value)),
            ),
        ).map((value) => ({
            value,
            label: value.replace(/_/g, " "),
        }));
        return [{ value: "all", label: "All" }, ...opts];
    }, [items]);

    const filterIssuerOptions = useMemo(() => {
        const opts = Array.from(
            new Set(
                items
                    .map((i) => i.managerLabel ?? i.issuerLabel ?? i.currency)
                    .filter((value): value is string => Boolean(value)),
            ),
        ).map((value) => ({
            value,
            label: value,
        }));
        return [{ value: "all", label: "All" }, ...opts];
    }, [items]);

    const dynamicStrategySeries = useMemo(() => {
        const byStrategy = new Map<string, number>();
        for (const item of items) {
            const min = Number(item.minimumAmount ?? 0);
            const max = Number(item.maximumAmount ?? 0);
            const value = Number.isFinite(min) && min > 0 ? min : max;
            const strategy = item.strategyLabel ?? item.displayType ?? item.backingLabel ?? "Institutional";
            byStrategy.set(strategy, (byStrategy.get(strategy) ?? 0) + (Number.isFinite(value) ? value : 0));
        }
        const total = Array.from(byStrategy.values()).reduce((sum, row) => sum + row, 0) || 1;
        const colors = ["#59D39B", "#E57373", "#A78BFA", "#8B5CF6", "#F2C94C", "#22C55E"];
        return Array.from(byStrategy.entries()).slice(0, 12).map(([strategy, value], idx) => ({
            key: strategy,
            label: strategy,
            share: value / total,
            phase: idx * 0.32,
            color: colors[idx % colors.length]!,
            defaultSelected: idx < 6,
            assetType: strategy,
            network: "Institutional",
            issuer: strategy,
        }));
    }, [items]);

    const filteredChartSeries = useMemo(() => {
        const query = chartSearch.trim().toLowerCase();

        const matches = dynamicStrategySeries.filter((series) => {
            if (query) {
                const haystack = [series.label, series.key, series.assetType, series.network, series.issuer]
                    .join(" ")
                    .toLowerCase();
                if (!haystack.includes(query)) return false;
            }
            if (sectorFilter !== "all" && series.assetType.toLowerCase() !== sectorFilter.toLowerCase()) return false;
            if (networkFilter !== "all" && series.network.toLowerCase() !== networkFilter.toLowerCase()) return false;
            if (issuerFilter !== "all" && series.issuer.toLowerCase() !== issuerFilter.toLowerCase()) return false;
            return true;
        });

        const sorted = [...matches];
        switch (chartSort) {
            case "mkt-low":
                sorted.sort((a, b) => a.share - b.share);
                break;
            case "apy-high":
                sorted.sort((a, b) => b.share - a.share);
                break;
            case "mkt-high":
            default:
                sorted.sort((a, b) => b.share - a.share);
                break;
        }

        return sorted.map((series) => ({
            key: series.key,
            label: series.label,
            share: series.share,
            phase: series.phase,
            color: series.color,
            defaultSelected: series.defaultSelected,
        }));
    }, [chartSearch, chartSort, dynamicStrategySeries, issuerFilter, networkFilter, sectorFilter]);

    const managerRows = useMemo<FundManagerRankingRow[]>(() => {
        const byManager = new Map<string, { count: number; value: number; strategy: string }>();
        for (const row of explorerRows) {
            const prev = byManager.get(row.manager) ?? { count: 0, value: 0, strategy: row.strategy };
            const fundCount = row.fundCount ? Number(row.fundCount) : 1;
            prev.count += Number.isFinite(fundCount) && fundCount > 0 ? fundCount : 1;
            prev.value += row.totalValueB;
            prev.strategy = row.strategy;
            byManager.set(row.manager, prev);
        }
        return Array.from(byManager.entries())
            .sort((a, b) => b[1].value - a[1].value)
            .slice(0, 12)
            .map(([manager, data], idx) => {
                const amount = Math.max(0, data.value * 1_000_000);
                return {
                    id: idx + 1,
                    rank: idx + 1,
                    manager,
                    subtitle: `${data.count} funds · ${data.strategy}`,
                    initials: manager
                        .split(/\s+/)
                        .slice(0, 2)
                        .map((p) => p[0]?.toUpperCase() ?? "")
                        .join("") || "NA",
                    amount,
                    changePct: data.value > 0 ? 1.2 : -0.5,
                    bracket: "$0 - $100k",
                };
            });
    }, [explorerRows]);

    const distributionData = useMemo(() => {
        const byStrategy = new Map<string, number>();
        for (const row of explorerRows) {
            byStrategy.set(row.strategy || "Institutional", (byStrategy.get(row.strategy || "Institutional") ?? 0) + row.totalValueB);
        }
        const total = Array.from(byStrategy.values()).reduce((sum, n) => sum + n, 0) || 1;
        const colors = ["#8b5cf6", "#10b981", "#f59e0b", "#3b82f6", "#ec4899", "#22c55e"];
        return Array.from(byStrategy.entries()).slice(0, 6).map(([label, value], idx) => ({
            label,
            value: Number(((value / total) * 100).toFixed(1)),
            color: colors[idx % colors.length]!,
            valueDisplay: `${Number(((value / total) * 100).toFixed(1))}%`,
        }));
    }, [explorerRows]);

    const liquiditySummaryStats = useMemo<LiquidityProfileSummaryStat[]>(() => {
        const totalAum = explorerRows.reduce((sum, row) => sum + row.totalValueB, 0);
        const dailyLike = explorerRows.filter((row) => /daily|weekly/i.test(row.liquidity)).length;
        return [
            { value: totalAum > 0 ? `$${totalAum.toFixed(2)}B` : "$0", label: "Total AUM" },
            {
                value: explorerRows.length > 0 ? `${((dailyLike / explorerRows.length) * 100).toFixed(1)}%` : "0%",
                label: "Daily + Weekly",
                accentClassName: "text-[#3B82F6]",
            },
            { value: String(totalResults || explorerRows.length), label: "Funds tracked" },
        ];
    }, [explorerRows, totalResults]);

    const liquidityRows = useMemo<LiquidityProfileRow[]>(() => {
        const byLiquidity = new Map<string, { count: number; value: number }>();
        for (const row of explorerRows) {
            const key = row.liquidity || "Unknown";
            const prev = byLiquidity.get(key) ?? { count: 0, value: 0 };
            byLiquidity.set(key, { count: prev.count + 1, value: prev.value + row.totalValueB });
        }
        const total = explorerRows.length || 1;
        const colors = ["#3B82F6", "#2F93C7", "#5B5BE0", "#10B981", "#D18A07", "#D64E4E"];
        return Array.from(byLiquidity.entries()).slice(0, 6).map(([label, data], idx) => ({
            id: `liq-${idx}`,
            label,
            barWidthPct: Number(((data.count / total) * 100).toFixed(1)),
            barColor: colors[idx % colors.length]!,
            amountDisplay: `$${data.value.toFixed(2)}B`,
            percentDisplay: `${((data.count / total) * 100).toFixed(1)}%`,
            fundsDisplay: `${data.count} funds`,
        }));
    }, [explorerRows]);

    const netFlowRows = useMemo<NetFlowJurisdictionRow[]>(() => {
        const byRegion = new Map<string, number>();
        for (const item of items) {
            byRegion.set(item.domicileLabel || item.region || "GLOBAL", (byRegion.get(item.domicileLabel || item.region || "GLOBAL") ?? 0) + 1);
        }
        const total = Array.from(byRegion.values()).reduce((sum, n) => sum + n, 0) || 1;
        const colors = ["#3E6FC2", "#5C59D9", "#2088C9", "#17A074", "#7B4FD6", "#3F7DD8"];
        return Array.from(byRegion.entries()).slice(0, 6).map(([region, count], idx) => ({
            id: `${region}-${idx}`,
            country: region.replace(/_/g, " "),
            flag: countryFlag(region.replace(/_/g, " ")),
            fundsDisplay: `${count} funds`,
            barWidthPct: Number(((count / total) * 100).toFixed(1)),
            barColor: colors[idx % colors.length]!,
            amountDisplay: `+$${(count * 10).toFixed(0)}M`,
            percentDisplay: `${((count / total) * 100).toFixed(1)}%`,
        }));
    }, [items]);

    void ASSET_TYPE_OPTIONS;
    void NETWORK_OPTIONS;
    void ISSUER_OPTIONS;
    void FUND_MANAGER_RANKINGS;
    void FUND_VALUE_DISTRIBUTION;
    void LIQUIDITY_PROFILE_SUMMARY;
    void LIQUIDITY_PROFILE_ROWS;
    void INSTITUTIONAL_FUNDS_EXPLORER_ROWS;
    void NET_FLOW_JURISDICTION_ROWS;

    if (loading) {
        return (
            <DashboardLayout>
                <div className="flex min-h-[calc(100vh-64px)] w-full flex-col px-4 pt-4 md:px-8 md:pt-12">
                    <div className="flex flex-1 flex-col gap-6 pb-12 md:pb-20">
                        <PageHeader
                            title="Tokenized Institutional Funds"
                            description="Track tokenized institutional funds across managers, strategies, jurisdictions, investor participation, and market value. "
                            action={<></>}
                        />
                        <div className="flex items-center gap-2 text-xs text-txt-muted">
                            <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                            <span>Loading institutional funds data...</span>
                        </div>
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-5">
                            {Array.from({ length: 5 }).map((_, idx) => (
                                <div key={idx} className="h-24 animate-pulse rounded-2xl border border-border-subtle bg-card-tertiary" />
                            ))}
                        </div>
                        <div className="h-[420px] animate-pulse rounded-2xl border border-border-subtle bg-card-tertiary" />
                        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                            <div className="h-[420px] animate-pulse rounded-2xl border border-border-subtle bg-card-tertiary" />
                            <div className="h-[420px] animate-pulse rounded-2xl border border-border-subtle bg-card-tertiary" />
                        </div>
                        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                            <div className="h-[240px] animate-pulse rounded-2xl border border-border-subtle bg-card-tertiary" />
                            <div className="h-[240px] animate-pulse rounded-2xl border border-border-subtle bg-card-tertiary" />
                        </div>
                        <div className="h-[520px] animate-pulse rounded-2xl border border-border-subtle bg-card-tertiary" />
                    </div>
                </div>
            </DashboardLayout>
        );
    }

    if (error) {
        return (
            <DashboardLayout>
                <div className="flex min-h-[calc(100vh-64px)] w-full flex-col px-4 pt-4 md:px-8 md:pt-12">
                    <div className="flex flex-1 flex-col gap-6 pb-12 md:pb-20">
                        <PageHeader
                            title="Tokenized Institutional Funds"
                            description="Track tokenized institutional funds across managers, strategies, jurisdictions, investor participation, and market value. "
                            action={<></>}
                        />
                        <div className="rounded-2xl border border-border-subtle bg-card-tertiary px-4 py-6 text-sm text-txt-muted">
                            <div className="flex flex-col items-center gap-4 text-center">
                                <p>{error}</p>
                                <Button variant="outline" onClick={() => window.location.reload()}>
                                    Try Again
                                </Button>
                            </div>
                        </div>
                    </div>
                </div>
            </DashboardLayout>
        );
    }

    return (
        <DashboardLayout>
            <div className="flex min-h-[calc(100vh-64px)] w-full flex-col px-4 pt-4 md:px-8 md:pt-12">
                <div className="flex flex-1 flex-col gap-6 pb-12  md:pb-20">
                    <PageHeader
                        title="Tokenized Institutional Funds"
                        description="Track tokenized institutional funds across managers, strategies, jurisdictions, investor participation, and market value. "
                        action={
                            <></>
                        }
                    />

                    <MethodologyBar updatedAt={updatedLabel} />

                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-5">
                        <StatCard
                            title="Total Fund Value"
                            value={totalValueLabel}
                            subtitle={`${stats.activeFunds} active funds`}
                            tooltip="Aggregate represented market value of tokenized institutional funds in this category."
                            showInfoIcon
                        />
                        <StatCard
                            title="Active Funds"
                            value={String(stats.activeFunds)}
                            subtitle="live funds"
                            tooltip="Approximate on-chain transfer volume over the trailing 30 days."
                            showInfoIcon
                        />
                        <StatCard
                            title="30D Net Flows"
                            value={`$${Math.round(stats.netFlows30d / 1_000_000).toLocaleString("en-US")}M`}
                            subtitle="net capital inflows"
                            tooltip="Distinct addresses with at least one transfer in the trailing 30 days."
                            showInfoIcon
                        />
                        <StatCard
                            title="Active Managers"
                            value={String(stats.activeManagers)}
                            subtitle="distinct fund issuers"
                            tooltip="Unique managers issuing live tokenized institutional funds in this category."
                            showInfoIcon
                        />
                        <StatCard
                            title="Avg. Distribution Rate"
                            value={`${stats.distributionRatePct.toFixed(1)}%`}
                            subtitle="new this quarter"
                            tooltip="Average distribution rate across the live institutional fund set."
                            showInfoIcon
                        />
                    </div>

                    <div className="flex flex-col gap-3">
                        <MarketValueChart
                            key={`${chartSearch}-${sectorFilter}-${networkFilter}-${issuerFilter}-${chartSort}`}
                            totalValue={totalValueLabel}
                            points={historical}
                            period={period}
                            onPeriodChange={setPeriod}
                            chartTitle="Total Fund Value by Strategy"
                            chartSubtitle=""
                            hideDefaultPrimarySelect
                            seriesDefinitions={filteredChartSeries}
                            primarySelect={{
                                label: "Group By:",
                                options: [
                                    { value: "assets", label: "Assets" },
                                    { value: "issuer", label: "Issuer" },
                                    { value: "network", label: "Network" },
                                ],
                                value: groupBy,
                                onChange: setGroupBy,
                                containerClassName: "w-[120px]",
                                className: "h-10 rounded-lg border-border-subtle bg-card px-3 text-sm shadow-none",
                            }}
                            metricValue={chartMetric}
                            onMetricChange={setChartMetric}
                            metricOptions={[
                                { value: "total", label: "Total Value" },
                                { value: "holders", label: "Holders" },
                                { value: "active", label: "Active Addresses" },
                                { value: "transfer", label: "Transfer Volume" },
                            ]}
                            toggleControl={{
                                label: "Show % of Total",
                                checked: showPercentOfTotal,
                                onCheckedChange: setShowPercentOfTotal,
                            }}
                            toolbarControls={{
                                search: {
                                    value: chartSearch,
                                    onChange: setChartSearch,
                                    placeholder: "Search assets, tickers, issuers...",
                                    className: "min-w-[260px] flex-1 lg:max-w-[320px]",
                                },
                                filtersLabel: "Filters",
                                filters: [
                                    {
                                        options: filterAssetTypeOptions,
                                        value: sectorFilter,
                                        onChange: setSectorFilter,
                                        containerClassName: "w-[72px]",
                                        className: "h-10 rounded-lg border-border-subtle bg-card px-3 text-sm shadow-none",
                                    },
                                    {
                                        options: filterNetworkOptions,
                                        value: networkFilter,
                                        onChange: setNetworkFilter,
                                        containerClassName: "w-[72px]",
                                        className: "h-10 rounded-lg border-border-subtle bg-card px-3 text-sm shadow-none",
                                    },
                                    {
                                        options: filterIssuerOptions,
                                        value: issuerFilter,
                                        onChange: setIssuerFilter,
                                        containerClassName: "w-[72px]",
                                        className: "h-10 rounded-lg border-border-subtle bg-card px-3 text-sm shadow-none",
                                    },
                                ],
                                sortSelect: {
                                    options: [
                                        { value: "mkt-high", label: "Mkt Value: High → Low" },
                                        { value: "mkt-low", label: "Mkt Value: Low → High" },
                                        { value: "apy-high", label: "APY: High → Low" },
                                    ],
                                    value: chartSort,
                                    onChange: setChartSort,
                                    containerClassName: "w-full lg:w-[190px]",
                                    className: "h-10 rounded-lg border-border-subtle bg-card px-3 text-sm shadow-none",
                                },
                            }}
                            toggleVariant="percentOfTotal"
                            hideAuxiliaryToggle
                            downloadFileName="tokenized-institutional-funds-metrics.svg"
                        />
                    </div>

                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                        <FundManagerRankings rows={managerRows} />
                        <AssetDistributionChart
                            title="Fund Value by Strategy"
                            subtitle={`Distribution of ${totalValueLabel} across fund categories`}
                            data={distributionData}
                            totalValue={totalValueLabel}
                        />
                    </div>

                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                        <LiquidityProfileDistribution
                            summaryStats={[
                                { value: totalValueLabel, label: "Total AUM" },
                                { value: "54.3%", label: "Daily + Weekly", accentClassName: "text-[#3B82F6]" },
                                { value: stats.totalAssets.toString(), label: "Funds tracked" },
                            ]}
                            rows={liquidityRows}
                        />
                        <NetFlowFlagData 
                            summaryAmount={`+${formatCompactCurrency(stats.netFlows30d)} Net Inflow`}
                            rows={netFlowRows} 
                        />
                    </div>



                    <InstitutionalFundsExplorerTable
                        title="Institutional Funds Explorer"
                        subtitle=""
                        rows={explorerRows}
                        downloadFileName="institutional-funds-explorer.csv"
                        totalResults={totalResults || explorerRows.length}
                    />
                </div>
            </div>
        </DashboardLayout>
    );
}
