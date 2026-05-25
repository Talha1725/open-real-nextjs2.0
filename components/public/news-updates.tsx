"use client";

import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { NewsItem } from "@/types/public";
import { ChevronRight } from "lucide-react";
import { useState } from "react";
import { NewsArticleModal } from "./NewsArticleModal";

export function NewsUpdates({ items, className }: { items?: NewsItem[], className?: string }) {
    const [selectedNews, setSelectedNews] = useState<NewsItem | null>(null);
    const displayItems = (items ?? []) as Array<NewsItem & { tag?: string }>;
    
    return (
        <Card className={cn(" border border-border-subtle rounded-[16px] flex flex-col h-full overflow-hidden bg-surface", className)}>
            {/* Header */}
            <div className="p-4 pb-[18px] border-b" style={{ borderColor: "var(--color-border-subtle)" }}>
                <div className="flex flex-col gap-1">
                    <h3 className="text-[17px] font-bold" style={{ color: "var(--color-text-primary)" }}>
                        Latest News
                    </h3>
                    <p className="text-[13px]" style={{ color: "var(--color-text-muted)" }}>
                        Educational updates and platform notices
                    </p>
                </div>
            </div>

            <div className="flex flex-col flex-1 overflow-y-auto custom-scrollbar">
                {displayItems.length === 0 ? (
                    <div className="flex flex-1 items-center justify-center px-4 py-10 text-center text-[13px] opacity-40" style={{ color: "var(--color-text-muted)" }}>
                        No news items available from the public market API.
                    </div>
                ) : displayItems.map((item, index) => (
                    <div 
                        key={item.id} 
                        onClick={() => setSelectedNews(item)}
                        className={`flex items-center justify-between px-4 py-[18px] hover:bg-opacity-[0.04] cursor-pointer transition-colors group ${
                            index !== displayItems.length - 1 ? "border-b" : ""
                        }`}
                        style={{ borderBottomColor: "var(--color-border-subtle)", backgroundColor: "color-mix(in srgb, var(--color-bg-card), transparent)" }}
                    >
                        <div className="flex flex-col items-start pr-4 flex-1">
                            <span 
                                className="inline-flex items-center justify-center px-2.5 py-1 mb-2.5 rounded-full text-[10.5px] font-medium tracking-wide border transition-colors"
                                style={{ 
                                    background: "color-mix(in srgb, var(--color-primary), transparent 94%)",
                                    borderColor: "color-mix(in srgb, var(--color-primary), transparent 85%)",
                                    color: "var(--color-primary)"
                                }}
                            >
                                {item.category ? `#${item.category}` : item.tag ?? "#Market News"}
                            </span>
                            <h4 
                                className="text-[13px] font-medium leading-snug max-w-[95%] mb-1.5 transition-colors group-hover:text-[var(--color-primary)]"
                                style={{ color: "var(--color-text-primary)" }}
                            >
                                {item.title}
                            </h4>
                            <p className="text-[11px] opacity-60" style={{ color: "var(--color-text-muted)" }}>
                                {item.source ?? "OpenReal Market Portal"} &middot; {item.time}
                            </p>
                        </div>
                        
                        <div className="flex items-center gap-2">
                             <span className="text-[11px] font-medium opacity-40 group-hover:opacity-100 transition-colors hidden sm:block font-sans" style={{ color: "var(--color-primary)" }}>
                                Read More
                             </span>
                            <div 
                                className="w-[22px] h-[22px] shrink-0 rounded border flex items-center justify-center opacity-40 group-hover:opacity-100 group-hover:bg-opacity-10 transition-all"
                                style={{ borderColor: "var(--color-border-subtle)", color: "var(--color-primary)" }}
                            >
                                <ChevronRight size={18} className="ml-[1px]" strokeWidth={2.5} />
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            <NewsArticleModal 
                item={selectedNews}
                isOpen={!!selectedNews}
                onClose={() => setSelectedNews(null)}
            />
        </Card>
    );
}
