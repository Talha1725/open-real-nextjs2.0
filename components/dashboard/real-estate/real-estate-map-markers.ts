import type { PublicAssetScreenerItem } from "@/types/market";

export type RegionGeo = {
    lat: number;
    lng: number;
    code: string;
    country: string;
};

/** Centroids for API region / domicile enums (and common aliases). */
const REGION_GEO: Record<string, RegionGeo> = {
    // Americas
    US: { lat: 39.8283, lng: -98.5795, code: "US", country: "United States" },
    USA: { lat: 39.8283, lng: -98.5795, code: "US", country: "United States" },
    UNITED_STATES: { lat: 39.8283, lng: -98.5795, code: "US", country: "United States" },
    AMERICA: { lat: 39.8283, lng: -98.5795, code: "US", country: "United States" },
    CA: { lat: 61.0666922, lng: -107.991707, code: "CA", country: "Canada" },
    CAN: { lat: 61.0666922, lng: -107.991707, code: "CA", country: "Canada" },
    CANADA: { lat: 61.0666922, lng: -107.991707, code: "CA", country: "Canada" },
    MX: { lat: 23.634501, lng: -102.552784, code: "MX", country: "Mexico" },
    MEXICO: { lat: 23.634501, lng: -102.552784, code: "MX", country: "Mexico" },
    NORTH_AMERICA: { lat: 48.1667, lng: -100.1667, code: "NA", country: "North America" },
    SOUTH_AMERICA: { lat: -14.235, lng: -51.9253, code: "SA", country: "South America" },
    BR: { lat: -14.235, lng: -51.9253, code: "BR", country: "Brazil" },
    BRA: { lat: -14.235, lng: -51.9253, code: "BR", country: "Brazil" },
    BRAZIL: { lat: -14.235, lng: -51.9253, code: "BR", country: "Brazil" },

    // Europe
    GB: { lat: 54.7023545, lng: -3.2765753, code: "GB", country: "United Kingdom" },
    GBR: { lat: 54.7023545, lng: -3.2765753, code: "GB", country: "United Kingdom" },
    UK: { lat: 54.7023545, lng: -3.2765753, code: "GB", country: "United Kingdom" },
    UNITED_KINGDOM: { lat: 54.7023545, lng: -3.2765753, code: "GB", country: "United Kingdom" },
    DE: { lat: 51.165691, lng: 10.451526, code: "DE", country: "Germany" },
    DEU: { lat: 51.165691, lng: 10.451526, code: "DE", country: "Germany" },
    GERMANY: { lat: 51.165691, lng: 10.451526, code: "DE", country: "Germany" },
    FR: { lat: 46.603354, lng: 1.8883335, code: "FR", country: "France" },
    FRA: { lat: 46.603354, lng: 1.8883335, code: "FR", country: "France" },
    FRANCE: { lat: 46.603354, lng: 1.8883335, code: "FR", country: "France" },
    ES: { lat: 39.3260685, lng: -4.8280068, code: "ES", country: "Spain" },
    ESP: { lat: 39.3260685, lng: -4.8280068, code: "ES", country: "Spain" },
    SPAIN: { lat: 39.3260685, lng: -4.8280068, code: "ES", country: "Spain" },
    NL: { lat: 52.5001698, lng: 5.7480821, code: "NL", country: "Netherlands" },
    NLD: { lat: 52.5001698, lng: 5.7480821, code: "NL", country: "Netherlands" },
    CH: { lat: 46.818188, lng: 8.227512, code: "CH", country: "Switzerland" },
    CHE: { lat: 46.818188, lng: 8.227512, code: "CH", country: "Switzerland" },
    IT: { lat: 42.6384261, lng: 12.674297, code: "IT", country: "Italy" },
    ITA: { lat: 42.6384261, lng: 12.674297, code: "IT", country: "Italy" },
    SE: { lat: 59.6749712, lng: 14.5208584, code: "SE", country: "Sweden" },
    SWE: { lat: 59.6749712, lng: 14.5208584, code: "SE", country: "Sweden" },
    SWEDEN: { lat: 59.6749712, lng: 14.5208584, code: "SE", country: "Sweden" },
    NO: { lat: 64.574249, lng: 11.5280364, code: "NO", country: "Norway" },
    NOR: { lat: 64.574249, lng: 11.5280364, code: "NO", country: "Norway" },
    IE: { lat: 52.865196, lng: -7.9794599, code: "IE", country: "Ireland" },
    IRL: { lat: 52.865196, lng: -7.9794599, code: "IE", country: "Ireland" },
    EUROPE: { lat: 50.1109229, lng: 8.6821267, code: "EU", country: "Europe" },
    EU: { lat: 50.1109229, lng: 8.6821267, code: "EU", country: "Europe" },
    EMEA: { lat: 48.379433, lng: 31.16558, code: "EU", country: "EMEA" },

    // Middle East & Africa
    AE: { lat: 24.0002488, lng: 53.9994829, code: "AE", country: "United Arab Emirates" },
    UAE: { lat: 24.0002488, lng: 53.9994829, code: "AE", country: "United Arab Emirates" },
    ARE: { lat: 24.0002488, lng: 53.9994829, code: "AE", country: "United Arab Emirates" },
    SA: { lat: 23.885942, lng: 45.079162, code: "SA", country: "Saudi Arabia" },
    SAU: { lat: 23.885942, lng: 45.079162, code: "SA", country: "Saudi Arabia" },
    IL: { lat: 30.8124247, lng: 34.8594762, code: "IL", country: "Israel" },
    ISR: { lat: 30.8124247, lng: 34.8594762, code: "IL", country: "Israel" },
    ZA: { lat: -28.8166236, lng: 24.991639, code: "ZA", country: "South Africa" },
    ZAF: { lat: -28.8166236, lng: 24.991639, code: "ZA", country: "South Africa" },
    AFRICA: { lat: 1.650801, lng: 17.6790871, code: "AF", country: "Africa" },
    MIDDLE_EAST: { lat: 29.2985275, lng: 42.5509603, code: "ME", country: "Middle East" },

    // Asia Pacific
    SG: { lat: 1.357107, lng: 103.8264998, code: "SG", country: "Singapore" },
    SGP: { lat: 1.357107, lng: 103.8264998, code: "SG", country: "Singapore" },
    SINGAPORE: { lat: 1.357107, lng: 103.8264998, code: "SG", country: "Singapore" },
    JP: { lat: 36.204824, lng: 138.252924, code: "JP", country: "Japan" },
    JPN: { lat: 36.204824, lng: 138.252924, code: "JP", country: "Japan" },
    JAPAN: { lat: 36.204824, lng: 138.252924, code: "JP", country: "Japan" },
    CN: { lat: 35.0000663, lng: 104.999955, code: "CN", country: "China" },
    CHN: { lat: 35.0000663, lng: 104.999955, code: "CN", country: "China" },
    CHINA: { lat: 35.0000663, lng: 104.999955, code: "CN", country: "China" },
    IN: { lat: 22.3511148, lng: 78.6677428, code: "IN", country: "India" },
    IND: { lat: 22.3511148, lng: 78.6677428, code: "IN", country: "India" },
    INDIA: { lat: 22.3511148, lng: 78.6677428, code: "IN", country: "India" },
    HK: { lat: 22.350627, lng: 114.1849161, code: "HK", country: "Hong Kong" },
    HKG: { lat: 22.350627, lng: 114.1849161, code: "HK", country: "Hong Kong" },
    KR: { lat: 36.638392, lng: 127.6961188, code: "KR", country: "South Korea" },
    KOR: { lat: 36.638392, lng: 127.6961188, code: "KR", country: "South Korea" },
    TH: { lat: 14.8971921, lng: 100.83273, code: "TH", country: "Thailand" },
    THA: { lat: 14.8971921, lng: 100.83273, code: "TH", country: "Thailand" },
    AU: { lat: -24.7765596, lng: 134.755, code: "AU", country: "Australia" },
    AUS: { lat: -24.7765596, lng: 134.755, code: "AU", country: "Australia" },
    AUSTRALIA: { lat: -24.7765596, lng: 134.755, code: "AU", country: "Australia" },
    NZ: { lat: -41.5000831, lng: 172.8344077, code: "NZ", country: "New Zealand" },
    NZL: { lat: -41.5000831, lng: 172.8344077, code: "NZ", country: "New Zealand" },
    APAC: { lat: 10.3713458, lng: 115.8229117, code: "AP", country: "Asia Pacific" },
    ASIA: { lat: 30.8607757, lng: 104.195397, code: "AS", country: "Asia" },
    OCEANIA: { lat: -18.1300129, lng: 178.1476287, code: "OC", country: "Oceania" },
};

