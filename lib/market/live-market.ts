import type { LiveMarket } from "@/types/market";

type HistoricalPoint = { date: string; totalValue: number };

export function extractLiveMarket(payload: unknown): LiveMarket | null {
    if (Array.isArray(payload)) {
        const first = payload[0] as Record<string, unknown> | undefined;
        if (first?.liveMarket && typeof first.liveMarket === "object") {
            return first.liveMarket as LiveMarket;
        }
        return null;
    }

    if (!payload || typeof payload !== "object") return null;

    const obj = payload as Record<string, unknown>;

    if (obj.marketData && typeof obj.marketData === "object") {
        return obj.marketData as LiveMarket;
    }

    if (obj.liveMarket && typeof obj.liveMarket === "object") {
        return obj.liveMarket as LiveMarket;
    }

    return null;
}

export function normalizeLiveMarketHistoricalPoints(
    dataPoints: Array<{ date?: string; totalTvl?: number; totalValue?: number }> | undefined,
): HistoricalPoint[] {
    if (!Array.isArray(dataPoints) || dataPoints.length === 0) return [];

    const byDate = new Map<string, number>();

    for (const point of dataPoints) {
        if (!point?.date) continue;
        const timestamp = Date.parse(point.date);
        if (Number.isNaN(timestamp)) continue;

        const value = Number(point.totalTvl ?? point.totalValue ?? 0);
        if (!Number.isFinite(value) || value <= 0) continue;

        const prev = byDate.get(point.date) ?? 0;
        byDate.set(point.date, Math.max(prev, value));
    }

    return Array.from(byDate.entries())
        .map(([date, totalValue]) => ({ date, totalValue }))
        .sort((a, b) => Date.parse(a.date) - Date.parse(b.date));
}

export function getLiveMarketHistoricalPoints(
    liveMarket: LiveMarket | null,
    period?: string,
): HistoricalPoint[] {
    if (!liveMarket) return [];
    
    // 1. Try to extract from RWA Intel analytics (Dune) if available
    const rwaIntel = (liveMarket as Record<string, unknown>)?.rwaIntel as Record<string, unknown> | undefined;
    const analytics = (rwaIntel?.analytics || (rwaIntel?.treasuries as Record<string, unknown>)?.analytics || (rwaIntel?.stablecoins as Record<string, unknown>)?.analytics) as { rows?: Record<string, unknown>[] } | undefined;
    
    if (Array.isArray(analytics?.rows) && analytics.rows.length > 0) {
        const rows = analytics.rows;
        const hasDate = rows.some(r => r.dt || r.date || r.timestamp);
        
        if (hasDate) {
            const points: HistoricalPoint[] = rows.map(row => {
                const date = row.dt || row.date || row.timestamp;
                // Sum all numeric fields except date-like ones to get "Total TVL" if not explicit
                const totalValue = row.total_tvl || row.tvl || 
                    Object.entries(row)
                        .filter(([k, v]) => typeof v === 'number' && !['id', 'query_id'].includes(k))
                        .reduce((sum, [, v]) => sum + (v as number), 0);
                
                return { date: String(date), totalValue: Number(totalValue) };
            }).filter(p => p.date && p.totalValue > 0);
            
            if (points.length > 0) {
                return points.sort((a, b) => Date.parse(a.date) - Date.parse(b.date));
            }
        }
    }

    // 2. Fallback to standard historical data (CoinGecko)
    if (!liveMarket?.historical) return [];
    if (period && liveMarket.historical.period && liveMarket.historical.period !== period) {
        return [];
    }
    return normalizeLiveMarketHistoricalPoints(liveMarket.historical.dataPoints);
}
