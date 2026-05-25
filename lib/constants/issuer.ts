import type { DocumentCategory } from "@/types/issuer";

export const ASSET_CLASS_API_MAP: Record<string, string> = {
    "real-estate": "REAL_ESTATE",
    "private-credit": "PRIVATE_CREDIT",
    "transportation-assets": "TRANSPORTATION_ASSETS",
    infrastructure: "INFRASTRUCTURE",
};

export const REGION_API_MAP: Record<string, string> = {
    us: "NORTH_AMERICA",
    uk: "EUROPE",
    uae: "MIDDLE_EAST",
    eu: "EUROPE",
};

export const DOCUMENT_CATEGORY_BY_KEY: Record<string, DocumentCategory> = {
    ppm: "PROSPECTUS",
    "shareholder-agreements": "LEGAL",
    "financial-supporting-reports": "FINANCIAL",
    "risk-disclosures": "OTHER",
};

export const ALLOWED_DOCUMENT_MIME_TYPES = [
    "application/pdf",
    "image/png",
    "image/jpeg",
];

export const ALLOWED_DOCUMENT_EXTENSIONS = [".pdf", ".png", ".jpg", ".jpeg"];

export const MAX_DOCUMENT_FILE_SIZE_BYTES = 10 * 1024 * 1024;

export const DOCUMENT_FORMAT_HINT = "Accepted formats: PDF, PNG, JPG, JPEG • Max size: 10MB";

export const ALLOWED_HERO_IMAGE_MIME_TYPES = ["image/png", "image/jpeg", "image/jpg", "image/webp"];

export const ALLOWED_HERO_IMAGE_EXTENSIONS = [".png", ".jpg", ".jpeg", ".webp"];

export const HERO_IMAGE_FORMAT_HINT = "Accepted formats: PNG, JPG, JPEG, WEBP";