function normalizeKey(raw: string): string {
    return raw
        .trim()
        .toUpperCase()
        .replace(/[\s-]+/g, "_")
        .replace(/[^A-Z0-9_]/g, "");
}

function lookupGeo(key: string): RegionGeo | null {
    const n = normalizeKey(key);
    if (!n || n === "GLOBAL" || n === "WORLD" || n === "UNKNOWN") return null;
    if (REGION_GEO[n]) return REGION_GEO[n];
    const compact = n.replace(/_/g, "");
    if (REGION_GEO[compact]) return REGION_GEO[compact];
    return null;
}

/** Try item fields, then comma-separated tokens in labels (e.g. "Melbourne, AUS"). */
export function resolveRegionCoordinates(item: PublicAssetScreenerItem): RegionGeo | null {
    const candidates: string[] = [];
    if (item.domicileCode) candidates.push(item.domicileCode);
    if (item.region) candidates.push(item.region);
    if (item.regionLabel) candidates.push(item.regionLabel);
    if (item.domicileLabel) candidates.push(item.domicileLabel);

    for (const c of candidates) {
        const geo = lookupGeo(c);
        if (geo) return geo;
        for (const part of c.split(/[,/|]+/)) {
            const g = lookupGeo(part);
            if (g) return g;
        }
    }
    return null;
}

