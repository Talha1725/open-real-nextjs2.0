"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { updateTenant } from "@/lib/api/super-admin";
import type { TenantDetail } from "@/types/super-admin";
import { useToast } from "@/components/ui/toast";

interface TenantConfigFormProps {
    tenant: TenantDetail;
    onUpdate: () => void;
}

export function TenantConfigForm({ tenant, onUpdate }: TenantConfigFormProps) {
    const { toast } = useToast();
    const [loading, setLoading] = useState(false);
    const [form, setForm] = useState({
        name: tenant.name,
        domain: tenant.domain,
        featureTier: tenant.featureTier,
    });

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setForm(prev => ({ ...prev, [name]: value }));
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        try {
            await updateTenant(tenant.id, form as any);
            toast({
                title: "Configuration Saved",
                description: "Workspace configuration has been successfully updated.",
                variant: "success",
            });
            onUpdate();
        } catch (err: any) {
            toast({
                title: "Update Failed",
                description: err.message || "Unable to update tenant at this time.",
                variant: "error",
            });
        } finally {
            setLoading(false);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="flex flex-col gap-6 max-w-2xl">
            <div className="flex flex-col gap-2">
                <label className="text-sm font-medium text-white/70">Workspace Name</label>
                <Input
                    name="name"
                    value={form.name}
                    onChange={handleChange}
                    required
                />
            </div>

            <div className="flex flex-col gap-2">
                <label className="text-sm font-medium text-white/70">Assigned Domain</label>
                <div className="relative">
                    <Input
                        name="domain"
                        value={form.domain}
                        onChange={handleChange}
                        className="pl-14"
                        placeholder="e.g. acme.openreal.io"
                        required
                    />
                    <span className="absolute left-3 top-[10px] text-txt-muted text-sm select-none">
                        https://
                    </span>
                </div>
            </div>

            <div className="flex flex-col gap-2">
                <Select
                    label="Subscription Tier"
                    value={form.featureTier}
                    onChange={(val) => setForm(prev => ({ ...prev, featureTier: val as any }))}
                    options={[
                        { label: "Starter Tier", value: "STARTER" },
                        { label: "Professional Tier", value: "PROFESSIONAL" },
                        { label: "Enterprise Tier", value: "ENTERPRISE" }
                    ]}
                    required
                />
                <p className="text-xs text-txt-muted mt-1">This governs system limits and billing calculations.</p>
            </div>

            <div className="mt-4 flex justify-end">
                <Button type="submit" loading={loading} className="min-w-32">
                    Save Changes
                </Button>
            </div>
        </form>
    );
}
