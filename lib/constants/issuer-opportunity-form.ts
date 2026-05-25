import type {
    OpportunityDocumentField,
    OpportunityFormOption,
} from "@/types/opportunity-form";

export const OPPORTUNITY_ASSET_CLASS_OPTIONS: OpportunityFormOption[] = [
    { value: "real-estate", label: "Real Estate" },
    { value: "private-credit", label: "Private Credit" },
    { value: "transportation-assets", label: "Transportation Assets" },
    { value: "infrastructure", label: "Infrastructure" },
];

export const OPPORTUNITY_COUNTRY_OPTIONS: OpportunityFormOption[] = [
    { value: "us", label: "United States" },
    { value: "uk", label: "United Kingdom" },
    { value: "uae", label: "United Arab Emirates" },
    { value: "eu", label: "European Union" },
];

export const OPPORTUNITY_CURRENCY_OPTIONS: OpportunityFormOption[] = [
    { value: "GBP", label: "GBP" },
    { value: "USD", label: "USD" },
    { value: "EUR", label: "EUR" },
    { value: "AED", label: "AED" },
    { value: "SAR", label: "SAR" },
];

export const OPPORTUNITY_STRUCTURE_OPTIONS: OpportunityFormOption[] = [
    { value: "spv", label: "SPV" },
    { value: "fund", label: "Fund" },
    { value: "trust", label: "Trust" },
    { value: "syndicate", label: "Syndicate" },
];

export const OPPORTUNITY_DOCUMENT_FIELDS: OpportunityDocumentField[] = [
    {
        key: "ppm",
        label: "Private Placement Memorandum",
        required: true,
    },
    {
        key: "shareholder-agreements",
        label: "Operating / Shareholder Agreements",
        required: true,
    },
    {
        key: "financial-supporting-reports",
        label: "Financial or supporting reports",
        optionalLabel: "Optional",
    },
    {
        key: "risk-disclosures",
        label: "Risk disclosures and other relevant disclosures",
        required: true,
    },
];
