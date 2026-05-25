"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { RealEstateMapMarker } from "./real-estate-map-markers";

export type { RealEstateMapMarker };

export type RealEstateCountryGraphProps = {
    /** Built from `buildRealEstateMapMarkers(screenerItems)`. When empty, shows a hint state. */
    markers?: RealEstateMapMarker[];
};

function isWithinInteractiveArea(target: EventTarget | null, root: HTMLDivElement | null) {
    return target instanceof Node && !!root?.contains(target);
}

function popupPositionClasses(marker: RealEstateMapMarker) {
    const horizontal =
        marker.x > 82 ? "right-[calc(100%-0.5rem)]" : marker.x < 18 ? "left-[calc(100%-0.5rem)]" : "left-[calc(100%+0.5rem)]";
    const vertical = marker.y > 72 ? "bottom-[calc(100%+0.5rem)]" : "top-1/2 -translate-y-1/2";
    return `${horizontal} ${vertical}`;
}

export function RealEstateCountryGraph({ markers = [] }: RealEstateCountryGraphProps) {
    const [activeId, setActiveId] = useState<string | null>();
    const [isTouchMode, setIsTouchMode] = useState(false);
    const rootRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (typeof window === "undefined") return;

        const mediaQuery = window.matchMedia("(hover: none), (pointer: coarse)");
        const updateTouchMode = () => setIsTouchMode(mediaQuery.matches);

        updateTouchMode();
        mediaQuery.addEventListener("change", updateTouchMode);

        const handlePointerDown = (event: PointerEvent) => {
            if (!isWithinInteractiveArea(event.target, rootRef.current)) {
                setActiveId(null);
            }
        };

        document.addEventListener("pointerdown", handlePointerDown);

        return () => {
            mediaQuery.removeEventListener("change", updateTouchMode);
            document.removeEventListener("pointerdown", handlePointerDown);
        };
    }, []);

    const activeMarker = activeId === null ? null : markers.find((m) => m.id === activeId) ?? markers[0] ?? null;

    return (
        <Card className="flex h-full min-h-0 flex-col overflow-hidden rounded-[16px] border-border-subtle bg-card py-0 shadow-lg">
            <div className="border-b border-white/5 px-5 py-4">
                <h3 className="text-[17px] font-bold text-white">Tokenized Real Estate by Country</h3>
            </div>

            <div className="px-3 pb-3 pt-4 sm:px-4 sm:pb-4">
                <div
                    ref={rootRef}
                    className="relative overflow-hidden rounded-[18px] border border-white/[0.08]"
                >
                    <div className="relative aspect-video w-full overflow-hidden bg-[#0a0d14] sm:aspect-[21/10]">
                        <div className="pointer-events-none absolute inset-0">
                            <Image
                                src="/assets/mapimg.png"
                                alt=""
                                fill
                                className="object-contain object-center p-2 opacity-[0.88] saturate-[0.45] contrast-[1.2] brightness-[1.05]"
                                sizes="(max-width: 1024px) 100vw, 560px"
                            />
                            <div className="absolute inset-0 bg-[#0a0d14]/35" aria-hidden />
                            <div
                                className="absolute inset-0 opacity-[0.12]"
                                style={{
                                    backgroundImage:
                                        "radial-gradient(circle, rgba(255,255,255,0.22) 1px, transparent 1px)",
                                    backgroundSize: "11px 11px",
                                }}
                                aria-hidden
                            />
                            <div
                                className="absolute inset-0 bg-gradient-to-b from-[#0a0d14]/25 via-transparent to-[#0a0d14]/40"
                                aria-hidden
                            />
                        </div>

                        {markers.length === 0 ? (
                            <div className="absolute inset-0 z-[5] flex items-center justify-center px-6 text-center">
                                <p className="max-w-sm text-[13px] leading-relaxed text-white/50">
                                    No mappable regions in the current dataset. Ensure assets include{" "}
                                    <span className="text-white/70">region</span>,{" "}
                                    <span className="text-white/70">regionLabel</span>, or{" "}
                                    <span className="text-white/70">domicile</span> fields we recognize (e.g. US, EU,
                                    SG, AU).
                                </p>
                            </div>
                        ) : null}

                        {markers.map((marker) => {
                            const isActive = activeMarker?.id === marker.id;

                            return (
                                <button
                                    key={marker.id}
                                    type="button"
                                    className={cn(
                                        "absolute z-10 flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 cursor-pointer touch-manipulation items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-sky-400/40 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0a0d14]",
                                        isActive ? "z-20" : "",
                                    )}
                                    style={{ left: `${marker.x}%`, top: `${marker.y}%` }}
                                    onMouseEnter={() => {
                                        if (!isTouchMode) setActiveId(marker.id);
                                    }}
                                    onMouseLeave={() => {
                                        if (!isTouchMode) {
                                            setActiveId((current) => (current === marker.id ? null : current));
                                        }
                                    }}
                                    onFocus={() => setActiveId(marker.id)}
                                    onBlur={() => {
                                        if (!isTouchMode) {
                                            setActiveId((current) => (current === marker.id ? null : current));
                                        }
                                    }}
                                    onClick={() => {
                                        if (isTouchMode) {
                                            setActiveId((current) => (current === marker.id ? null : marker.id));
                                        } else {
                                            setActiveId(marker.id);
                                        }
                                    }}
                                    aria-label={`${marker.label}. ${marker.assets} assets, ${marker.totalValue} total value in ${marker.country}.`}
                                >
                                    {/* Single centered dot — avoids stacked halos / ping misalignment */}
                                    <span
                                        className={cn(
                                            "pointer-events-none block h-2.5 w-2.5 shrink-0 rounded-full border border-white/45 bg-[#5eb0ff]",
                                            "shadow-[0_0_0_1px_rgba(0,0,0,0.35),0_0_10px_2px_rgba(59,158,255,0.5)]",
                                            "transition-transform duration-150",
                                            isActive && "scale-125",
                                        )}
                                        aria-hidden
                                    />

                                    {isActive ? (
                                        <span
                                            className={cn(
                                                "absolute z-20 min-w-[188px] rounded-2xl border border-white/10 bg-card px-3 py-3 text-left shadow-[0_20px_60px_rgba(0,0,0,0.5)]",
                                                popupPositionClasses(marker),
                                            )}
                                        >
                                            <div className="mb-2 flex flex-col items-center gap-1.5">
                                                <span className="flex h-5 w-5 items-center justify-center rounded-full border border-white/12 bg-[#1c2433] text-[9px] font-semibold tracking-[0.12em] text-[#8bc2ff]">
                                                    {marker.countryCode}
                                                </span>
                                                <span className="text-center text-[13px] font-semibold leading-snug text-white">
                                                    {marker.label}
                                                </span>
                                                <span className="text-[11px] text-white/45">{marker.country}</span>
                                            </div>
                                            <span className="flex items-center justify-between gap-5 text-[11px] text-txt-muted">
                                                <span>Real Estate Assets</span>
                                                <span className="font-semibold text-white">{marker.assets}</span>
                                            </span>
                                            <span className="mt-2 flex items-center justify-between gap-5 text-[11px] text-txt-muted">
                                                <span>Total Value</span>
                                                <span className="font-semibold text-white">{marker.totalValue}</span>
                                            </span>
                                        </span>
                                    ) : null}
                                </button>
                            );
                        })}
                    </div>
                </div>
            </div>
        </Card>
    );
}

export const RealstateCountryGraph = RealEstateCountryGraph;

export default RealEstateCountryGraph;
