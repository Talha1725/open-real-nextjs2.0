import { getPublicMarketPageMetadata } from "@/lib/constants/public-market-page-metadata";

export default function Head() {
    const { title, description } = getPublicMarketPageMetadata("stocks");
    return (
        <>
            <title>{title}</title>
            <meta name="description" content={description} />
        </>
    );
}
