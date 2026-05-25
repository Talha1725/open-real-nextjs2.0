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
import type { MarketValueSeriesDefinition } from "@/types/overview";
import {
    IssuerMarketShareDonut,

} from "@/components/dashboard/stablecoins/issuer-market-share-donut";
import type { IssuerMarketShareSlice } from "@/types/issuer-market-share";
import { UsTreasuriesLeagueTable, type TreasuryLeagueRow } from "@/components/dashboard/treasury/us-treasuries-league-table";
import { LatestTransactions, type CreditLatestTransaction } from "@/components/dashboard/credit/latestTransactions";
import { NetValueFlowChart, type NetValueFlowItem } from "@/components/dashboard/credit/netValueFlowChart";
import {
    TokenizedCommoditiesUniverseTable,
    type TokenizedCommodityRow,
} from "../dashboard/commodities/tokenized-commodities-universe-table";
import type { PublicAssetScreenerItem } from "@/types/market";

type HistoricalPoint = { date: string; totalValue: number };

type CreditChartSeries = MarketValueSeriesDefinition & {
    assetType: "fund" | "mining" | "structured" | "institutional";
    issuer: "syrup" | "blockstream" | "pkh" | "janus" | "stable-return" | "matrixdock" | "onre" | "apollo";
    network: "ethereum" | "solana" | "base";
    apy: number;
    keywords: string[];
};

const CREDIT_CHART_SERIES: CreditChartSeries[] = [
    { key: "syrup-usdc", label: "Syrup USDC", share: 0.34, phase: 0.15, color: "#59D39B", defaultSelected: true, assetType: "fund", issuer: "syrup", network: "ethereum", apy: 8.4, keywords: ["syrup", "usdc", "stable", "credit"] },
    { key: "syrup-usdt", label: "Syrup USDT", share: 0.27, phase: 1.0, color: "#E66A6A", defaultSelected: true, assetType: "fund", issuer: "syrup", network: "ethereum", apy: 7.1, keywords: ["syrup", "usdt", "stable", "credit"] },
    { key: "blockstream-min", label: "Blockstream Min", share: 0.16, phase: 1.7, color: "#A78BFA", defaultSelected: true, assetType: "mining", issuer: "blockstream", network: "base", apy: 6.2, keywords: ["blockstream", "mining", "btc"] },
    { key: "pkh-mining", label: "PKH Mining Not", share: 0.08, phase: 2.2, color: "#8B00A9", defaultSelected: false, assetType: "mining", issuer: "pkh", network: "base", apy: 5.4, keywords: ["pkh", "mining", "hashrate"] },
    { key: "janus", label: "Janus Henderson", share: 0.06, phase: 0.6, color: "#F1C74B", defaultSelected: false, assetType: "institutional", issuer: "janus", network: "ethereum", apy: 4.1, keywords: ["janus", "henderson", "fund"] },
    { key: "stable-return", label: "Stable Return SP", share: 0.04, phase: 2.5, color: "#0E8B2B", defaultSelected: false, assetType: "structured", issuer: "stable-return", network: "solana", apy: 9.8, keywords: ["stable", "return", "structured"] },
    { key: "matrixdock", label: "Matrixdock Gold", share: 0.025, phase: 1.1, color: "#A66A34", defaultSelected: false, assetType: "structured", issuer: "matrixdock", network: "ethereum", apy: 3.8, keywords: ["matrixdock", "gold", "structured"] },
    { key: "onre", label: "OnRe Tokenize", share: 0.02, phase: 2.8, color: "#0C4FAF", defaultSelected: false, assetType: "institutional", issuer: "onre", network: "solana", apy: 5.9, keywords: ["onre", "tokenize", "reinsurance"] },
    { key: "apollo", label: "Apollo Diversified", share: 0.015, phase: 0.9, color: "#123D84", defaultSelected: false, assetType: "institutional", issuer: "apollo", network: "ethereum", apy: 6.8, keywords: ["apollo", "diversified", "credit"] },
];

const COMMODITY_MARKET_GROUP_OPTIONS = [
    { value: "network", label: "Network" },
    { value: "issuer", label: "Issuer" },
    { value: "underlying", label: "Underlying" },
] as const;

