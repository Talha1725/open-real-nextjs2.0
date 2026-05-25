"use client";

import Image from "next/image";
import Link from "next/link";
import { useTenantConfig } from "@/lib/hooks/use-tenant-config";

export function TenantLogo() {
    const { logoUrl, tenantName } = useTenantConfig();

    return (
        <Link href="/" className="hover:opacity-80 transition-opacity flex flex-col items-center">
            <Image
                src={logoUrl}
                alt={tenantName}
                width={140}
                height={112}
                priority
                className="w-auto h-22"
            />
        </Link>
    );
}
