"use client";

import { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { RouteGuard } from "@/components/auth/route-guard";
import { PageHeader } from "@/components/dashboard/page-header";
import { StatCard } from "@/components/dashboard/stat-card";
import { fetchPlatformJobs } from "@/lib/api/super-admin";
import type { JobStats, RepeatableJob } from "@/types/super-admin";
import {
    CheckCircle2,
    XCircle,
    Clock,
    Zap,
    Layers,
    RefreshCw,
    History
} from "lucide-react";
import { Button } from "@/components/ui/button";

export default function JobMonitorPage() {
    const [stats, setStats] = useState<JobStats | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const loadStats = async () => {
        setLoading(true);
        setError(null);
        try {
            const response = await fetchPlatformJobs();
            setStats(response);
        } catch (err) {
            setError("Unable to retrieve job queue statistics.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        void loadStats();
        // Poll every 10 seconds for real-time monitoring
        const interval = setInterval(() => void loadStats(), 10000);
        return () => clearInterval(interval);
    }, []);

    const s = stats?.stats;
    const totalCount = s ? (s.active + s.waiting + s.completed + s.failed + s.delayed) : 0;
    const processedCount = s ? (s.completed + s.failed) : 0;
    const completionRate = processedCount > 0 ? Math.round((s!.completed / processedCount) * 100) : 0;
    const failureRate = processedCount > 0 ? Math.round((s!.failed / processedCount) * 100) : 0;

    const statCards = [
        { title: "Active Jobs",               value: s?.active,    icon: Zap,         cardClassName: "rounded-xl py-2 border-primary-base/20", valueClassName: "text-3xl text-primary-base font-black" },
        { title: "Waiting in Queue",           value: s?.waiting,   icon: Clock,        cardClassName: "rounded-xl py-2",                        valueClassName: "text-3xl text-warning-base" },
        { title: "Failed (Cleanup Required)",  value: s?.failed,    icon: XCircle,      cardClassName: "rounded-xl py-2 border-error-base/20",   valueClassName: "text-3xl text-error-base" },
        { title: "Completed Successfully",     value: s?.completed, icon: CheckCircle2, cardClassName: "rounded-xl py-2",                        valueClassName: "text-3xl text-success-base" },
        { title: "Delayed / Scheduled",        value: s?.delayed,   icon: History,      cardClassName: "rounded-xl py-2",                        valueClassName: "text-3xl" },
        { title: "Total Processed",            value: totalCount,   icon: Layers,       cardClassName: "rounded-xl py-2",                        valueClassName: "text-3xl" },
    ];

    return (
        <RouteGuard requiredRole="SUPER_ADMIN">
            <DashboardLayout>
                <div className="px-4 md:px-8 pt-4 md:pt-12 pb-12 md:pb-20 w-full flex flex-col h-full">
                    <div className="flex flex-col gap-6 md:gap-8 w-full">
                        <PageHeader
                            title="Job Queue Monitor"
                            description="Real-time status of platform background workers (BullMQ)."
                            action={
                                <Button variant="outline" size="sm" onClick={() => void loadStats()} disabled={loading}>
                                    <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
                                    Manual Refresh
                                </Button>
                            }
                        />

                        {error && (
                            <div className="rounded-xl border border-error-base/30 bg-error-base/10 p-4 text-sm text-error-base">
                                {error}
                            </div>
                        )}

                        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                            {statCards.map((card) => (
                                <StatCard
                                    key={card.title}
                                    title={card.title}
                                    value={loading ? "..." : String(card.value ?? 0)}
                                    icon={card.icon}
                                    cardClassName={card.cardClassName}
                                    contentClassName="px-2 md:px-5 py-0 my-0 gap-2"
                                    valueClassName={card.valueClassName}
                                />
                            ))}
                        </div>

                        <div className="rounded-2xl border border-border-subtle bg-card mb-5 p-5 md:p-6">
                            <div className="flex items-center justify-between mb-4">
                                <h2 className="text-lg font-semibold text-white">Queue Distribution</h2>
                                <span className="text-[10px] uppercase font-bold text-txt-muted tracking-widest bg-white/5 px-2 py-1 rounded">Live Data</span>
                            </div>

                            <div className="flex flex-col gap-8">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                                    <div className="flex flex-col gap-6">
                                        <p className="text-sm text-txt-muted">Job completion health based on completed vs. failed since queue start.</p>

                                        <div className="flex flex-col gap-4">
                                            <div className="flex justify-between text-xs mb-1">
                                                <span className="text-white/70">Completion Rate</span>
                                                <span className="text-success-base font-bold">{loading ? "..." : `${completionRate}%`}</span>
                                            </div>
                                            <div className="h-2 w-full bg-white/10 rounded-full overflow-hidden">
                                                <div
                                                    className="h-full bg-success-base rounded-full transition-all duration-700"
                                                    style={{ width: loading ? "0%" : `${completionRate}%` }}
                                                />
                                            </div>
                                            <div className="flex flex-col gap-2 mt-2">
                                                <div className="flex items-center justify-between text-xs">
                                                    <span className="text-txt-muted">Completed</span>
                                                    <span className="font-mono text-success-base">{loading ? "..." : s?.completed ?? 0}</span>
                                                </div>
                                                <div className="flex items-center justify-between text-xs">
                                                    <span className="text-txt-muted">Failed</span>
                                                    <span className="font-mono text-error-base">{loading ? "..." : s?.failed ?? 0}</span>
                                                </div>
                                                <div className="flex items-center justify-between text-xs">
                                                    <span className="text-txt-muted">Pending (Delayed)</span>
                                                    <span className="font-mono text-warning-base">{loading ? "..." : s?.delayed ?? 0}</span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex flex-col gap-4 p-5 rounded-xl bg-surface/30 border border-border-subtle">
                                        <h3 className="text-sm font-semibold text-white mb-2">Scheduled Jobs</h3>
                                        <div className="flex flex-col gap-3">
                                            {loading ? (
                                                <span className="text-xs text-txt-muted">Loading...</span>
                                            ) : stats?.repeatableJobs && stats.repeatableJobs.length > 0 ? (
                                                stats.repeatableJobs.map((job: RepeatableJob) => (
                                                    <div key={job.name} className="flex flex-col gap-1 border-b border-border-subtle/40 pb-3 last:border-0 last:pb-0">
                                                        <div className="flex items-center justify-between">
                                                            <span className="text-xs text-txt-secondary font-mono">{job.name}</span>
                                                            <span className="text-xs font-mono text-primary-base animate-pulse">Active</span>
                                                        </div>
                                                        <div className="flex items-center justify-between">
                                                            <span className="text-[10px] text-txt-muted">Every {Math.round(Number(job.every) / 60000)}m</span>
                                                            <span className="text-[10px] text-txt-muted">Next: {new Date(job.next).toLocaleTimeString()}</span>
                                                        </div>
                                                    </div>
                                                ))
                                            ) : (
                                                <span className="text-xs text-txt-muted">No scheduled jobs registered.</span>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </DashboardLayout>
        </RouteGuard>
    );
}