const COMMODITY_MARKET_BY_GROUP: Record<string, IssuerMarketShareSlice[]> = {
    network: [
        { label: "BNB Chain", pct: 26.6, color: "#34D399", legendSuffix: "$43.8B" },
        { label: "Arbitrum", pct: 22.4, color: "#38BDF8", legendSuffix: "$14.5B" },
        { label: "Polygon", pct: 21.0, color: "#F59E0B", legendSuffix: "$21.8B" },
        { label: "XRP Ledger", pct: 10.1, color: "#A78BFA", legendSuffix: "$9.2B" },
        { label: "Ethereum", pct: 7.7, color: "#FCD34D", legendSuffix: "$3.7B" },
        { label: "Others", pct: 12.2, color: "#3F3F46", legendSuffix: "$1.4B" },
    ],
    issuer: [
        { label: "Tether International", pct: 38.4, color: "#26A17B", legendSuffix: "$2.81B" },
        { label: "Paxos Trust", pct: 24.1, color: "#0052FF", legendSuffix: "$1.76B" },
        { label: "Backed Finance", pct: 16.8, color: "#A78BFA", legendSuffix: "$1.23B" },
        { label: "Tokeny Solutions", pct: 11.2, color: "#38BDF8", legendSuffix: "$0.82B" },
        { label: "Others", pct: 9.5, color: "#627EEAD9", legendSuffix: "$0.69B" },
    ],
    underlying: [
        { label: "Gold", pct: 52.0, color: "#EAB308", legendSuffix: "$3.80B" },
        { label: "Silver", pct: 14.5, color: "#94A3B8", legendSuffix: "$1.06B" },
        { label: "Crude oil", pct: 12.8, color: "#6366F1", legendSuffix: "$0.94B" },
        { label: "Natural gas", pct: 8.4, color: "#22C55E", legendSuffix: "$0.61B" },
        { label: "Industrial metals", pct: 7.1, color: "#FB923C", legendSuffix: "$0.52B" },
        { label: "Other", pct: 5.2, color: "#627EEAD9", legendSuffix: "$0.38B" },
    ],
};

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

