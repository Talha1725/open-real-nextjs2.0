"use client";

import { useState, useRef, useEffect } from "react";
import { MoreVertical } from "lucide-react";
import { cn } from "@/lib/utils";
import type { TableDropdownProps } from "@/types/components";

export function TableDropdown({
    items,
    disabled,
    triggerIcon = <MoreVertical size={16} />
}: TableDropdownProps) {
    const [isOpen, setIsOpen] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };
        if (isOpen) document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, [isOpen]);

    return (
        <div className="relative" ref={dropdownRef}>
            <button
                onClick={(e) => {
                    e.stopPropagation();
                    setIsOpen(!isOpen);
                }}
                className="p-2 rounded-lg hover:bg-white/5 text-txt-muted hover:text-white transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                disabled={disabled}
            >
                {triggerIcon}
            </button>

            {isOpen && (
                <div className="absolute right-0 mt-1 min-w-[160px] rounded-xl border border-border-subtle bg-card shadow-xl z-50 overflow-hidden flex flex-col">
                    {items.map((item, idx) => (
                        <button
                            key={idx}
                            onClick={(e) => {
                                e.stopPropagation();
                                setIsOpen(false);
                                item.onClick();
                            }}
                            disabled={item.disabled}
                            className={cn(
                                "w-full flex items-center gap-3 px-4 py-2.5 text-xs font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-left",
                                item.className || "text-white/70 hover:bg-white/5 hover:text-white"
                            )}
                        >
                            {item.icon}
                            <span>{item.label}</span>
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
}
