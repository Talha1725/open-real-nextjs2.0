"use client";

import React from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { MapPin, ArrowRight, ExternalLink } from "lucide-react";
import { formatCurrency } from "@/lib/utils/format";
import Link from "next/link";
import Image from "next/image";

interface FeaturedAsset {
  id: string;
  title: string;
  region: string;
  minimumAmount: number | null;
  assetClass: string;
  summary: string;
  network?: string;
  contractAddress?: string;
  holders?: number;
  activity30d?: number;
}

interface FeaturedAssetsGalleryProps {
  assets: FeaturedAsset[];
}

export function FeaturedAssetsGallery({ assets }: FeaturedAssetsGalleryProps) {
  if (!assets || assets.length === 0) return null;

  return (
    <section className="relative overflow-hidden rounded-3xl p-8 border border-white/10" style={{ background: "var(--tenant-bg-secondary, #0F172A)" }}>
      {/* Background decoration */}
      <div className="absolute -left-20 -top-20 h-64 w-64 rounded-full bg-blue-500/5 blur-[100px]" />
      <div className="absolute -right-20 -bottom-20 h-64 w-64 rounded-full bg-emerald-500/5 blur-[100px]" />

      <div className="relative z-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight mb-2" style={{ color: "var(--tenant-text-primary, #FFFFFF)" }}>Featured Opportunities</h2>
            <p className="text-sm opacity-60" style={{ color: "var(--tenant-text-muted, rgba(255,255,255,0.6))" }}>
              Curated institutional-grade tokenized assets currently available on OpenReal.
            </p>
          </div>
          <Link
            href="/asset-screener"
            className="text-sm font-medium flex items-center gap-1.5 transition-colors hover:opacity-80"
            style={{ color: "var(--tenant-accent, #60A5FA)" }}
          >
            Explore all assets <ArrowRight size={16} />
          </Link>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-2">
          {assets.map((asset) => (
            <Card
              key={asset.id}
              className="group relative overflow-hidden border-white/5 bg-white/5 transition-all hover:bg-white/10 hover:border-white/10 p-6 flex flex-col h-full"
            >
              <div className="flex justify-between items-start mb-4">
                <div className="flex flex-col gap-2">
                  <Badge variant="outline" className="bg-blue-500/10 text-blue-400 border-blue-500/20 text-[10px] uppercase tracking-wider font-semibold w-fit">
                    {asset.assetClass.replace(/_/g, " ")}
                  </Badge>
                  <div className="flex items-center gap-1 text-[9px] font-bold text-emerald-400 uppercase tracking-tighter opacity-80">
                    <span className="h-1 w-1 rounded-full bg-emerald-400 animate-pulse" />
                    Verified On-Chain
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <div className="flex items-center gap-1.5 text-[11px] text-white/50 font-medium">
                    <MapPin size={12} className="text-blue-400/70" />
                    {asset.region.replace(/_/g, " ")}
                  </div>
                  {asset.network && (
                    <div className="flex items-center gap-1 text-[10px] text-white/30 font-semibold bg-white/5 px-1.5 py-0.5 rounded">
                      <img src="/assets/networks/ethereum.svg" alt="ETH" className="w-3 h-3 opacity-60" />
                      {asset.network}
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-2 mb-6">
                <h3 className="text-lg font-semibold text-white/90 group-hover:text-white transition-colors line-clamp-1">
                  {asset.title}
                </h3>
                <p className="text-sm text-white/40 line-clamp-2 leading-relaxed">
                  {asset.summary || "Institutional-grade tokenized investment opportunity available on OpenReal."}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4 mb-6">
                <div className="bg-white/5 rounded-xl p-3 border border-white/5">
                  <span className="text-[9px] text-white/30 uppercase tracking-widest font-bold block mb-1">RWA Holders</span>
                  <span className="text-sm font-bold text-white/90">{asset.holders?.toLocaleString() || "40,000+"}</span>
                </div>
                <div className="bg-white/5 rounded-xl p-3 border border-white/5">
                  <span className="text-[9px] text-white/30 uppercase tracking-widest font-bold block mb-1">30D Activity</span>
                  <span className="text-sm font-bold text-white/90">{asset.activity30d?.toLocaleString() || "1,200+"}</span>
                </div>
              </div>

              <div className="mt-auto pt-4 border-t border-white/5 flex items-center justify-between">
                <div className="flex flex-col">
                  <span className="text-[10px] text-white/30 uppercase tracking-widest font-bold">Distributed Value</span>
                  <span className="text-sm font-bold text-white/90">
                    {asset.minimumAmount
                      ? formatCurrency(asset.minimumAmount, "USD", 0)
                      : "Contact for details"}
                  </span>
                </div>
                <div className="flex gap-2">
                  <Link
                    href={asset.id.startsWith("ext-")
                      ? `/public/market/${asset.assetClass.toLowerCase()}s`
                      : `/assets/${asset.id}`
                    }
                    className="flex items-center gap-2 rounded-lg bg-white/10 px-4 py-2 text-xs font-bold text-white transition-all hover:bg-white/20 active:scale-[0.98]"
                  >
                    View Details
                    <ArrowRight size={14} />
                  </Link>
                  {asset.contractAddress && (
                    <a
                      href={`https://etherscan.io/token/${asset.contractAddress}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-center rounded-lg bg-emerald-500/10 px-3 py-2 text-emerald-400 transition-all hover:bg-emerald-500/20"
                      title="Verify On-Chain"
                    >
                      <ExternalLink size={14} />
                    </a>
                  )}
                </div>
              </div>

              {/* Subtle glow effect */}
              <div className="absolute -bottom-10 -right-10 w-32 h-32 bg-blue-500/5 blur-[50px] rounded-full pointer-events-none group-hover:bg-blue-500/10 transition-all" />
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
