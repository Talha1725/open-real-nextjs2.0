import type { PublicAssetScreenerItem, PublicAssetScreenerResponse } from "@/types/market";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "/api/v1";

function buildPublicMarketUrl(
  path: string,
  query?: Record<string, string | number | boolean | undefined>,
) {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const isAbsoluteBase = /^https?:\/\//i.test(API_BASE);
  let url: URL;

  if (isAbsoluteBase) {
    const baseUrl = new URL(API_BASE);
    const basePath = baseUrl.pathname.replace(/\/+$/, "");
    url = new URL(`${basePath}${normalizedPath}`, baseUrl.origin);
  } else {
    const prefix = API_BASE.replace(/\/+$/, "");
    url = new URL(`${prefix}${normalizedPath}`, "http://localhost");
  }

  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value === undefined || value === null || value === "") continue;
      url.searchParams.set(key, String(value));
    }
  }

  return isAbsoluteBase ? url.toString() : `${url.pathname}${url.search}`;
}

export async function fetchPublicMarketPage(
  path: string,
  query?: Record<string, string | number | boolean | undefined>,
) {
  const res = await fetch(buildPublicMarketUrl(path, query), {
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Failed to fetch public market page: ${path}`);
  return res.json();
}

export async function fetchMarketOverview() {
  const res = await fetch(`${API_BASE}/public/market-overview`, {
    cache: "no-store",
  });
  if (!res.ok) throw new Error("Failed to fetch market overview");
  return res.json();
}

export async function fetchNews() {
  const res = await fetch(`${API_BASE}/public/market/news`, {
    cache: "no-store",
  });
  if (!res.ok) throw new Error("Failed to fetch news");
  return res.json();
}

export async function fetchMarketPortal() {
  return fetchPublicMarketPage("/public/market/portal");
}

export async function fetchMarketNews(limit = 20) {
  const res = await fetch(`${API_BASE}/public/market/news?limit=${limit}`, {
    cache: "no-store",
  });
  if (!res.ok) throw new Error("Failed to fetch market news");
  return res.json();
}

export async function fetchPublicAssetScreener(params?: {
  assetClass?: string;
  region?: string;
  status?: "LIVE" | "CLOSED";
  search?: string;
  section?: string;
  includeStablecoins?: boolean;
  page?: number;
  limit?: number;
}): Promise<PublicAssetScreenerResponse> {
  const q = new URLSearchParams();
  if (params?.assetClass) q.set("assetClass", params.assetClass);
  if (params?.region) q.set("region", params.region);
  if (params?.status) q.set("status", params.status);
  if (params?.search) q.set("search", params.search);
  if (params?.section) q.set("section", params.section);
  if (params?.includeStablecoins) q.set("includeStablecoins", "true");
  if (params?.page) q.set("page", String(params.page));
  if (params?.limit) q.set("limit", String(params.limit));

  const suffix = q.toString();
  const res = await fetch(
    `${API_BASE}/public/market/asset-screener${suffix ? `?${suffix}` : ""}`,
    { cache: "no-store" },
  );
  if (!res.ok) throw new Error("Failed to fetch public asset screener");
  return res.json();
}

/** Fetches every page until `meta.total` is reached (or no more rows). Backend max `limit` is 100. */
export async function fetchPublicAssetScreenerAll(
  params?: Parameters<typeof fetchPublicAssetScreener>[0] & {
    pageSize?: number;
    maxPages?: number;
  },
): Promise<PublicAssetScreenerResponse> {
  const { pageSize: pageSizeRaw = 100, maxPages = 25, ...rawFilters } = params ?? {};
  const { page: _ignorePage, limit: _ignoreLimit, ...filters } = rawFilters;
  void _ignorePage;
  void _ignoreLimit;
  const pageSize = Math.min(pageSizeRaw, 100);

  const aggregated: PublicAssetScreenerItem[] = [];
  let last: PublicAssetScreenerResponse | null = null;

  for (let page = 1; page <= maxPages; page++) {
    const res = await fetchPublicAssetScreener({ ...filters, page, limit: pageSize });
    last = res;
    aggregated.push(...res.data);
    const total = res.meta?.total ?? aggregated.length;
    if (aggregated.length >= total || res.data.length === 0) break;
  }

  const baseMeta = last?.meta;
  return {
    data: aggregated,
    meta: {
      page: 1,
      limit: aggregated.length,
      total: baseMeta?.total ?? aggregated.length,
      totalPages: 1,
    },
    filters: last?.filters ?? { assetClasses: [], regions: [] },
  };
}

export async function fetchMarketOverviewHistorical(
  period: "month" | "quarter" | "year" = "month",
) {
  const res = await fetch(
    `${API_BASE}/public/market-overview/historical?period=${period}`,
    { cache: "no-store" },
  );
  if (!res.ok) throw new Error("Failed to fetch historical market overview");
  return res.json();
}
