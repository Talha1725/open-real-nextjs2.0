import type { UserRole } from "@/types/auth";
import { fetchInvestorListings } from "@/lib/api/listings";
import {
    adminNavItems,
    authenticatedNavItems,
    issuerNavItems,
    navItems,
    superAdminNavItems,
} from "@/lib/constants/navigation";
import { formatEnumLabel } from "@/lib/utils/format";

export type SearchAudience = "public" | "authenticated" | "issuer" | "admin" | "super_admin";

export type SearchResult = {
    id: string;
    title: string;
    description: string;
    href: string;
    category: string;
    keywords: string[];
    audiences: SearchAudience[];
};

type SearchScoredResult = {
    result: SearchResult;
    score: number;
    matchedTerms: number;
    phraseMatches: number;
};

const MAX_RESULTS = 20;

const STOP_WORDS = new Set([
    "a",
    "an",
    "and",
    "are",
    "as",
    "at",
    "by",
    "for",
    "from",
    "get",
    "help",
    "how",
    "i",
    "in",
    "into",
    "is",
    "me",
    "my",
    "of",
    "on",
    "or",
    "our",
    "pending",
    "the",
    "to",
    "track",
    "with",
    "your",
]);

const routeMetadata: Record<string, { description: string; keywords: string[]; category?: string }> = {
    "/overview": {
        description: "Aggregated research and insights on private market assets across global markets.",
        keywords: ["market overview", "research", "insights", "assets", "global markets", "methodology"],
    },
    "/education": {
        description: "Educational resources and articles about tokenized assets and platform concepts.",
        keywords: ["education", "articles", "guides", "learning", "resources"],
    },
    "/legal": {
        description: "Platform legal information, terms, and policies.",
        keywords: ["legal", "terms", "policies", "compliance", "notice"],
    },
    "/home": {
        description: "Investor dashboard with verification status and opportunity summary.",
        keywords: ["home", "dashboard", "investor", "verification", "summary"],
    },
    "/listings": {
        description: "Browse available investment listings and opportunities.",
        keywords: ["listings", "opportunities", "investments", "assets", "browse deals"],
    },
    "/portfolio": {
        description: "Track your investments and pending requests.",
        keywords: ["portfolio", "investments", "pending requests", "holdings", "portfolio value", "distributions"],
    },
    "/transfer-hub": {
        description: "Manage transfer requests, notices, and transfer history.",
        keywords: ["transfer hub", "transfers", "requests", "notices", "history", "priority notices"],
    },
    "/account": {
        description: "Manage profile, verification status, and linked account details.",
        keywords: ["account settings", "profile", "verification", "details", "preferences"],
    },
    "/account/bank-details": {
        description: "Manage investor bank details used for transfers and settlements.",
        keywords: ["bank details", "settlement", "payments", "transfers", "account"],
    },
    "/account/verification": {
        description: "Complete investor verification to unlock opportunities.",
        keywords: ["verification", "kyc", "eligibility", "approval", "identity"],
    },
    "/support": {
        description: "Get help with your account and investments.",
        keywords: ["support", "help", "faq", "tickets", "complaints"],
    },
    "/support/tickets": {
        description: "Review and track investor support tickets.",
        keywords: ["support tickets", "cases", "requests", "help", "track tickets"],
    },
    "/support/tickets/new": {
        description: "Create a new support request.",
        keywords: ["new support ticket", "open ticket", "request help", "contact support"],
        category: "Action",
    },
    "/issuer/dashboard": {
        description: "Overview of issuer KYB status and recent opportunities.",
        keywords: ["issuer dashboard", "kyb", "recent opportunities", "issuer overview"],
    },
    "/issuer/opportunities": {
        description: "Review and manage issuer opportunities.",
        keywords: ["issuer opportunities", "pipeline", "offerings", "manage opportunities"],
    },
    "/issuer/opportunities/new": {
        description: "Create and submit a new issuer opportunity.",
        keywords: ["create opportunity", "new issuer opportunity", "submit opportunity"],
        category: "Action",
    },
    "/issuer/profile": {
        description: "Manage issuer profile details and business information.",
        keywords: ["issuer profile", "business information", "company profile"],
    },
    "/issuer/support": {
        description: "Access issuer-specific support resources.",
        keywords: ["issuer support", "help", "support resources"],
    },
    "/admin": {
        description: "Operational admin overview with KPIs and recent activity.",
        keywords: ["admin dashboard", "operations", "kpis", "recent activity"],
    },
    "/admin/kyc": {
        description: "Review investor KYC submissions and statuses.",
        keywords: ["kyc queue", "investor verification", "review kyc", "compliance"],
    },
    "/admin/kyb": {
        description: "Review business KYB submissions and statuses.",
        keywords: ["kyb queue", "business verification", "review kyb", "compliance"],
    },
    "/admin/opportunities": {
        description: "Review opportunity submissions and approval workflow.",
        keywords: ["opportunity review", "approve opportunities", "review submissions"],
    },
    "/admin/requests": {
        description: "Monitor platform requests and request statuses.",
        keywords: ["request monitor", "pending requests", "request status", "monitor requests"],
    },
    "/admin/transfers": {
        description:
            "Compliance transfer monitor: in-flight cases, exceptions, exports, and drill-down to case actions.",
        keywords: [
            "compliance transfer monitor",
            "transfer monitor",
            "transfer cases",
            "exceptions",
            "rofr",
            "registry",
        ],
    },
    "/admin/audit": {
        description: "Review platform audit logs and operational events.",
        keywords: ["audit log", "activity log", "events", "history"],
    },
    "/admin/content": {
        description: "Manage admin content and platform messaging.",
        keywords: ["content", "cms", "platform messaging"],
    },
    "/admin/users": {
        description: "Review platform users and account details.",
        keywords: ["users", "accounts", "members", "user management"],
    },
    "/admin/reports": {
        description: "View platform reports and analytics.",
        keywords: ["reports", "analytics", "reporting"],
    },
    "/admin/settings": {
        description: "Access admin settings and configuration pages.",
        keywords: ["admin settings", "configuration", "branding", "integrations", "workflows"],
    },
    "/super-admin": {
        description: "Super admin platform overview.",
        keywords: ["super admin", "platform", "tenants", "health", "billing"],
    },
    "/super-admin/tenants": {
        description: "Review and manage platform tenants.",
        keywords: ["tenants", "tenant management", "organizations"],
    },
    "/super-admin/platform": {
        description: "Review overall platform health.",
        keywords: ["health", "platform health", "status"],
    },
    "/super-admin/billing": {
        description: "Review platform billing and subscription details.",
        keywords: ["billing", "subscriptions", "payments"],
    },
};

