"use client";

import { forwardRef } from "react";
import { Check } from "lucide-react";
import { CheckboxProps } from "@/types/components";

const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(
    ({ label, error, className = "", id, checkboxColor, tickColor, ...props }, ref) => {
        const checkboxId = id || (typeof label === "string" ? label.toLowerCase().replace(/\s+/g, "-") : undefined);

        return (
            <div className="flex flex-col gap-1 items-center">
                <label
                    htmlFor={checkboxId}
                    className="flex items-center gap-3 cursor-pointer group"
                    style={checkboxColor ? { "--checkbox-color": checkboxColor } as React.CSSProperties : undefined}
                >
                    <div className="relative shrink-0 ">
                        <input
                            ref={ref}
                            id={checkboxId}
                            type="checkbox"
                            className="peer sr-only"
                            {...props}
                        />
                        <div
                            className={`
                w-4.5 h-4.5 rounded-[4px] border-[1.5px] flex items-center justify-center transition-all duration-150
                peer-focus-visible:ring-2 peer-focus-visible:ring-primary-base/30
                peer-checked:[&_svg]:opacity-100
                ${!checkboxColor ? "border-primary-base bg-transparent peer-checked:bg-primary-base group-hover:border-primary-base/80" : "border-[var(--checkbox-color)] bg-transparent peer-checked:bg-[var(--checkbox-color)] opacity-90 group-hover:opacity-100"}
                ${error ? "border-error-base" : ""}
                ${className}
              `}
                        >
                            <Check
                                size={12}
                                className={`opacity-0 transition-opacity ${!tickColor ? "text-white" : ""}`}
                                style={tickColor ? { color: tickColor } : undefined}
                                strokeWidth={4}
                            />
                        </div>
                    </div>
                    {label && (
                        <span className="text-sm text-txt-muted leading-5">{label}</span>
                    )}
                </label>
                {error && (
                    <p className="text-xs text-error-base ml-7">{error}</p>
                )}
            </div>
        );
    }
);

Checkbox.displayName = "Checkbox";
export { Checkbox };