/** Equirectangular projection into % positions inside the map panel (padding keeps pins off the rim). */
export function latLngToMapPercent(lat: number, lng: number, pad = 5): { x: number; y: number } {
    const clampedLng = Math.max(-180, Math.min(180, lng));
    const clampedLat = Math.max(-85, Math.min(85, lat));
    const x = pad + ((clampedLng + 180) / 360) * (100 - 2 * pad);
    const y = pad + ((90 - clampedLat) / 180) * (100 - 2 * pad);
    return { x, y };
}

function itemRepresentativeUsd(item: PublicAssetScreenerItem): number {
    const min = Number(item.minimumAmount ?? 0);
    const max = Number(item.maximumAmount ?? 0);
    const value = Number.isFinite(min) && min > 0 ? min : max;
    return Number.isFinite(value) ? value : 0;
}

function formatMarkerValue(value: number): string {
    if (value >= 1_000_000_000) return `$${(value / 1_000_000_000).toFixed(1)}B`;
    if (value >= 1_000_000) return `$${(value / 1_000_000).toFixed(1)}M`;
    if (value >= 1_000) return `$${(value / 1_000).toFixed(1)}K`;
    return `$${Math.round(value)}`;
}

function slugLabel(label: string, index: number): string {
    const base = label
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
    return `${base || "region"}-${index}`;
}

export type RealEstateMapMarker = {
    id: string;
    /** Display name from API (region / country label). */
    label: string;
    country: string;
    countryCode: string;
    assets: number;
    totalValue: string;
    x: number;
    y: number;
};

export function buildRealEstateMapMarkers(items: PublicAssetScreenerItem[]): RealEstateMapMarker[] {
    /** One marker per resolved country/centroid so pins align to geography, not duplicate labels. */
    const byCode = new Map<string, { label: string; geo: RegionGeo; items: PublicAssetScreenerItem[] }>();

    for (const item of items) {
        const geo = resolveRegionCoordinates(item);
        if (!geo) continue;

        const label =
            item.regionLabel?.trim() ||
            item.region?.replace(/_/g, " ").trim() ||
            item.domicileLabel?.trim() ||
            geo.country;

        const key = geo.code;
        const existing = byCode.get(key);
        if (existing) {
            existing.items.push(item);
        } else {
            byCode.set(key, { label, geo, items: [item] });
        }
    }

    return Array.from(byCode.values()).map((entry, index) => {
        const valueUsd = entry.items.reduce((s, i) => s + itemRepresentativeUsd(i), 0);
        const { x, y } = latLngToMapPercent(entry.geo.lat, entry.geo.lng);
        const displayLabel = entry.items[0]?.regionLabel?.trim() || entry.label;
        return {
            id: slugLabel(`${entry.geo.code}-${displayLabel}`, index),
            label: displayLabel,
            country: entry.geo.country,
            countryCode: entry.geo.code,
            assets: entry.items.length,
            totalValue: formatMarkerValue(valueUsd),
            x,
            y,
        };
    });
}
