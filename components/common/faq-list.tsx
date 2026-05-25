"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { FAQItem } from "@/types/faq";

interface FAQListProps {
  items: FAQItem[];
  variant?: "listing" | "support";
  defaultOpenIndex?: number | null;
}

export function FAQList({
  items,
  variant = "listing",
  defaultOpenIndex = variant === "listing" ? 0 : null,
}: FAQListProps) {
  const [openIndex, setOpenIndex] = useState<number | null>(defaultOpenIndex);

  if (variant === "support") {
    return (
      <div className="flex flex-col gap-3">
        {items.map((item, index) => {
          const isOpen = openIndex === index;

          return (
            <div
              key={item.question}
              className="rounded-[10px] border border-border-input bg-input-bg px-3"
            >
              <button
                type="button"
                onClick={() => setOpenIndex(isOpen ? null : index)}
                className="h-[46px] w-full flex items-center justify-between text-left"
              >
                <span className="text-sm text-white/90">{item.question}</span>
                <span
                  className={`text-white/60 transition-transform duration-300 ${
                    isOpen ? "rotate-180" : "rotate-0"
                  }`}
                >
                  <ChevronDown size={16} />
                </span>
              </button>
              <div
                className={`overflow-hidden transition-[max-height,opacity] duration-300 ease-in-out ${
                  isOpen && item.answer ? "max-h-40 opacity-100 pb-3" : "max-h-0 opacity-0"
                }`}
              >
                {item.answer ? (
                  <p className="text-sm text-white/70 leading-relaxed">{item.answer}</p>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <div className="flex flex-col divide-y divide-border-subtle">
      {items.map((item, index) => {
        const isOpen = openIndex === index;

        return (
          <div key={item.question} className="py-4 first:pt-0 last:pb-0">
            <button
              type="button"
              onClick={() => setOpenIndex(isOpen ? null : index)}
              className="w-full flex items-center justify-between gap-3 text-left"
            >
              <span className="text-sm font-medium text-white">{item.question}</span>
              <span
                className={`text-txt-muted shrink-0 transition-transform duration-300 ${
                  isOpen ? "rotate-180" : "rotate-0"
                }`}
              >
                <ChevronDown size={16} />
              </span>
            </button>
            <div
              className={`overflow-hidden transition-[max-height,opacity] duration-300 ease-in-out ${
                isOpen && item.answer ? "max-h-40 opacity-100" : "max-h-0 opacity-0"
              }`}
            >
              {item.answer ? (
                <p className="mt-2 text-sm text-txt-muted leading-relaxed">{item.answer}</p>
              ) : null}
            </div>
          </div>
        );
      })}
    </div>
  );
}
