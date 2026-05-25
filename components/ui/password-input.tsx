"use client";

import { forwardRef, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Input } from "./input";
import { PasswordInputProps } from "@/types/components";

const PasswordInput = forwardRef<HTMLInputElement, PasswordInputProps>(
    (props, ref) => {
        const [show, setShow] = useState(false);

        return (
            <Input
                ref={ref}
                type={show ? "text" : "password"}
                rightIcon={
                    <button
                        type="button"
                        onClick={() => setShow((prev) => !prev)}
                        className="text-[#9A9AAF] hover:text-white transition-colors duration-150 focus:outline-none"
                        tabIndex={-1}
                        aria-label={show ? "Hide password" : "Show password"}
                    >
                        {show ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                }
                {...props}
            />
        );
    }
);

PasswordInput.displayName = "PasswordInput";
export { PasswordInput };
