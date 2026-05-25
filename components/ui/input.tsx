"use client";

import { forwardRef } from "react";
import { InputProps } from "@/types/components";

const Input = forwardRef<HTMLInputElement, InputProps>(
  (
    {
      label,
      error,
      hint,
      leftIcon,
      rightIcon,
      className = "",
      id,
      required,
      ...props
    },
    ref,
  ) => {
    const inputId = id || label?.toLowerCase().replace(/\s+/g, "-");

    return (
      <div className="flex flex-col gap-1.5 w-full">
        {label && (
          <label htmlFor={inputId} className="text-sm font-semibold text-white">
            {label}
            {required && <span className="text-error-base">*</span>}
          </label>
        )}
        <div className="relative flex items-center">
          {leftIcon && (
            <span className="absolute left-3 flex items-center justify-center text-txt-muted pointer-events-none">
              {leftIcon}
            </span>
          )}
          <input
            ref={ref}
            id={inputId}
            className={`
              w-full h-[40px] rounded-[10px] text-sm text-white placeholder:text-txt-placeholder
              focus:outline-none focus:ring-2 transition-all duration-200
              ${
                error
                  ? "border-[1.5px] border-error-base bg-input-bg focus:ring-error-base/20"
                  : "border-[1.5px] border-border-input bg-input-bg hover:border-border-input-hover focus:border-border-focus focus:ring-border-focus/20"
              }
              ${leftIcon ? "pl-10" : "pl-4"}
              ${rightIcon ? "pr-10" : "pr-4"}
              ${className}
            `}
            {...props}
          />
          {rightIcon && (
            <span className="absolute right-3 flex items-center justify-center text-txt-muted">
              {rightIcon}
            </span>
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
        {hint && !error && <p className="text-xs text-txt-muted">{hint}</p>}
      </div>
    );
  },
);

Input.displayName = "Input";
export { Input };
