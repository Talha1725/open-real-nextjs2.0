import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { OpportunityCardProps } from "@/types/overview";
import { Lock } from "lucide-react";
import { TagBadge } from "@/components/dashboard/tag-badge";
import {
    DEFAULT_OPPORTUNITY_IMAGE,
    isRemoteImageSrc,
    resolveOpportunityImageSrc,
} from "@/lib/utils/media";

export function OpportunityCard({
    id,
    title,
    category,
    region,
    image,
    isLocked = true,
    price,
    description,
    variant = "compact"
}: OpportunityCardProps) {
    const fallbackSrc = DEFAULT_OPPORTUNITY_IMAGE;
    const resolvedSrc = resolveOpportunityImageSrc(image, fallbackSrc);
    const [failedSrc, setFailedSrc] = useState<string | null>(null);
    const imgSrc = failedSrc === resolvedSrc ? fallbackSrc : resolvedSrc;

    const handleImageError = () => {
        if (resolvedSrc !== fallbackSrc) setFailedSrc(resolvedSrc);
    };

    if (variant === "compact") {
        const card = (
            <div className="flex flex-col gap-3 p-3 rounded-2xl border border-border-subtle bg-card/40 hover:border-white/20 transition-all group cursor-pointer">
                <div className="relative aspect-[16/10] overflow-hidden rounded-xl border border-border-subtle">
                    <Image
                        src={imgSrc}
                        alt={title}
                        fill
                        sizes="(max-width: 768px) 100vw, 320px"
                        unoptimized={isRemoteImageSrc(imgSrc)}
                        className={
                            imgSrc === fallbackSrc
                                ? "object-contain p-4 opacity-70"
                                : "object-cover duration-500 group-hover:scale-110"
                        }
                        onError={handleImageError}
                    />

                    {isLocked && (
                        <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                        </div>
                    )}
                </div>

                <div className="flex flex-col gap-1">
                    <h3 className="text-white font-bold text-sm line-clamp-1 group-hover:text-primary transition-colors">
                        {title}
                    </h3>
                </div>

                <div className="flex gap-2">
                    <TagBadge label={category} />
                    <TagBadge label={region} />
                </div>
            </div>
        );

        return id ? <Link href={`/listings/${id}`}>{card}</Link> : card;
    }

    if (variant === "listing" || variant === "registry") {
        return (
            <article className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-border-subtle bg-white/[0.035]">
                <div className="relative aspect-[16/9] overflow-hidden border-b border-border-subtle">
                    <Image
                        src={imgSrc}
                        alt={title}
                        fill
                        sizes="(max-width: 768px) 100vw, 25vw"
                        unoptimized={isRemoteImageSrc(imgSrc)}
                        className={imgSrc === fallbackSrc ? "object-contain p-8 opacity-70" : "object-cover"}
                        onError={handleImageError}
                    />
                </div>
                <div className="flex flex-1 flex-col p-3">
                    <h3 className="line-clamp-1 text-sm font-bold text-white">{title}</h3>
                    <p className="mt-2 line-clamp-3 min-h-[54px] text-xs leading-relaxed text-txt-muted">
                        {description}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                        <span className="rounded-md border border-white/10 bg-white/[0.06] px-2 py-1 text-[10px] font-medium text-white/80">
                            {category}
                        </span>
                        <span className="rounded-md border border-white/10 bg-white/[0.06] px-2 py-1 text-[10px] font-medium text-white/80">
                            {region}
                        </span>
                    </div>
                    <div className="mt-3 grid grid-cols-3 divide-x divide-white/10 border-y border-white/10 py-3">
                        <div>
                            <p className="text-[10px] uppercase text-txt-muted">Price</p>
                            <p className="mt-1 truncate text-xs font-semibold text-white">{price || "-"}</p>
                        </div>
                        <div className="px-3">
                            <p className="text-[10px] text-txt-muted">Asset</p>
                            <p className="mt-1 truncate text-xs font-semibold text-white">{category}</p>
                        </div>
                        <div className="pl-3">
                            <p className="text-[10px] uppercase text-txt-muted">Region</p>
                            <p className="mt-1 truncate text-xs font-semibold text-white">{region}</p>
                        </div>
                    </div>
                    {id ? (
                        <Link
                            href={`/listings/${id}`}
                            className="mt-4 inline-flex h-9 items-center justify-center rounded-lg bg-primary-base px-4 text-xs font-bold text-white transition-colors hover:bg-primary-hover"
                        >
                            View Registry
                        </Link>
                    ) : null}
                </div>
            </article>
        );
    }

    const card = (
        <div className="flex flex-col gap-4 p-3 rounded-2xl border border-border-subtle bg-card/40 hover:border-white/20 transition-all group cursor-pointer">
            <div className="relative aspect-[16/10] overflow-hidden rounded-xl border border-border-subtle">
                <Image
                    src={imgSrc}
                    alt={title}
                    fill
                    sizes="(max-width: 768px) 100vw, 420px"
                    unoptimized={isRemoteImageSrc(imgSrc)}
                    className={
                        imgSrc === fallbackSrc
                            ? "object-contain p-8 opacity-70"
                            : "object-cover transition-transform duration-500 group-hover:scale-110"
                    }
                    onError={handleImageError}
                />
                {isLocked && (
                    <div className="absolute inset-0 bg-black/20 flex items-center justify-center">
                        <div className="w-10 h-10 rounded-full bg-white/10 backdrop-blur-md border border-white/10 flex items-center justify-center text-white">
                            <Lock size={18} />
                        </div>
                    </div>
                )}
            </div>

            <div className="flex flex-col gap-3">
                <div className="flex flex-col gap-1">
                    <h3 className="text-white font-bold text-base line-clamp-1 group-hover:text-primary transition-colors">
                        {title}
                    </h3>
                    {isLocked ? (
                        <div className="flex items-center gap-2 text-[11px] text-txt-muted">
                            <Lock size={12} className="text-error-base" />
                            <span>Available after eligibility and required documents.</span>
                        </div>
                    ) : (
                        <div className="flex items-center gap-1.5 text-xs text-txt-muted uppercase tracking-wider font-semibold">
                            <span>Starting From</span>
                            <span className="text-primary">{price}</span>
                        </div>
                    )}
                </div>

                <div className="flex gap-2">
                    <TagBadge label={category} />
                    <TagBadge label={region} />
                </div>

                <p className="text-txt-muted text-xs leading-relaxed line-clamp-2 italic opacity-80">
                    {description}
                </p>
            </div>
        </div>
    );

    return id ? <Link href={`/listings/${id}`}>{card}</Link> : card;
}
