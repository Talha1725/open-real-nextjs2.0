"use client";

import * as React from "react"
import { Slot, Slottable } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"
import { Loader2 } from "lucide-react"
import { ButtonProps } from "@/types/components";

import { cn } from "@/lib/utils"

const buttonVariants = cva(
    "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-semibold transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-card disabled:opacity-50 disabled:cursor-not-allowed select-none cursor-pointer",
    {
        variants: {
            variant: {
                primary: "bg-primary-base hover:bg-primary-hover active:bg-primary-active text-white focus-visible:ring-primary-base",
                ghost: "bg-transparent hover:bg-white/5 active:bg-white/10 text-txt-muted hover:text-white focus-visible:ring-white/20",
                outline: "bg-transparent border border-white/15 hover:border-white/25 hover:bg-white/5 text-txt-muted hover:text-white focus-visible:ring-white/20",
                destructive: "bg-error-base text-white hover:bg-error-base/90 focus-visible:ring-error-base",
            },
            size: {
                md: "h-11 px-4",
                lg: "h-12 px-6 text-base",
                sm: "h-9 px-3",
                icon: "h-10 w-10",
            },
        },
        defaultVariants: {
            variant: "primary",
            size: "md",
        },
    }
)

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
    ({ className, variant, size, asChild = false, loading = false, fullWidth = false, children, ...props }, ref) => {
        const Comp = asChild ? Slot : "button"
        return (
            <Comp
                className={cn(
                    buttonVariants({ variant, size, className }),
                    fullWidth && "w-full",
                    loading && "relative text-transparent hover:text-transparent"
                )}
                ref={ref}
                disabled={props.disabled || loading}
                {...props}
            >
                <Slottable>{children}</Slottable>
                {loading && (
                    <div className="absolute inset-0 flex items-center justify-center">
                        <Loader2 className="animate-spin h-5 w-5 text-white" />
                    </div>
                )}
            </Comp>
        )
    }
)
Button.displayName = "Button"

export { Button, buttonVariants }
