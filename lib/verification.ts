import type {
    InitiateVerificationResponse,
    SumsubVerificationPayload,
    VerificationResponse,
} from "@/types/account";
import type { SumsubLaunchConfig } from "@/types/components";

export type VerificationLaunchResult =
    | {
        kind: "sumsub";
        provider: string;
        config: SumsubLaunchConfig;
    }
    | {
        kind: "redirect";
        provider?: string;
        destination: string;
    }
    | {
        kind: "status";
        provider?: string;
        status?: string;
        message?: string;
    };

function asRecord(value: unknown): Record<string, unknown> | null {
    if (!value || typeof value !== "object" || Array.isArray(value)) return null;
    return value as Record<string, unknown>;
}

function readString(
    source: Record<string, unknown> | null | undefined,
    keys: string[],
): string | undefined {
    if (!source) return undefined;

    for (const key of keys) {
        const value = source[key];
        if (typeof value === "string" && value.trim()) {
            return value.trim();
        }
    }

    return undefined;
}

export function normalizeVerificationProvider(provider?: string | null): string | undefined {
    if (!provider) return undefined;
    return provider.trim().replace(/[\s-]+/g, "_").toUpperCase();
}

export function isSumsubProvider(provider?: string | null): boolean {
    const normalized = normalizeVerificationProvider(provider);
    return normalized === "SUMSUB" || normalized === "SUM_SUB";
}

function getSumsubPayload(
    response: InitiateVerificationResponse,
): SumsubVerificationPayload | null {
    const nested = asRecord(response.sumsub);
    const providerData = asRecord(response.providerData);

    if (nested) return nested as SumsubVerificationPayload;

    if (
        readString(providerData, ["accessToken", "sdkAccessToken", "sumsubAccessToken", "token"]) ||
        isSumsubProvider(readString(providerData, ["provider", "providerName"]))
    ) {
        return providerData as SumsubVerificationPayload;
    }

    return null;
}

function extractSumsubConfig(
    response: InitiateVerificationResponse,
    provider?: string,
): SumsubLaunchConfig | null {
    const payload = getSumsubPayload(response);
    const providerData = asRecord(response.providerData);
    const root = response as Record<string, unknown>;

    const accessToken = readString(payload as Record<string, unknown> | null, [
        "accessToken",
        "sdkAccessToken",
        "sumsubAccessToken",
        "token",
    ]) ?? readString(root, [
        "accessToken",
        "sdkAccessToken",
        "sumsubAccessToken",
        "token",
    ]);

    if (!accessToken || !isSumsubProvider(provider)) {
        return null;
    }

    return {
        accessToken,
        refreshUrl:
            readString(payload as Record<string, unknown> | null, [
                "refreshUrl",
                "tokenRefreshUrl",
                "accessTokenRefreshUrl",
            ]) ?? readString(providerData, [
                "refreshUrl",
                "tokenRefreshUrl",
                "accessTokenRefreshUrl",
            ]) ?? readString(root, [
                "refreshUrl",
                "tokenRefreshUrl",
                "accessTokenRefreshUrl",
            ]),
        email:
            readString(payload as Record<string, unknown> | null, ["userEmail", "email"]) ??
            readString(providerData, ["userEmail", "email"]) ??
            readString(root, ["userEmail", "email"]),
        phone:
            readString(payload as Record<string, unknown> | null, ["userPhone", "phone"]) ??
            readString(providerData, ["userPhone", "phone"]) ??
            readString(root, ["userPhone", "phone"]),
        lang:
            readString(payload as Record<string, unknown> | null, ["lang", "locale"]) ??
            readString(providerData, ["lang", "locale"]) ??
            readString(root, ["lang", "locale"]),
    };
}

export function resolveVerificationLaunch(
    response: InitiateVerificationResponse,
): VerificationLaunchResult {
    const provider =
        response.provider ??
        readString(asRecord(response.providerData), ["provider", "providerName"]);
    const sumsubConfig = extractSumsubConfig(response, provider);
    if (sumsubConfig) {
        return {
            kind: "sumsub",
            provider: normalizeVerificationProvider(provider) ?? "SUMSUB",
            config: sumsubConfig,
        };
    }

    const destination = response.providerUrl ?? response.url;
    if (destination) {
        return {
            kind: "redirect",
            provider,
            destination,
        };
    }

    return {
        kind: "status",
        provider,
        status: response.status,
        message: response.message,
    };
}

export function getVerificationProvider(
    verification: VerificationResponse | null | undefined,
): string | undefined {
    return normalizeVerificationProvider(
        verification?.provider ??
        readString(asRecord(verification?.providerData), ["provider", "providerName"]),
    );
}
