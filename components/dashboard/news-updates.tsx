"use client";

import { Card } from "@/components/ui/card";
import { NewsItem } from "@/types/overview";
import { ChevronRight } from "lucide-react";

const DUMMY_NEWS = [
    {
        id: 1,
        tag: "#Asset-Backed Credit",
        title: "Lise and Kaiko Partner to Bring Institutional-Grade Market Data to Tokenized Securities",
        source: "investmentdaily.com",
        time: "2h ago",
    },
    {
        id: 2,
        tag: "#Web3 Innovation",
        title: "New Protocol Launched to Enhance Privacy in Decentralized Applications",
        source: "cryptotimes.com",
        time: "1h ago",
    },
    {
        id: 3,
        tag: "#Sustainable Investing",
        title: "Green Bonds Gain Popularity as Investors Seek Eco-Friendly Opportunities",
        source: "financeworld.com",
        time: "3h ago",
    },
    {
        id: 4,
        tag: "#Asset-Backed Credit",
        title: "Lise and Kaiko Partner to Bring Institutional-Grade Market Data to Tokenized Securities",
        source: "investmentdaily.com",
        time: "2h ago",
    },
    {
        id: 5,
        tag: "#Blockchain Security",
        title: "Latest Audit Reveals Critical Vulnerabilities in Smart Contract Deployment",
        source: "technews.com",
        time: "4h ago",
    },
];

export function NewsUpdates({ items }: { items: NewsItem[] }) {
    
    return (
        <Card className=" border border-border-subtle rounded-[16px] flex flex-col h-full overflow-hidden">
            {/* Header */}
            <div className="p-5 pb-[18px] border-b border-white/5">
                <div className="flex flex-col gap-1.5">
                    <h3 className="text-[17px] font-bold text-white">Latest News</h3>
                    <p className="text-[13px] text-white/50">Educational updates and platform notices</p>
                </div>
            </div>

            <div className="flex flex-col flex-1 overflow-y-auto custom-scrollbar">
                {DUMMY_NEWS.map((item, index) => (
                    <div 
                        key={item.id} 
                        className={`flex items-center justify-between px-5 py-[18px] hover:bg-white/[0.02] cursor-pointer transition-colors group ${
                            index !== DUMMY_NEWS.length - 1 ? "border-b border-white/5" : ""
                        }`}
                    >
                        <div className="flex flex-col items-start pr-4 flex-1">
                            <span className="inline-flex items-center justify-center px-2.5 py-1 mb-2.5 rounded-full bg-white/[0.06] text-[10.5px] font-medium text-white/70 tracking-wide">
                                {item.tag}
                            </span>
                            <h4 className="text-[13px] font-medium leading-snug text-white/95 max-w-[95%] mb-1.5">
                                {item.title}
                            </h4>
                            <p className="text-[11px] text-white/40">
                                {item.source} &middot; {item.time}
                            </p>
                        </div>
                        
                        <div className="w-[22px] h-[22px] shrink-0 rounded border border-white/10 bg-white/[0.03] flex items-center justify-center text-white/30 group-hover:text-white/80 group-hover:bg-white/[0.08] transition-all">
                            <ChevronRight className="w-3 h-3 ml-[1px]" strokeWidth={2.5} />
                        </div>
                    </div>
                ))}
            </div>
        </Card>
    );
}