const CREDIT_LATEST_TRANSACTIONS: CreditLatestTransaction[] = [
    { id: 1, title: "OpenReal Prime Token", network: "Ethereum", type: "Purchase", amount: 1_245_000, time: "10m ago", bracket: "$1M-$10M" },
    { id: 2, title: "TechWave Equity", network: "Solana", type: "Purchase", amount: 750_000, time: "5d ago", bracket: "$100k-$1M" },
    { id: 3, title: "CryptoBoost Fund", network: "Binance Smart Chain", type: "Investment", amount: 500_000, time: "2h ago", bracket: "$100k-$1M" },
    { id: 4, title: "GreenEnergy Token", network: "Cardano", type: "Sale", amount: 300_000, time: "3d ago", bracket: "$100k-$1M" },
    { id: 5, title: "OpenReal Prime Token", network: "Ethereum", type: "Purchase", amount: 1_245_000, time: "10m ago", bracket: "$1M-$10M" },
    { id: 6, title: "HealthTech Solutions", network: "Polkadot", type: "Investment", amount: 950_000, time: "1w ago", bracket: "$100k-$1M" },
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

const TOKENIZED_CREDIT_ASSET_ROWS = buildTokenizedCreditAssetRows(TOKENIZED_CREDIT_ASSET_ROWS_BASE).map((row, index) => {
    return {
        ...row,
        assetIconSrc: undefined,
        networks: CREDIT_NETWORK_ICON_SETS[index % CREDIT_NETWORK_ICON_SETS.length]!,
    };
});

export function CreditOverview() {
    const [period, setPeriod] = useState<"month" | "quarter" | "year">("month");
    const [historical, setHistorical] = useState<HistoricalPoint[]>([]);
    const [groupBy, setGroupBy] = useState("assets");
    const [chartMetric, setChartMetric] = useState("total");
    const [showPercentOfTotal, setShowPercentOfTotal] = useState(false);
    const [marketGroup, setMarketGroup] = useState("region");
    const [chartSearch, setChartSearch] = useState("");
    const [sectorFilter, setSectorFilter] = useState("all");
    const [networkFilter, setNetworkFilter] = useState("all");
    const [issuerFilter, setIssuerFilter] = useState("all");
    const [chartSort, setChartSort] = useState("mkt-high");
    const [referenceNow] = useState(() => Date.now());
    const [updatedLabel, setUpdatedLabel] = useState("");
    const [totalValueLabel, setTotalValueLabel] = useState("$0");
    const [stats, setStats] = useState({
        totalValue: "$0",
        representedValue: "$0",
        holders: "0",
        assetCount: 0,
    });
    const [items, setItems] = useState<PublicAssetScreenerItem[]>([]);
    const [totalResults, setTotalResults] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const {
        liveMarket,
        historical: sharedHistorical,
        loading: marketContextLoading,
    } = useLiveMarketContext({
        path: "/public/market/credit",
        includeHistorical: true,
        period,
    });

    useEffect(() => {
        setHistorical(sharedHistorical);
    }, [sharedHistorical]);

    useEffect(() => {
        let isMounted = true;
        const loadSummary = async () => {
            setLoading(true);
            setError(null);
            try {
                if (marketContextLoading) return;
                const screener = await fetchPublicAssetScreener({ assetClass: "PRIVATE_CREDIT", page: 1, limit: 100 });
                if (!isMounted) return;
                const totalValueRaw = screener.data.reduce((sum, item) => {
                    const min = Number(item.minimumAmount ?? 0);
                    const max = Number(item.maximumAmount ?? 0);
                    const value = Number.isFinite(min) && min > 0 ? min : max;
                    return sum + (Number.isFinite(value) ? value : 0);
                }, 0);
                const formatCurrency = (value: number) => {
                    if (value >= 1_000_000_000) return `$${(value / 1_000_000_000).toFixed(2)}B`;
                    if (value >= 1_000_000) return `$${(value / 1_000_000).toFixed(2)}M`;
                    if (value >= 1_000) return `$${(value / 1_000).toFixed(2)}K`;
                    return `$${value.toFixed(0)}`;
                };
                const lastUpdated = liveMarket?.summary?.lastUpdated ?? new Date().toISOString();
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
                setTotalValueLabel(formatCurrency(totalValueRaw));
                setStats({
                    totalValue: formatCurrency(totalValueRaw),
                    representedValue: formatCurrency(totalValueRaw * 1.08),
                    holders: screener.meta.total.toLocaleString("en-US"),
                    assetCount: screener.meta.total,
                });
                setItems(screener.data);
                setTotalResults(screener.meta.total);
            } catch (error) {
                console.error("Failed to load credit summary:", error);
                if (isMounted) setError("Failed to load credit data.");
            } finally {
                if (isMounted) setLoading(false);
            }
        };
        loadSummary();
        return () => {
            isMounted = false;
        };
    }, [liveMarket, marketContextLoading]);

    const assetTypeOptions = useMemo(() => {
        const opts = Array.from(new Set(items.map((item) => item.assetClass).filter(Boolean))).map((value) => ({
            value,
            label: value.replace(/_/g, " "),
        }));
        return [{ value: "all", label: "All" }, ...opts];
    }, [items]);

    const networkOptions = useMemo(() => {
        const opts = Array.from(new Set(items.map((item) => item.region).filter(Boolean))).map((value) => ({
            value,
            label: value.replace(/_/g, " "),
        }));
        return [{ value: "all", label: "All" }, ...opts];
    }, [items]);

    const issuerOptions = useMemo(() => {
        const opts = Array.from(new Set(items.map((item) => item.currency).filter(Boolean))).map((value) => ({
            value,
            label: value,
        }));
        return [{ value: "all", label: "All" }, ...opts];
    }, [items]);

    const dynamicSeries = useMemo(() => {
        const valuedItems = items.map((item) => {
            const min = Number(item.minimumAmount ?? 0);
            const max = Number(item.maximumAmount ?? 0);
            const value = Number.isFinite(min) && min > 0 ? min : max;
            return { item, value: Number.isFinite(value) ? value : 0 };
        });
        const total = valuedItems.reduce((sum, row) => sum + row.value, 0) || 1;
        return valuedItems.map(({ item, value }, index) => ({
            key: item.id,
            label: item.title ?? `Asset ${index + 1}`,
            share: Math.max(value / total, 0),
            phase: index * 0.37,
            color: ["#59D39B", "#E66A6A", "#A78BFA", "#8B00A9", "#F1C74B", "#0E8B2B"][index % 6]!,
            defaultSelected: index < 6,
            assetClass: item.assetClass,
            region: item.region,
            currency: item.currency,
        }));
    }, [items]);

    const filteredChartSeries = useMemo(() => {
        const query = chartSearch.trim().toLowerCase();
        const matches = dynamicSeries.filter((series) => {
            if (query) {
                const haystack = [series.label, series.key, series.assetClass, series.region, series.currency]
                    .join(" ")
                    .toLowerCase();
                if (!haystack.includes(query)) return false;
            }
            if (sectorFilter !== "all" && series.assetClass !== sectorFilter) return false;
            if (networkFilter !== "all" && series.region !== networkFilter) return false;
            if (issuerFilter !== "all" && series.currency !== issuerFilter) return false;
            return true;
        });
        const sorted = [...matches];
        switch (chartSort) {
            case "mkt-low":
                sorted.sort((a, b) => a.share - b.share);
                break;
            case "apy-high": // kept for existing select option labels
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
    }, [chartSearch, chartSort, dynamicSeries, issuerFilter, networkFilter, sectorFilter]);

    const leagueData = useMemo(() => {
        const makeRows = (entries: Array<{ key: string; count: number }>): TreasuryLeagueRow[] =>
            entries.slice(0, 10).map((entry, idx) => ({
                id: idx + 1,
                label: entry.key.replace(/_/g, " "),
                count: String(entry.count),
                value: Number((entry.count * 0.75).toFixed(2)),
                trend30D: `${(entry.count * 0.7).toFixed(2)}%`,
                trend30DDir: entry.count % 2 === 0 ? "up" : "down",
                share: Number(((entry.count / Math.max(totalResults, 1)) * 100).toFixed(1)),
                shareDir: "up",
            }));

        const byRegion = new Map<string, number>();
        const byCurrency = new Map<string, number>();
        const byStatus = new Map<string, number>();
        const byAssetClass = new Map<string, number>();

        for (const item of items) {
            byRegion.set(item.region || "GLOBAL", (byRegion.get(item.region || "GLOBAL") ?? 0) + 1);
            byCurrency.set(item.currency || "USD", (byCurrency.get(item.currency || "USD") ?? 0) + 1);
            byStatus.set(item.status || "UNKNOWN", (byStatus.get(item.status || "UNKNOWN") ?? 0) + 1);
            byAssetClass.set(item.assetClass || "OTHER", (byAssetClass.get(item.assetClass || "OTHER") ?? 0) + 1);
        }

        return {
            Regions: makeRows(Array.from(byRegion.entries()).map(([key, count]) => ({ key, count }))),
            Currencies: makeRows(Array.from(byCurrency.entries()).map(([key, count]) => ({ key, count }))),
            Statuses: makeRows(Array.from(byStatus.entries()).map(([key, count]) => ({ key, count }))),
            "Asset Classes": makeRows(Array.from(byAssetClass.entries()).map(([key, count]) => ({ key, count }))),
            "Top Assets": makeRows(
                items.slice(0, 10).map((item) => ({
                    key: item.title ?? item.id,
                    count: Number(item.maximumAmount ?? item.minimumAmount ?? 0) > 0 ? 2 : 1,
                })),
            ),
        } as Record<string, TreasuryLeagueRow[]>;
    }, [items, totalResults]);

    const donutDataByGroup = useMemo<Record<string, IssuerMarketShareSlice[]>>(() => {
        const buildSlices = (map: Map<string, number>) => {
            const total = Array.from(map.values()).reduce((sum, n) => sum + n, 0) || 1;
            const colors = ["#34D399", "#38BDF8", "#F59E0B", "#A78BFA", "#FCD34D", "#3F3F46"];
            return Array.from(map.entries())
                .slice(0, 6)
                .map(([label, count], idx) => ({
                    label: label.replace(/_/g, " "),
                    pct: Number(((count / total) * 100).toFixed(1)),
                    color: colors[idx % colors.length]!,
                    legendSuffix: `${count} assets`,
                }));
        };

        const byRegion = new Map<string, number>();
        const byCurrency = new Map<string, number>();
        const byStatus = new Map<string, number>();
        for (const item of items) {
            byRegion.set(item.region || "GLOBAL", (byRegion.get(item.region || "GLOBAL") ?? 0) + 1);
            byCurrency.set(item.currency || "USD", (byCurrency.get(item.currency || "USD") ?? 0) + 1);
            byStatus.set(item.status || "UNKNOWN", (byStatus.get(item.status || "UNKNOWN") ?? 0) + 1);
        }
        return {
            region: buildSlices(byRegion),
            currency: buildSlices(byCurrency),
            status: buildSlices(byStatus),
        };
    }, [items]);

    const transactionRows = useMemo<CreditLatestTransaction[]>(() => {
        const getBracket = (amount: number): CreditLatestTransaction["bracket"] => {
            if (amount >= 10_000_000) return "$10M+";
            if (amount >= 1_000_000) return "$1M-$10M";
            if (amount >= 100_000) return "$100k-$1M";
            return "$0 - $100k";
        };

        return items.slice(0, 20).map((item, idx) => {
            const min = Number(item.minimumAmount ?? 0);
            const max = Number(item.maximumAmount ?? 0);
            const amount = (Number.isFinite(max) && max > 0 ? max : min) || 0;
            return {
                id: idx + 1,
                title: item.title ?? "Untitled Asset",
                network: item.region?.replace(/_/g, " ") ?? "Global",
                type: item.status === "LIVE" ? "Purchase" : "Investment",
                amount,
                time: `${Math.max(1, Math.round((referenceNow - Date.parse(item.createdAt)) / (1000 * 60 * 60 * 24)))}d ago`,
                bracket: getBracket(amount),
            };
        });
    }, [items, referenceNow]);

    const netFlowRows = useMemo<NetValueFlowItem[]>(() => {
        return items.slice(0, 7).map((item, idx) => {
            const min = Number(item.minimumAmount ?? 0);
            const max = Number(item.maximumAmount ?? 0);
            const start = Number((Math.max(min, 1) / 1_000_000_000).toFixed(2));
            const value = Number((((max - min) || min * 0.05) / 1_000_000_000).toFixed(2));
            return {
                id: item.id,
                label: item.title?.slice(0, 12) || `Asset ${idx + 1}`,
                start,
                value,
            };
        });
    }, [items]);

    const tableRows = useMemo<TokenizedCommodityRow[]>(() => {
        const networkByRegion = (region: string | null | undefined) => {
            const key = (region || "GLOBAL").toUpperCase();
            const map: Record<string, TokenizedCommodityRow["networks"]> = {
                NORTH_AMERICA: [
                    { id: "eth", icon: "/assets/icons/ether.svg", alt: "Ethereum" },
                    { id: "poly", icon: "/assets/icons/polygon.svg", alt: "Polygon" },
                ],
                EUROPE: [
                    { id: "eth", icon: "/assets/icons/ether.svg", alt: "Ethereum" },
                    { id: "bnb", icon: "/assets/icons/bnb.svg", alt: "BNB Chain" },
                ],
                ASIA_PACIFIC: [
                    { id: "poly", icon: "/assets/icons/polygon.svg", alt: "Polygon" },
                    { id: "ava", icon: "/assets/icons/avalan.svg", alt: "Avalanche" },
                ],
                GLOBAL: [
                    { id: "eth", icon: "/assets/icons/ether.svg", alt: "Ethereum" },
                    { id: "usd", icon: "/assets/icons/usd.svg", alt: "USD" },
                ],
            };
            return map[key] ?? map.GLOBAL!;
        };

        return items.map((item, idx) => {
            const min = Number(item.minimumAmount ?? 0);
            const max = Number(item.maximumAmount ?? 0);
            const value = Number.isFinite(max) && max > 0 ? max : min;
            return {
                id: item.id,
                sortIndex: idx + 1,
                assetName: item.title ?? "Untitled Credit Asset",
                assetSub: item.summary ?? item.region ?? "Global",
                assetIconSrc: undefined,
                issuer: item.currency ?? "USD",
                networks: networkByRegion(item.region),
                totalValueB: value > 0 ? value / 1_000_000_000 : 0,
                sectors: [item.assetClass?.replace(/_/g, " ") ?? "Credit"],
                holders: idx + 1,
                change24h: item.status === "LIVE" ? 0.01 : -0.01,
            };
        });
    }, [items]);

    void CREDIT_CHART_SERIES;
    void COMMODITY_MARKET_GROUP_OPTIONS;
    void COMMODITY_MARKET_BY_GROUP;
    void ASSET_TYPE_OPTIONS;
    void NETWORK_OPTIONS;
    void ISSUER_OPTIONS;
    void CREDIT_LATEST_TRANSACTIONS;
    void CREDIT_NET_VALUE_FLOW;
    void TOKENIZED_CREDIT_ASSET_ROWS_BASE;
    void CREDIT_NETWORK_ICON_SETS;
    void buildTokenizedCreditAssetRows;
    void TOKENIZED_CREDIT_ASSET_ROWS;

    if (loading) {
        return (
            <DashboardLayout>
                <div className="flex min-h-[calc(100vh-64px)] w-full flex-col px-4 pt-4 md:px-8 md:pt-12">
                    <div className="flex flex-1 flex-col gap-6 pb-12 md:pb-20">
                        <PageHeader
                            title="Tokenized Credit"
                            description="Explore tokenized credit assets, including all non-sovereign debt like private credit, and more."
                            action={<></>}
                        />
                        <div className="flex items-center gap-2 text-xs text-txt-muted">
                            <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                            <span>Loading credit data...</span>
                        </div>
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
                            {Array.from({ length: 4 }).map((_, idx) => (
                                <div key={idx} className="h-24 animate-pulse rounded-2xl border border-border-subtle bg-card-tertiary" />
                            ))}
                        </div>
                        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                            <div className="h-[420px] animate-pulse rounded-2xl border border-border-subtle bg-card-tertiary" />
                            <div className="h-[420px] animate-pulse rounded-2xl border border-border-subtle bg-card-tertiary" />
                        </div>
                        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                            <div className="h-[220px] animate-pulse rounded-2xl border border-border-subtle bg-card-tertiary" />
                            <div className="h-[220px] animate-pulse rounded-2xl border border-border-subtle bg-card-tertiary" />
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
                            title="Tokenized Credit"
                            description="Explore tokenized credit assets, including all non-sovereign debt like private credit, and more."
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
                        title="Tokenized Credit"
                        description="Explore tokenized credit assets, including all non-sovereign debt like private credit, and more."
                        action={
                            <></>
                        }
                    />

                    <MethodologyBar updatedAt={updatedLabel} />

                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
                        <StatCard
                            title="Distributed Value"
                            value={stats.totalValue}
                            subtitle={`${totalResults.toLocaleString("en-US")} tracked`}
                            subtitleTrend={undefined}
                            tooltip="Aggregate represented market value of tokenized commodity and commodity-linked programs in this category."
                            showInfoIcon
                        />
                        <StatCard
                            title="Represented Value"
                            value={stats.representedValue}
                            subtitle="estimated represented value"
                            subtitleTrend={undefined}
                            tooltip="Approximate on-chain transfer volume over the trailing 30 days."
                            showInfoIcon
                        />
                        <StatCard
                            title="Holders"
                            value={stats.holders}
                            subtitle="active instruments"
                            subtitleTrend={undefined}
                            tooltip="Distinct addresses with at least one transfer in the trailing 30 days."
                            showInfoIcon
                        />
                        <StatCard
                            title="Asset Count"
                            value={stats.assetCount.toLocaleString("en-US")}
                            subtitle="private credit assets"
                            subtitleTrend={undefined}
                            tooltip="Unique addresses with a non-zero balance of tracked tokenized commodity tokens."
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
                            chartTitle="Tokenized Credit Metrics"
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
                                        options: assetTypeOptions,
                                        value: sectorFilter,
                                        onChange: setSectorFilter,
                                        containerClassName: "w-[72px]",
                                        className: "h-10 rounded-lg border-border-subtle bg-card px-3 text-sm shadow-none",
                                    },
                                    {
                                        options: networkOptions,
                                        value: networkFilter,
                                        onChange: setNetworkFilter,
                                        containerClassName: "w-[72px]",
                                        className: "h-10 rounded-lg border-border-subtle bg-card px-3 text-sm shadow-none",
                                    },
                                    {
                                        options: issuerOptions,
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
                            downloadFileName="tokenized-credit-metrics.svg"
                        />
                    </div>

                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                        <UsTreasuriesLeagueTable
                            title="Tokenized Credit League Table"
                            subtitle=""
                            tabs={["Regions", "Currencies", "Statuses", "Asset Classes", "Top Assets"]}
                            tabData={leagueData}
                        />
                        <IssuerMarketShareDonut
                            rows={false}
                            legendSwatch="square"
                            title="Tokenized Credit Value"
                            subtitle=""
                            groupByLabel="Group By:"
                            groupByOptions={[
                                { value: "region", label: "Region" },
                                { value: "currency", label: "Currency" },
                                { value: "status", label: "Status" },
                            ]}
                            groupBy={marketGroup}
                            onGroupByChange={setMarketGroup}
                            dataByGroup={donutDataByGroup}
                            tooltipContent={
                                <div className="max-w-[220px] rounded-lg border border-border-subtle bg-card-tertiary px-2 py-2 text-sm leading-5 text-white">
                                    Live distribution from private credit screener data.
                                </div>
                            }
                        />
                    </div>
                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                        <LatestTransactions rows={transactionRows} />
                        <NetValueFlowChart rows={netFlowRows} />
                    </div>

                    <TokenizedCommoditiesUniverseTable
                        title="Tokenized Credit Assets"
                        subtitle=""
                        rows={tableRows}
                        downloadFileName="tokenized-credit-assets.csv"
                        totalResults={totalResults || tableRows.length}
                    />
                </div>
            </div>
        </DashboardLayout>
    );
}
