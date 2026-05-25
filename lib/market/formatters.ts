export function formatMarketCurrency(value: number, fractionDigits = 0): string {
    const amount = Number.isFinite(value) ? value : 0;
    return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD",
        minimumFractionDigits: fractionDigits,
        maximumFractionDigits: fractionDigits,
    }).format(amount);
}

export function formatMarketCompactCurrency(value: number): string {
    const amount = Number.isFinite(value) ? value : 0;
    if (Math.abs(amount) >= 1_000_000_000_000) return `$${(amount / 1_000_000_000_000).toFixed(2)}T`;
    if (Math.abs(amount) >= 1_000_000_000) return `$${(amount / 1_000_000_000).toFixed(2)}B`;
    if (Math.abs(amount) >= 1_000_000) return `$${(amount / 1_000_000).toFixed(2)}M`;
    if (Math.abs(amount) >= 1_000) return `$${(amount / 1_000).toFixed(1)}K`;
    return formatMarketCurrency(amount, 0);
}

export function formatMarketCompactNumber(value: number): string {
    const amount = Number.isFinite(value) ? value : 0;
    if (Math.abs(amount) >= 1_000_000_000) return `${(amount / 1_000_000_000).toFixed(2)}B`;
    if (Math.abs(amount) >= 1_000_000) return `${(amount / 1_000_000).toFixed(2)}M`;
    if (Math.abs(amount) >= 1_000) return `${(amount / 1_000).toFixed(1)}K`;
    return `${Math.round(amount)}`;
}

export function formatMarketPercent(value: number, fractionDigits = 2): string {
    const amount = Number.isFinite(value) ? value : 0;
    return `${amount >= 0 ? "+" : ""}${amount.toFixed(fractionDigits)}%`;
}

export function formatMarketTimestamp(value: string | null | undefined): string {
    if (!value) return "Unknown";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "Unknown";
    return new Intl.DateTimeFormat("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
        timeZone: "UTC",
        timeZoneName: "short",
    }).format(date);
}

export function formatMarketFreshness(value: string | null | undefined): string {
    if (!value) return "Fresh";
    const timestamp = new Date(value).getTime();
    if (Number.isNaN(timestamp)) return "Fresh";

    const diffMs = Math.max(0, Date.now() - timestamp);
    const diffMinutes = Math.floor(diffMs / (1000 * 60));

    if (diffMinutes < 1) return "Updated just now";
    if (diffMinutes < 60) return `Updated ${diffMinutes}m ago`;

    const diffHours = Math.floor(diffMinutes / 60);
    if (diffHours < 24) return `Updated ${diffHours}h ago`;

    const diffDays = Math.floor(diffHours / 24);
    return `Updated ${diffDays}d ago`;
}
