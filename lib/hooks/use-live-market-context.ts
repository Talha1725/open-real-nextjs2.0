"use client";

import { useEffect, useMemo, useState } from "react";
import {
    fetchMarketOverviewHistorical,
    fetchPublicMarketPage,
} from "@/lib/api/market";
import {
    extractLiveMarket,
    getLiveMarketHistoricalPoints,
    normalizeLiveMarketHistoricalPoints,
} from "@/lib/market/live-market";
import type { LiveMarket } from "@/types/market";

type HistoricalPoint = { date: string; totalValue: number };

type UseLiveMarketContextOptions = {
    path: string;
    query?: Record<string, string | number | boolean | undefined>;
    includeHistorical?: boolean;
    period?: "month" | "quarter" | "year";
};

export function useLiveMarketContext({
    path,
    query,
    includeHistorical = false,
    period = "month",
}: UseLiveMarketContextOptions) {
    const serializedQuery = JSON.stringify(query ?? {});
    const [payload, setPayload] = useState<unknown>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [historical, setHistorical] = useState<HistoricalPoint[]>([]);
    const [historicalLoading, setHistoricalLoading] = useState(includeHistorical);
    const [historicalError, setHistoricalError] = useState<string | null>(null);

    useEffect(() => {
        let active = true;

        const load = async () => {
            setLoading(true);
            setError(null);
            try {
                const response = await fetchPublicMarketPage(
                    path,
                    JSON.parse(serializedQuery) as Record<string, string | number | boolean | undefined>,
                );
                if (!active) return;
                setPayload(response);
            } catch (err) {
                console.error(`Failed to load live market context for ${path}:`, err);
                if (!active) return;
                setPayload(null);
                setError("Failed to load live market context.");
            } finally {
                if (active) setLoading(false);
            }
        };

        load();
        return () => {
            active = false;
        };
    }, [path, serializedQuery]);

    const liveMarket = useMemo(() => extractLiveMarket(payload), [payload]);

    useEffect(() => {
        if (!includeHistorical) {
            setHistorical([]);
            setHistoricalLoading(false);
            setHistoricalError(null);
            return;
        }

        const embedded = getLiveMarketHistoricalPoints(liveMarket, period);
        if (embedded.length > 0) {
            setHistorical(embedded);
            setHistoricalLoading(false);
            setHistoricalError(null);
            return;
        }

        let active = true;

        const loadHistorical = async () => {
            setHistoricalLoading(true);
            setHistoricalError(null);
            try {
                const response = await fetchMarketOverviewHistorical(period);
                if (!active) return;
                const points = normalizeLiveMarketHistoricalPoints(
                    (response as { dataPoints?: Array<{ date?: string; totalTvl?: number; totalValue?: number }> })
                        ?.dataPoints,
                );
                setHistorical(points);
            } catch (err) {
                console.error(`Failed to load fallback market history for ${path}:`, err);
                if (!active) return;
                setHistorical([]);
                setHistoricalError("Failed to load historical market context.");
            } finally {
                if (active) setHistoricalLoading(false);
            }
        };

        loadHistorical();
        return () => {
            active = false;
        };
    }, [includeHistorical, liveMarket, path, period]);

    return {
        payload,
        liveMarket: liveMarket as LiveMarket | null,
        loading,
        error,
        historical,
        historicalLoading,
        historicalError,
    };
}
