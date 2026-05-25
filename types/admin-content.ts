export type AdminNewsCategory = "NEWS";

export type AdminNewsCreatePayload = {
    slug: string;
    title: string;
    body: string;
    category: AdminNewsCategory;
    published?: boolean;
};

export type AdminNewsPatchPayload = Partial<Omit<AdminNewsCreatePayload, "category">> & {
    category?: AdminNewsCategory;
};

