import { getPublicMarketPageMetadata } from "@/lib/constants/public-market-page-metadata";

export default function Head() {
    const { title, description } = getPublicMarketPageMetadata("non-us-govt-debt");
    return (
        <>
            <title>{title}</title>
            <meta name="description" content={description} />
        </>
    );
}
