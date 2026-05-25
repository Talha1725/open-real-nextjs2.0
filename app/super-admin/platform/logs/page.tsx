"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { RouteGuard } from "@/components/auth/route-guard";
import { PageHeader } from "@/components/dashboard/page-header";
import { DataTable, type Column } from "@/components/issuer/data-table";
import { Input } from "@/components/ui/input";
import { fetchPlatformLogs } from "@/lib/api/super-admin";
import type { PlatformLog, QueryPlatformLogsDto } from "@/types/super-admin";
import { Search, Filter, History, ExternalLink } from "lucide-react";
import { formatDate } from "@/lib/utils/format";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
} from "@/components/ui/dialog";

export default function PlatformLogsPage() {
    const requestIdRef = useRef(0);
    const [logs, setLogs] = useState<PlatformLog[]>([]);
    const [total, setTotal] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [selectedLog, setSelectedLog] = useState<PlatformLog | null>(null);

    const [query, setQuery] = useState<QueryPlatformLogsDto>({
        page: 1,
        limit: 20,
    });
    const [actionDraft, setActionDraft] = useState("");
    const [tenantIdDraft, setTenantIdDraft] = useState("");

    const normalizeActionFilter = (value: string) => {
        const trimmed = value.trim();
        if (!trimmed) return undefined;
        return trimmed
            .replace(/\s+/g, "_")
            .replace(/-+/g, "_")
            .toUpperCase();
    };

    const loadLogs = async () => {
        const requestId = ++requestIdRef.current;
        setLoading(true);
        setError(null);
        try {
            const response = await fetchPlatformLogs(query);
            if (requestId !== requestIdRef.current) return;
            setLogs(response.data || []);
            setTotal(response.total || 0);
        } catch (err) {
            if (requestId !== requestIdRef.current) return;
            setError("Unable to load platform audit trail.");
        } finally {
            if (requestId !== requestIdRef.current) return;
            setLoading(false);
        }
    };

    useEffect(() => {
        void loadLogs();
    }, [query.page, query.limit, query.action, query.tenantId]);

    useEffect(() => {
        const action = query.action ?? "";
        const tenantId = query.tenantId ?? "";
        setActionDraft(action);
        setTenantIdDraft(tenantId);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    useEffect(() => {
        const handle = window.setTimeout(() => {
            setQuery((prev) => {
                const nextAction = normalizeActionFilter(actionDraft);
                const nextTenantId = tenantIdDraft.trim() || undefined;

                if (prev.action === nextAction && prev.tenantId === nextTenantId) return prev;
                return { ...prev, action: nextAction, tenantId: nextTenantId, page: 1 };
            });
        }, 300);

        return () => window.clearTimeout(handle);
    }, [actionDraft, tenantIdDraft]);

    const columns: Column<PlatformLog>[] = [
        {
            key: "timestamp",
            label: "Time",
            width: "120px",
            render: (value: string, item: PlatformLog) => (
                <div className="flex flex-col">
                    <span className="text-xs font-medium text-white">{new Date(item.createdAt).toLocaleTimeString()}</span>
                    <span className="text-[10px] text-txt-muted">{new Date(item.createdAt).toLocaleDateString()}</span>
                </div>
            ),
        },
        {
            key: "action",
            label: "Action",
            width: "180px",
            render: (value: string) => {
                const readableAction = value
                    .split("_")
                    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
                    .join(" ");
                    
                return (
                    <span className="text-xs font-medium bg-white/5 px-2 py-1 rounded border border-white/10 text-primary-base">
                        {readableAction}
                    </span>
                );
            },
        },
        {
            key: "tenant",
            label: "Tenant Scope",
            width: "250px",
            render: (_: any, item: PlatformLog) => (
                <div className="flex flex-col min-w-0">
                    <span className="text-sm font-medium text-white truncate">{item.tenantName || "Global"}</span>
                    <span className="text-[10px] text-txt-muted font-mono truncate">{item.tenantId || "---"}</span>
                </div>
            ),
        },
        {
            key: "user",
            label: "Executed By",
            width: "250px",
            render: (_: any, item: PlatformLog) => (
                <div className="flex flex-col min-w-0">
                    <span className="text-sm font-medium text-white truncate">{item.actorName}</span>
                    <span className="text-[10px] text-txt-muted truncate">{item.actorEmail}</span>
                </div>
            ),
        },
        {
            key: "target",
            label: "Target Record",
            render: (_: any, item: PlatformLog) => (
                <div className="flex flex-col min-w-0">
                    <span className="text-xs font-mono text-white/80 truncate">{item.targetType || "System"}</span>
                    {item.targetId && <span className="text-[10px] font-mono text-txt-muted truncate">{item.targetId}</span>}
                </div>
            ),
        },
    ];

    return (
        <RouteGuard requiredRole="SUPER_ADMIN">
            <DashboardLayout>
                <div className="px-4 md:px-8 pt-4 md:pt-12 pb-12 md:pb-20 w-full flex flex-col h-full">
                    <div className="flex flex-col gap-6 md:gap-8 flex-1">
                        <PageHeader
                            title="Platform Audit Trail"
                            description="Complete cross-tenant log history for security and compliance."
                        />

                        {error && (
                            <div className="rounded-xl border border-error-base/30 bg-error-base/10 p-4 text-sm text-error-base">
                                {error}
                            </div>
                        )}

                        <div className="flex flex-col md:flex-row gap-4">
                            <div className="relative flex-1">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
                                <Input
                                    placeholder="Filter by action or target..."
                                    className="pl-10"
                                    value={actionDraft}
                                    onChange={(e) => setActionDraft(e.target.value)}
                                    onKeyDown={(e) => {
                                        if (e.key !== "Enter") return;
                                        (e.target as HTMLInputElement).blur();
                                    }}
                                />
                            </div>
                            <div className="relative w-full md:w-64">
                                <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
                                <Input
                                    placeholder="Tenant ID..."
                                    className="pl-10"
                                    value={tenantIdDraft}
                                    onChange={(e) => setTenantIdDraft(e.target.value)}
                                    onKeyDown={(e) => {
                                        if (e.key !== "Enter") return;
                                        (e.target as HTMLInputElement).blur();
                                    }}
                                />
                            </div>
                        </div>

                        <div className="rounded-2xl border border-border-subtle bg-card mb-5 flex-1 flex flex-col min-h-[400px]">
                            <DataTable
                                data={logs}
                                columns={columns}
                                isLoading={loading}
                                pagination={{
                                    currentPage: query.page || 1,
                                    totalPages: Math.ceil(total / (query.limit || 20)),
                                    totalEntries: total,
                                    limit: query.limit || 20,
                                    onPageChange: (p) => setQuery(prev => ({ ...prev, page: p })),
                                }}
                                showActions={true}
                                onActionClick={(log) => setSelectedLog(log)}
                            />
                        </div>
                    </div>
                </div>

                <Dialog open={!!selectedLog} onOpenChange={(open) => !open && setSelectedLog(null)}>
                    <DialogContent className="max-w-2xl bg-card border-border-subtle max-h-[85vh] overflow-y-auto custom-scrollbar">
                        <DialogHeader>
                            <DialogTitle>Audit Payload Details</DialogTitle>
                            <DialogDescription>
                                Raw transaction data for {selectedLog?.action} ({selectedLog?.id})
                            </DialogDescription>
                        </DialogHeader>

                        {selectedLog?.details ? (
                            <div className="mt-4 p-4 rounded-xl border border-white/5 bg-black/40 overflow-x-auto text-[13px] font-mono leading-relaxed text-emerald-400">
                                <pre>{JSON.stringify(selectedLog.details, null, 2)}</pre>
                            </div>
                        ) : (
                            <div className="mt-4 p-8 rounded-xl border border-white/5 bg-black/20 flex flex-col items-center justify-center text-center">
                                <p className="text-txt-muted text-sm">No payload details captured for this specific event.</p>
                            </div>
                        )}
                    </DialogContent>
                </Dialog>
            </DashboardLayout>
        </RouteGuard>
    );
}
