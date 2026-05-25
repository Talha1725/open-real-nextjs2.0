"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { fetchTenantAdmins, createTenantAdmin, createUserForTenant } from "@/lib/api/super-admin";
import type { TenantAdmin } from "@/types/super-admin";
import { DataTable, type Column } from "@/components/issuer/data-table";
import { StatusPill } from "@/components/common/status-pill";
import { FormModal } from "@/components/ui/form-modal";
import { useToast } from "@/components/ui/toast";
import { UserPlus, UserCog } from "lucide-react";
import { formatDate } from "@/lib/utils/format";

export function TenantAdminsTable({ tenantId }: { tenantId: string }) {
    const { toast } = useToast();
    const [admins, setAdmins] = useState<TenantAdmin[]>([]);
    const [loading, setLoading] = useState(true);

    const [adminModalOpen, setAdminModalOpen] = useState(false);
    const [userModalOpen, setUserModalOpen] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const [form, setForm] = useState({
        email: "",
        fullName: "",
        password: "",
        role: "INVESTOR", // only for standard users
    });

    const loadAdmins = async () => {
        setLoading(true);
        try {
            const data = await fetchTenantAdmins(tenantId);
            setAdmins(data);
        } catch {
            toast({
                title: "Error",
                description: "Failed to load tenant admins.",
                variant: "error",
            });
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (tenantId) void loadAdmins();
    }, [tenantId]);

    const handleFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setForm(prev => ({ ...prev, [name]: value }));
    };

    const handleCreateAdmin = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSubmitting(true);
        try {
            await createTenantAdmin(tenantId, {
                email: form.email,
                fullName: form.fullName,
                password: form.password || undefined,
            });
            toast({ title: "Admin Provisioned", description: "Successfully created tenant administrator.", variant: "success" });
            setAdminModalOpen(false);
            setForm({ email: "", fullName: "", password: "", role: "INVESTOR" });
            void loadAdmins();
        } catch (err: any) {
            toast({ title: "Provision Rejected", description: err.message || "Failed to create administrator.", variant: "error" });
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleCreateUser = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSubmitting(true);
        try {
            await createUserForTenant(tenantId, {
                email: form.email,
                fullName: form.fullName,
                password: form.password || undefined,
                role: form.role,
            });
            toast({ title: "User Provisioned", description: "Successfully created base user.", variant: "success" });
            setUserModalOpen(false);
            setForm({ email: "", fullName: "", password: "", role: "INVESTOR" });
        } catch (err: any) {
            toast({ title: "Provision Rejected", description: err.message || "Failed to create user.", variant: "error" });
        } finally {
            setIsSubmitting(false);
        }
    };

    const columns: Column<TenantAdmin>[] = [
        {
            key: "fullName",
            label: "Administrator",
            width: "300px",
            render: (_: any, item: TenantAdmin) => (
                <div className="flex flex-col min-w-0">
                    <div className="font-semibold text-white truncate">{item.fullName}</div>
                    <div className="text-xs text-txt-muted truncate">{item.email}</div>
                </div>
            )
        },
        {
            key: "status",
            label: "Access Status",
            render: (val: string) => {
                const tone = val === "ACTIVE" ? "success" : val === "PENDING" ? "warning" : "error";
                return <StatusPill label={val} tone={tone} />;
            }
        },
        {
            key: "createdAt",
            label: "Assigned Date",
            render: (val: string) => <span className="text-sm text-txt-muted">{formatDate(val)}</span>
        }
    ];

    return (
        <div className="flex flex-col gap-6">
            <div className="flex items-center gap-4 border-b border-border-subtle pb-6">
                <Button 
                    onClick={() => {
                        setForm({ email: "", fullName: "", password: "", role: "INVESTOR" });
                        setAdminModalOpen(true);
                    }}
                    className="flex items-center gap-2"
                >
                    <UserCog size={16} />
                    Provision Admin
                </Button>
                <Button 
                    onClick={() => {
                        setForm({ email: "", fullName: "", password: "", role: "INVESTOR" });
                        setUserModalOpen(true);
                    }} 
                    variant="outline" 
                    className="flex items-center gap-2"
                >
                    <UserPlus size={16} />
                    Provision Base User
                </Button>
            </div>

            <div className="rounded-2xl border border-border-subtle bg-card overflow-hidden">
                <div className="px-6 py-4 border-b border-border-subtle">
                    <h3 className="text-sm font-semibold text-white">Administrators ({admins.length})</h3>
                </div>
                <div className="p-0">
                    <DataTable data={admins} columns={columns} isLoading={loading} />
                </div>
            </div>

            {/* Admin Provision Modal */}
            <FormModal
                open={adminModalOpen}
                onClose={() => !isSubmitting && setAdminModalOpen(false)}
                title="Provision Workspace Admin"
                description="Create an overarching administrative account scoped specifically to this workspace."
            >
                <form id="createAdminForm" onSubmit={handleCreateAdmin} className="flex flex-col gap-4">
                    <div className="flex flex-col gap-1.5">
                        <label className="text-sm font-medium text-white">Full Name</label>
                        <Input name="fullName" value={form.fullName} onChange={handleFormChange} required />
                    </div>
                    <div className="flex flex-col gap-1.5">
                        <label className="text-sm font-medium text-white">Email Address</label>
                        <Input type="email" name="email" value={form.email} onChange={handleFormChange} required />
                    </div>
                    <div className="flex flex-col gap-1.5">
                        <label className="text-sm font-medium text-white">Initial Password <span className="text-txt-muted font-normal">(optional)</span></label>
                        <Input type="password" name="password" value={form.password} onChange={handleFormChange} placeholder="Generates random if empty" />
                    </div>
                    <div className="flex justify-end pt-4 gap-3">
                        <Button type="button" variant="outline" onClick={() => setAdminModalOpen(false)} disabled={isSubmitting}>Cancel</Button>
                        <Button type="submit" loading={isSubmitting}>Create Admin</Button>
                    </div>
                </form>
            </FormModal>

            {/* User Provision Modal */}
            <FormModal
                open={userModalOpen}
                onClose={() => !isSubmitting && setUserModalOpen(false)}
                title="Provision Base User"
                description="Cross-provision standard users directly onto this tenant stack layout."
            >
                <form id="createUserForm" onSubmit={handleCreateUser} className="flex flex-col gap-4">
                    <div className="flex flex-col gap-1.5">
                        <Select
                            label="Platform Role"
                            value={form.role}
                            onChange={(val) => setForm(prev => ({ ...prev, role: val }))}
                            options={[
                                { label: "Standard Investor", value: "INVESTOR" },
                                { label: "Asset Issuer", value: "ISSUER" }
                            ]}
                        />
                    </div>
                    <div className="flex flex-col gap-1.5">
                        <label className="text-sm font-medium text-white">Full Name</label>
                        <Input name="fullName" value={form.fullName} onChange={handleFormChange} required />
                    </div>
                    <div className="flex flex-col gap-1.5">
                        <label className="text-sm font-medium text-white">Email Address</label>
                        <Input type="email" name="email" value={form.email} onChange={handleFormChange} required />
                    </div>
                    <div className="flex flex-col gap-1.5">
                        <label className="text-sm font-medium text-white">Initial Password <span className="text-txt-muted font-normal">(optional)</span></label>
                        <Input type="password" name="password" value={form.password} onChange={handleFormChange} placeholder="Generates random if empty" />
                    </div>
                    <div className="flex justify-end pt-4 gap-3">
                        <Button type="button" variant="outline" onClick={() => setUserModalOpen(false)} disabled={isSubmitting}>Cancel</Button>
                        <Button type="submit" loading={isSubmitting}>Create User</Button>
                    </div>
                </form>
            </FormModal>
        </div>
    );
}
