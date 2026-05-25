"use client";

import { LayoutGrid, Lock, Unlock } from "lucide-react";
import { useRouter } from "next/navigation";
import { TableDropdown } from "@/components/ui/table-dropdown";
import type { TableDropdownItem, TenantActionsDropdownProps } from "@/types/components";



export function TenantActionsDropdown({
    tenant,
    onSuspend,
    onReactivate,
    isProcessing,
}: TenantActionsDropdownProps) {
    const router = useRouter();

    const actions: TableDropdownItem[] = [
        {
            label: "Manage Workspace",
            icon: <LayoutGrid size={14} />,
            onClick: () => router.push(`/super-admin/tenants/${tenant.id}`),
        }
    ];

    if (tenant.status === "ACTIVE") {
        actions.push({
            label: "Suspend Workspace",
            icon: <Lock size={14} />,
            onClick: () => onSuspend(tenant.id),
            className: "text-error-base"
        });
    } else if (tenant.status === "SUSPENDED") {
        actions.push({
            label: "Reactivate Workspace",
            icon: <Unlock size={14} />,
            onClick: () => onReactivate(tenant.id),
        });
    }

    return (
        <div className="flex justify-end">
            <TableDropdown
                items={actions}
                disabled={isProcessing}
            />
        </div>
    );
}
