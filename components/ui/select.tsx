"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { SelectProps } from "@/types/components";
import { cn } from "@/lib/utils";

export function Select({
  label,
  error,
  hint,
  required,
  placeholder = "Select",
  options,
  value,
  onChange,
  className,
  containerClassName,
}: SelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [internalValue, setInternalValue] = useState<string | undefined>(value);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const selectedValue = value ?? internalValue;
  const selectedOption = options.find((opt) => opt.value === selectedValue);

  useEffect(() => {
    setInternalValue(value);
  }, [value]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (!containerRef.current) return;
      if (!containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const handleSelect = (newValue: string) => {
    if (value === undefined) {
      setInternalValue(newValue);
    }
    onChange?.(newValue);
    setIsOpen(false);
  };

  return (
    <div className={cn("flex flex-col gap-1.5 w-full", containerClassName)} ref={containerRef}>
      {label && (
        <label className="text-sm font-semibold text-white">
          {label}
          {required && <span className="text-error-base">*</span>}
        </label>
      )}
      <div className="relative">
        <button
          type="button"
          className={cn(
            "w-full h-[46px] rounded-[10px] text-sm text-left flex items-center justify-between px-4 gap-2",
            "bg-input-bg text-white placeholder:text-txt-placeholder",
            "focus:outline-none focus:ring-2 transition-all duration-200",
            error
              ? "border-[1.5px] border-error-base focus:ring-error-base/20"
              : "border-[1.5px] border-border-input hover:border-border-input-hover focus:border-border-focus focus:ring-border-focus/20",
            className,
          )}
          onClick={() => setIsOpen((prev) => !prev)}
          aria-haspopup="listbox"
          aria-expanded={isOpen}
        >
          <span
            className={cn(
              "truncate",
              !selectedOption && "text-txt-placeholder",
            )}
          >
            {selectedOption ? selectedOption.label : placeholder}
          </span>
          <ChevronDown className="w-4 h-4 text-txt-muted shrink-0" />
        </button>

        {isOpen && (
          <div className="absolute left-0 right-0 top-full mt-1 z-30 max-h-60 overflow-auto rounded-[10px] bg-[#2B2D33] border border-border-subtle shadow-lg">
            <ul
              className="py-1"
              role="listbox"
            >
              {options.map((option) => {
                const isActive = option.value === selectedValue;
                return (
                  <li key={option.value}>
                    <button
                      type="button"
                      className={cn(
                        "w-full text-left px-4 py-2 text-sm",
                        "text-txt-secondary hover:text-white hover:bg-white/5",
                        isActive && "text-white bg-white/10",
                      )}
                      onClick={() => handleSelect(option.value)}
                      role="option"
                      aria-selected={isActive}
                    >
                      {option.label}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>

      {error && (
        <p className="text-xs text-error-base flex items-center gap-1">
          <svg
            width="12"
            height="12"
            viewBox="0 0 12 12"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M6 1L11 10H1L6 1Z"
              stroke="currentColor"
              strokeWidth="1.2"
              strokeLinejoin="round"
            />
            <path
              d="M6 5V7"
              stroke="currentColor"
              strokeWidth="1.2"
              strokeLinecap="round"
            />
            <circle cx="6" cy="8.5" r="0.5" fill="currentColor" />
          </svg>
          {error}
        </p>
      )}
      {hint && !error && (
        <p className="text-xs text-txt-muted">{hint}</p>
      )}
    </div>
  );
}
