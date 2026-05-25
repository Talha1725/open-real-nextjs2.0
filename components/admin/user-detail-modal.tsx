"use client";

import { useEffect, useState } from "react";
import { FormModal } from "@/components/ui/form-modal";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { useToast } from "@/components/ui/toast";
import { formatDate } from "@/lib/utils/format";
import { updateAdminUser, fetchAdminUserDetail } from "@/lib/api/admin";
import type { BackendUserDetailResponse, AdminUserRole, BackendUserStatus } from "@/types/admin";
import { Loader2, Mail, Phone, Shield, ShieldCheck, User as UserIcon } from "lucide-react";
import { UserDetailModalProps } from "@/types/components";
import { StatCard } from "@/components/dashboard/stat-card";

const ROLE_OPTIONS = [
    { value: "REGISTERED", label: "Registered" },
    { value: "VERIFIED", label: "Verified" },
    { value: "ISSUER", label: "Issuer" },
    { value: "ADMIN", label: "Admin" },
] as const;

const STATUS_OPTIONS = [
    { value: "ACTIVE", label: "Active" },
    { value: "SUSPENDED", label: "Suspended" },
    { value: "DEACTIVATED", label: "Deactivated" },
] as const;

export function UserDetailModal({ userId, open, onClose }: UserDetailModalProps) {
    const { toast } = useToast();
    const [user, setUser] = useState<BackendUserDetailResponse | null>(null);
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [role, setRole] = useState<AdminUserRole>("REGISTERED");
    const [status, setStatus] = useState<BackendUserStatus>("ACTIVE");

    useEffect(() => {
        if (!userId || !open) return;

        const loadDetails = async () => {
            setLoading(true);
            try {
                const data = await fetchAdminUserDetail(userId);
                setUser(data);
                setRole(data.role);
                setStatus(data.status);
            } catch {
                toast({
                    variant: "error",
                    title: "Load failed",
                    description: "Unable to load user details.",
                });
                onClose();
            } finally {
                setLoading(false);
            }
        };

        loadDetails();
    }, [userId, open, toast, onClose]);

    const handleSave = async () => {
        if (!userId) return;
        setSaving(true);
        try {
            await updateAdminUser(userId, { role, status });
            toast({
                variant: "success",
                title: "User updated",
                description: "User role and status have been updated.",
            });
            onClose(true);
        } catch (err) {
            toast({
                variant: "error",
                title: "Update failed",
                description: err instanceof Error ? err.message : "Unable to update user.",
            });
        } finally {
            setSaving(false);
        }
    };

    return (
        <FormModal
            open={open}
            onClose={() => onClose()}
            title="User Details"
            description="View user information and manage access controls."
            footer={(
                <div className="flex w-full justify-end gap-3">
                    <Button variant="outline" onClick={() => onClose()} disabled={saving}>
                        Cancel
                    </Button>
                    <Button
                        variant="primary"
                        onClick={handleSave}
                        loading={saving}
                        disabled={loading || !user}
                    >
                        Save Changes
                    </Button>
                </div>
            )}
        >
            {loading ? (
                <div className="py-12 flex flex-col items-center justify-center gap-4 text-txt-muted">
                    <Loader2 size={32} className="animate-spin opacity-50" />
                    <span className="text-sm font-medium">Loading user details...</span>
                </div>
            ) : user ? (
                <div className="flex flex-col gap-6">
                    <div className="rounded-xl border border-border-subtle bg-white/[0.03] p-5">
                        <div className="flex items-start justify-between">
                            <div className="flex gap-4">
                                <div className="h-12 w-12 rounded-full bg-primary-base/20 flex items-center justify-center text-primary-base font-bold text-lg">
                                    {user.fullName.charAt(0)}
                                </div>
                                <div className="flex flex-col">
                                    <h3 className="text-lg font-semibold text-white leading-tight">{user.fullName}</h3>
                                    <p className="text-sm text-txt-muted">{user.id}</p>
                                </div>
                            </div>
                            <div className="flex flex-col items-end gap-2">
                                <div className="flex items-center gap-2">
                                    {user.emailVerified ? (
                                        <div className="flex items-center gap-1 text-[11px] text-success-base bg-success-base/10 px-2 py-0.5 rounded-full">
                                            <ShieldCheck size={10} />
                                            Verified
                                        </div>
                                    ) : (
                                        <div className="flex items-center gap-1 text-[11px] text-warning-base bg-warning-base/10 px-2 py-0.5 rounded-full">
                                            <Shield size={10} />
                                            Unverified
                                        </div>
                                    )}
                                </div>
                                <p className="text-[11px] text-txt-muted italic">Joined {formatDate(user.createdAt)}</p>
                            </div>
                        </div>

                        <div className="mt-6 grid grid-cols-2 gap-4">
                            <div className="flex items-center gap-2 text-sm text-txt-secondary">
                                <Mail size={14} className="text-txt-muted" />
                                <span className="truncate">{user.email}</span>
                            </div>
                            <div className="flex items-center gap-2 text-sm text-txt-secondary">
                                <Phone size={14} className="text-txt-muted" />
                                <span>{user.phone || "—"}</span>
                            </div>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        {[
                            { title: "Investment Requests", value: user._count?.investmentRequests ?? 0 },
                            { title: "Active Holdings", value: user._count?.holdings ?? 0 }
                        ].map((stat) => (
                            <StatCard
                                key={stat.title}
                                title={stat.title}
                                value={String(stat.value)}
                                hideIcon
                                cardClassName="bg-white/[0.03] border-border-subtle"
                                titleClassName="text-[11px] uppercase tracking-wider text-txt-muted font-bold justify-center"
                                valueClassName="text-2xl font-bold text-white tracking-tight text-center"
                                contentClassName="p-4 flex flex-col items-center justify-center gap-1"
                            />
                        ))}
                    </div>
                    <div className="space-y-4">
                        <div className="rounded-xl border border-border-subtle bg-white/[0.03] p-5">
                            <h4 className="text-xs uppercase tracking-wider text-txt-muted font-bold mb-4">Account Management</h4>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <label className="text-xs font-semibold text-txt-secondary flex items-center gap-2">
                                        <ShieldCheck size={14} className="text-primary-base" />
                                        User Role
                                    </label>
                                    <Select
                                        options={ROLE_OPTIONS}
                                        value={role}
                                        onChange={(val) => setRole(val as AdminUserRole)}
                                        className="h-11 rounded-xl border-white/10 bg-white/[0.05] text-sm"
                                    />
                                    <p className="text-[11px] text-txt-muted px-1">Controls access to specific platform features.</p>
                                </div>

                                <div className="space-y-2">
                                    <label className="text-xs font-semibold text-txt-secondary flex items-center gap-2">
                                        <UserIcon size={14} className="text-primary-base" />
                                        Account Status
                                    </label>
                                    <Select
                                        options={STATUS_OPTIONS}
                                        value={status}
                                        onChange={(val) => setStatus(val as BackendUserStatus)}
                                        className="h-11 rounded-xl border-white/10 bg-white/[0.05] text-sm"
                                    />
                                    <p className="text-[11px] text-txt-muted px-1">SUSPENDED prevents user from logging in.</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            ) : (
                <div className="py-12 text-center text-txt-muted">
                    User information not found.
                </div>
            )}
        </FormModal>
    );
}