const baseSearchResults: SearchResult[] = [
    {
        id: "public-overview",
        title: "Market Overview",
        description: routeMetadata["/overview"].description,
        href: "/overview",
        category: "Page",
        keywords: routeMetadata["/overview"].keywords,
        audiences: ["public", "authenticated", "issuer", "admin", "super_admin"],
    },
    {
        id: "public-education",
        title: "Education",
        description: routeMetadata["/education"].description,
        href: "/education",
        category: "Page",
        keywords: routeMetadata["/education"].keywords,
        audiences: ["public", "authenticated", "issuer", "admin", "super_admin"],
    },
    {
        id: "public-legal",
        title: "Legal",
        description: routeMetadata["/legal"].description,
        href: "/legal",
        category: "Page",
        keywords: routeMetadata["/legal"].keywords,
        audiences: ["public", "authenticated", "issuer", "admin", "super_admin"],
    },
    {
        id: "investor-bank-details",
        title: "Bank Details",
        description: routeMetadata["/account/bank-details"].description,
        href: "/account/bank-details",
        category: "Page",
        keywords: routeMetadata["/account/bank-details"].keywords,
        audiences: ["authenticated"],
    },
    {
        id: "investor-verification",
        title: "Account Verification",
        description: routeMetadata["/account/verification"].description,
        href: "/account/verification",
        category: "Page",
        keywords: routeMetadata["/account/verification"].keywords,
        audiences: ["authenticated"],
    },
    {
        id: "investor-support-tickets",
        title: "Support Tickets",
        description: routeMetadata["/support/tickets"].description,
        href: "/support/tickets",
        category: "Page",
        keywords: routeMetadata["/support/tickets"].keywords,
        audiences: ["authenticated"],
    },
    {
        id: "investor-new-ticket",
        title: "New Support Ticket",
        description: routeMetadata["/support/tickets/new"].description,
        href: "/support/tickets/new",
        category: "Action",
        keywords: routeMetadata["/support/tickets/new"].keywords,
        audiences: ["authenticated"],
    },
];

