import type { RichTextToPlain, ToText } from "@/types/format";

export const formatToBillions = (value: number): string => {
    return `$${(value / 1e9).toFixed(1)}B`;
};

export const formatInvestorCount = (count: number): string => {
    if (count < 1000) return count.toString();
    return `${(count / 1e3).toFixed(1)}k`;
};

export const stripHtmlAndTruncate = (html: string, length: number): string => {
    return html.replace(/<[^>]*>/g, "").substring(0, length) + "...";
};

export const sanitizeRichTextToPlainText = (value: string): string => {
    return value
        .replace(/<\/p>\s*<p>/gi, "\n\n")
        .replace(/<br\s*\/?>/gi, "\n")
        .replace(/<[^>]+>/g, "")
        .trim();
};

export const toText: ToText = (value, fallback) => {
    if (typeof value === "string" && value.trim()) return value;
    return fallback;
};

export const richTextToPlain: RichTextToPlain = (value, fallback = "") => {
    if (typeof value !== "string" || !value.trim()) return fallback;
    return sanitizeRichTextToPlainText(value);
};

export const splitName = (fullName?: string): { firstName: string; lastName: string } => {
    if (!fullName) return { firstName: "", lastName: "" };
    const [firstName, ...rest] = fullName.trim().split(" ");
    return { firstName: firstName || "", lastName: rest.join(" ") };
};

export const formatEnumLabel = (value?: string): string => {
    if (!value) return "N/A";
    return value
        .replaceAll("_", " ")
        .toLowerCase()
        .replace(/\b\w/g, (char) => char.toUpperCase());
};

export function formatEnum(value: string | undefined): string {
    if (!value) return "-";
    return value
        .toLowerCase()
        .split(/[_-]/)
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(" ");
}

export const formatFileNameFromPath = (path: string): string => {
    const filename = path.split("/").pop() || path;
    return filename.replaceAll("-", " ");
};

export const formatCurrency = (
    value: string | number | undefined,
    currency = "USD",
    fractionDigits = 0,
): string => {
    const numberValue = Number(value ?? 0);
    return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency,
        minimumFractionDigits: fractionDigits,
        maximumFractionDigits: fractionDigits,
    }).format(Number.isFinite(numberValue) ? numberValue : 0);
};

export const formatDate = (value: string | undefined): string => {
    if (!value) return "N/A";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "N/A";
    return new Intl.DateTimeFormat("en-US", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    }).format(date);
};

export const formatDateYYYYMMDD = (dateString: string | undefined, includeTime = false) => {
    if (!dateString) return "-";
    try {
        const date = new Date(dateString);
        if (Number.isNaN(date.getTime())) return "-";

        const yyyy = date.getFullYear();
        const mm = String(date.getMonth() + 1).padStart(2, "0");
        const dd = String(date.getDate()).padStart(2, "0");

        if (!includeTime) return `${yyyy}-${mm}-${dd}`;

        const hh = String(date.getHours()).padStart(2, "0");
        const min = String(date.getMinutes()).padStart(2, "0");
        return `${yyyy}-${mm}-${dd} ${hh}:${min}`;
    } catch {
        return "-";
    }
};

export const formatDateTimeUtc = (value: string | undefined): string => {
    if (!value) return "N/A";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "N/A";

    const parts = new Intl.DateTimeFormat("en-CA", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false,
        timeZone: "UTC",
    }).formatToParts(date);

    const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
    return `${values.year}-${values.month}-${values.day} ${values.hour}:${values.minute}:${values.second}`;
};

export const formatAxisLabel = (value: number): string => {
    if (value >= 1_000_000_000) return `$${(value / 1_000_000_000).toFixed(0)}B`;
    if (value >= 1_000_000) return `$${(value / 1_000_000).toFixed(0)}M`;
    return `$${Math.round(value)}`;
};

export const formatRelativeTime = (value?: string | null): string => {
    if (!value) return "Recently";
    const timestamp = new Date(value).getTime();
    if (Number.isNaN(timestamp)) return "Recently";

    const diffMs = Date.now() - timestamp;
    const diffMinutes = Math.max(1, Math.floor(diffMs / (1000 * 60)));
    if (diffMinutes < 60) return `${diffMinutes} min ago`;
    const diffHours = Math.floor(diffMinutes / 60);
    if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? "s" : ""} ago`;
    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays} day${diffDays > 1 ? "s" : ""} ago`;
};

export const toNumber = (value: number | string | undefined): number => {
    if (typeof value === "number") return Number.isFinite(value) ? value : 0;
    if (typeof value === "string") {
        const parsed = Number(value);
        return Number.isFinite(parsed) ? parsed : 0;
    }
    return 0;
};
