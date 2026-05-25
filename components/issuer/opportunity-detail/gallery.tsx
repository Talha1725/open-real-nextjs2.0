import Image from "next/image";
import { isRemoteImageSrc } from "@/lib/utils/media";

interface OpportunityGalleryProps {
  title: string;
  cover: string;
  thumbnails: string[];
}

export function OpportunityGallery({ title, cover, thumbnails }: OpportunityGalleryProps) {
  return (
    <section className="grid grid-cols-1 lg:grid-cols-[2fr_1fr] gap-4">
      <div className="relative min-h-[260px] md:min-h-[360px] rounded-2xl overflow-hidden border border-border-subtle">
        <Image
          src={cover}
          alt={title}
          fill
          unoptimized={isRemoteImageSrc(cover)}
          className="object-cover"
          priority
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        {thumbnails.map((thumb, index) => (
          <div
            key={`${thumb}-${index}`}
            className="relative min-h-[120px] rounded-xl overflow-hidden border border-border-subtle"
          >
            <Image
              src={thumb}
              alt={`${title} ${index + 1}`}
              fill
              unoptimized={isRemoteImageSrc(thumb)}
              className="object-cover"
            />
          </div>
        ))}
      </div>
    </section>
  );
}
