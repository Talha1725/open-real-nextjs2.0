export interface NewsItem {
    id: string;
    title: string;
    description: string;
    category: string;
    time: string;
    timestamp?: string;
    readTime: string;
    image?: string;
    source?: string;
    path?: string;
}
