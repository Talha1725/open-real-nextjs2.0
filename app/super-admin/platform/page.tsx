"use client";

import { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { RouteGuard } from "@/components/auth/route-guard";
import { PageHeader } from "@/components/dashboard/page-header";
import { Button } from "@/components/ui/button";
import { fetchPlatformHealth } from "@/lib/api/super-admin";
import type { PlatformHealth, PlatformHealthServiceStatus } from "@/types/super-admin";
import { Activity, AlertCircle, CheckCircle, Database, Server, RefreshCw, Clock } from "lucide-react";
import { StatCard } from "@/components/dashboard/stat-card";

function ServiceStatusRow({
    name,
    icon: Icon,
    data,
}: {
    name: string;
    icon: React.ElementType;
    data?: PlatformHealthServiceStatus;
}) {
    if (!data) return null;

    const isUp = data.healthy;
    
    return (
        <div className="flex items-center justify-between p-4 border border-border-subtle rounded-xl bg-surface/30">
            <div className="flex items-center gap-4">
                <div className={`p-2 rounded-lg ${isUp ? 'bg-success-base/10 text-success-base' : 'bg-error-base/10 text-error-base'}`}>
                    <Icon className="w-5 h-5" />
                </div>
                <div>
                    <h3 className="font-medium text-white">{name}</h3>
                    {data.lastChecked && (
                        <p className="text-xs text-txt-muted mt-0.5">
                            Last checked: {new Date(data.lastChecked).toLocaleTimeString()}
                        </p>
                    )}
                </div>
            </div>
            
            <div className="flex flex-col items-end gap-1">
                <div className="flex items-center gap-2">
                    {isUp ? (
                        <CheckCircle className="w-4 h-4 text-success-base" />
                    ) : (
                        <AlertCircle className="w-4 h-4 text-error-base" />
                    )}
                    <span className={`text-sm font-medium ${isUp ? 'text-success-base' : 'text-error-base'}`}>
                        {isUp ? "UP" : "DOWN"}
                    </span>
                </div>
                {data.responseMs !== undefined && (
                    <span className="text-xs text-txt-muted">
                        {data.responseMs}ms latency
                    </span>
                )}
            </div>
        </div>
    );
}

export default function PlatformHealthPage() {
    const [health, setHealth] = useState<PlatformHealth | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const loadHealth = async () => {
        setLoading(true);
        setError(null);
        try {
            const response = await fetchPlatformHealth();
            setHealth(response);
        } catch (err) {
            setError("Unable to retrieve platform health status.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        void loadHealth();
        
        // Setup polling every 30 seconds
        const interval = setInterval(() => void loadHealth(), 30000);
        return () => clearInterval(interval);
    }, []);



    return (
        <RouteGuard requiredRole="SUPER_ADMIN">
            <DashboardLayout>
                <div className="px-4 md:px-8 pt-4 md:pt-12 pb-12 md:pb-20 w-full flex flex-col h-full">
                    <div className="flex flex-col gap-6 md:gap-8 w-full">
                        <PageHeader
                            title="Platform Health"
                            description="Real-time monitoring of system availability and dependencies."
                            action={
                                <Button variant="outline" size="sm" onClick={() => void loadHealth()} disabled={loading}>
                                    <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
                                    Refresh
                                </Button>
                            }
                        />

                        {error && !loading && !health ? (
                            <div className="rounded-xl border border-error-base/30 bg-error-base/10 p-4">
                                <p className="text-sm text-error-base">{error}</p>
                            </div>
                        ) : null}

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <StatCard
                                title="Platform Status"
                                value={health?.status?.toUpperCase() ?? (loading ? "..." : "--")}
                                icon={Activity}
                                cardClassName={`rounded-xl py-2 ${
                                    health?.status?.toUpperCase() === "HEALTHY" 
                                        ? "border-success-base/30" 
                                        : health?.status?.toUpperCase() === "DEGRADED" 
                                            ? "border-warning-base/30" 
                                            : health?.status?.toUpperCase() === "DOWN" 
                                                ? "border-error-base/30" 
                                                : ""
                                }`}
                                valueClassName={`text-3xl ${
                                    health?.status?.toUpperCase() === "HEALTHY" 
                                        ? "text-success-base" 
                                        : health?.status?.toUpperCase() === "DEGRADED" 
                                            ? "text-warning-base" 
                                            : health?.status?.toUpperCase() === "DOWN" 
                                                ? "text-error-base" 
                                                : ""
                                }`}
                                contentClassName="px-2 md:px-5 py-0 my-0 gap-2"
                            />
                            <StatCard
                                title="Last Checked"
                                value={health?.timestamp ? new Date(health.timestamp).toLocaleTimeString() : (loading ? "..." : "--")}
                                icon={Clock}
                                cardClassName="rounded-xl py-2"
                                contentClassName="px-2 md:px-5 py-0 my-0 gap-2"
                                valueClassName="text-3xl"
                            />
                        </div>

                        <div className="rounded-2xl border border-border-subtle bg-card p-5 md:p-6">
                            <h2 className="text-lg font-semibold text-white mb-4">Service Dependencies</h2>
                            
                            {loading && !health ? (
                                <div className="text-sm text-txt-muted flex justify-center py-8">
                                    <RefreshCw className="w-6 h-6 animate-spin text-primary-base" />
                                </div>
                            ) : health ? (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <ServiceStatusRow 
                                        name="Primary Database (PostgreSQL)" 
                                        icon={Database} 
                                        data={health.checks?.database} 
                                    />
                                    <ServiceStatusRow 
                                        name="Cache & Queues (Redis)" 
                                        icon={Server} 
                                        data={health.checks?.redis} 
                                    />
                                    <ServiceStatusRow 
                                        name="Object Storage (S3)" 
                                        icon={Database} 
                                        data={health.checks?.s3} 
                                    />
                                </div>
                            ) : null}
                        </div>
                    </div>
                </div>
            </DashboardLayout>
        </RouteGuard>
    );
}