function slugToWords(input: string) {
    return input.replace(/[-_/]+/g, " ").trim();
}

function normalizeText(value: string) {
    return value.toLowerCase().replace(/[^a-z0-9\s/-]+/g, " ").replace(/\s+/g, " ").trim();
}

function tokenize(value: string) {
    return normalizeText(value)
        .split(" ")
        .filter((token) => token.length > 1 && !STOP_WORDS.has(token));
}

function dedupeKeywords(values: string[]) {
    return Array.from(new Set(values.map((value) => normalizeText(value)).filter(Boolean)));
}

function createNavSearchResults(
    items: Array<{ href: string; label: string }>,
    audiences: SearchAudience[],
    prefix: string,
) {
    return items.map((item) => {
        const metadata = routeMetadata[item.href];
        return {
            id: `${prefix}-${item.href}`,
            title: item.label,
            description: metadata?.description ?? `${item.label} page`,
            href: item.href,
            category: metadata?.category ?? "Navigation",
            keywords: dedupeKeywords([
                item.label,
                slugToWords(item.href),
                ...(metadata?.keywords ?? []),
            ]),
            audiences,
        } satisfies SearchResult;
    });
}

const navSearchResults: SearchResult[] = [
    ...createNavSearchResults(navItems, ["public", "authenticated", "issuer", "admin", "super_admin"], "nav"),
    ...createNavSearchResults(authenticatedNavItems, ["authenticated"], "auth"),
    ...createNavSearchResults(issuerNavItems, ["issuer"], "issuer"),
    ...createNavSearchResults(adminNavItems, ["admin"], "admin"),
    ...createNavSearchResults(superAdminNavItems, ["super_admin"], "super-admin"),
];

const searchIndex = [...baseSearchResults, ...navSearchResults];

function getAudienceForRole(role?: UserRole | null): SearchAudience {
    switch (role) {
        case "ISSUER":
            return "issuer";
        case "ADMIN":
            return "admin";
        case "SUPER_ADMIN":
            return "super_admin";
        case "REGISTERED":
        case "VERIFIED":
            return "authenticated";
        default:
            return "public";
    }
}

function isVisibleToAudience(result: SearchResult, audience: SearchAudience) {
    const visibilityByAudience: Record<SearchAudience, SearchAudience[]> = {
        public: ["public"],
        authenticated: ["public", "authenticated"],
        issuer: ["public", "issuer"],
        admin: ["public", "admin"],
        super_admin: ["public", "super_admin"],
    };

    return result.audiences.some((entry) => visibilityByAudience[audience].includes(entry));
}

function countPhraseMatches(result: SearchResult, normalizedQuery: string) {
    if (!normalizedQuery || normalizedQuery.length < 3) {
        return 0;
    }

    const fields = [
        normalizeText(result.title),
        normalizeText(result.description),
        ...result.keywords,
    ];

    return fields.reduce((total, field) => total + (field.includes(normalizedQuery) ? 1 : 0), 0);
}

function getMatchedTerms(result: SearchResult, queryTerms: string[]) {
    if (queryTerms.length === 0) {
        return 0;
    }

    const fields = [
        normalizeText(result.title),
        normalizeText(result.description),
        ...result.keywords,
    ];

    return queryTerms.filter((term) => fields.some((field) => field.includes(term))).length;
}

