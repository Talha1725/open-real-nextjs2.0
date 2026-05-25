export interface EducationArticleSummary {
    id: string;
    slug: string;
    title: string;
    category: string;
    published: boolean;
    publishedAt: string | null;
    createdAt: string;
    updatedAt: string;
}

export interface EducationArticleDetail extends EducationArticleSummary {
    body: string;
}