function passesCoverage(matchedTerms: number, phraseMatches: number, totalTerms: number) {
    if (phraseMatches > 0) {
        return true;
    }
    if (totalTerms <= 1) {
        return matchedTerms >= 1;
    }
    if (totalTerms === 2) {
        return matchedTerms >= 1;
    }
    if (totalTerms <= 4) {
        return matchedTerms >= 2;
    }
    return matchedTerms >= Math.ceil(totalTerms / 2);
}

function getScore(result: SearchResult, normalizedQuery: string, queryTerms: string[]) {
    const title = normalizeText(result.title);
    const description = normalizeText(result.description);
    const phraseMatches = countPhraseMatches(result, normalizedQuery);
    const matchedTerms = getMatchedTerms(result, queryTerms);

    if (!passesCoverage(matchedTerms, phraseMatches, queryTerms.length)) {
        return null;
    }

    let score = 0;

    if (title === normalizedQuery) {
        score += 250;
    } else if (title.startsWith(normalizedQuery)) {
        score += 150;
    } else if (title.includes(normalizedQuery)) {
        score += 110;
    }

    if (description.includes(normalizedQuery)) {
        score += 140;
    }

    score += phraseMatches * 80;
    score += matchedTerms * 35;
    score += (queryTerms.length > 0 ? matchedTerms / queryTerms.length : 0) * 60;

    if (queryTerms.some((term) => title.includes(term))) {
        score += 20;
    }
    if (queryTerms.every((term) => title.includes(term))) {
        score += 30;
    }

    if (result.category === "Page") {
        score += 8;
    }

    return { score, matchedTerms, phraseMatches };
}

export function sanitizeSearchQuery(query: string) {
    return query.trim().replace(/\s+/g, " ").slice(0, 120);
}

function canSearchInvestorListings(role?: UserRole | null) {
    return role === "REGISTERED" || role === "VERIFIED";
}

export function searchFrontendContent(query: string, role?: UserRole | null) {
    const sanitizedQuery = sanitizeSearchQuery(query);
    const normalizedQuery = normalizeText(sanitizedQuery);
    const queryTerms = tokenize(sanitizedQuery);

    if (!normalizedQuery) {
        return [];
    }

    const audience = getAudienceForRole(role);

    return searchIndex
        .filter((result) => isVisibleToAudience(result, audience))
        .reduce<SearchScoredResult[]>((accumulator, result) => {
            const scoreData = getScore(result, normalizedQuery, queryTerms);
            if (!scoreData) {
                return accumulator;
            }

            accumulator.push({
                result,
                score: scoreData.score,
                matchedTerms: scoreData.matchedTerms,
                phraseMatches: scoreData.phraseMatches,
            });
            return accumulator;
        }, [])
        .sort((left, right) => {
            if (right.score !== left.score) {
                return right.score - left.score;
            }
            if (right.phraseMatches !== left.phraseMatches) {
                return right.phraseMatches - left.phraseMatches;
            }
            if (right.matchedTerms !== left.matchedTerms) {
                return right.matchedTerms - left.matchedTerms;
            }
            return left.result.title.localeCompare(right.result.title);
        })
        .map((entry) => entry.result)
        .filter((result, index, array) => array.findIndex((item) => item.href === result.href) === index)
        .slice(0, MAX_RESULTS);
}

export async function searchListingContent(query: string, role?: UserRole | null): Promise<SearchResult[]> {
    const sanitizedQuery = sanitizeSearchQuery(query);

    if (!sanitizedQuery || !canSearchInvestorListings(role)) {
        return [];
    }

    const response = await fetchInvestorListings({
        search: sanitizedQuery,
        status: "LIVE",
        page: 1,
        limit: 10,
    });

    return response.data.map((listing) => ({
        id: `listing-${listing.id}`,
        title: listing.title,
        description: listing.summary || `${formatEnumLabel(listing.assetClass)} opportunity in ${formatEnumLabel(listing.region)}.`,
        href: `/listings/${listing.id}`,
        category: "Listing",
        keywords: dedupeKeywords([
            listing.title,
            formatEnumLabel(listing.assetClass),
            formatEnumLabel(listing.region),
            listing.summary || "",
            "investment opportunity",
        ]),
        audiences: ["authenticated"],
    }));
}
