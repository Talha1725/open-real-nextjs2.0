"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { updateTenantFeatures } from "@/lib/api/super-admin";
import type { TenantDetail } from "@/types/super-admin";
import { Swith } from "@/components/ui/swith"; // Assuming components/ui/swith.tsx exists as "Swith"
import { useToast } from "@/components/ui/toast";
import { Plus, Trash2 } from "lucide-react";

interface TenantFeaturesFormProps {
    tenant: TenantDetail;
    onUpdate: () => void;
}

export function TenantFeaturesForm({ tenant, onUpdate }: TenantFeaturesFormProps) {
    const { toast } = useToast();
    const [isSaving, setIsSaving] = useState(false);
    
    const parseFeatures = (tenantObj: any): Record<string, boolean> => {
        const raw = tenantObj?.config?.features || tenantObj?.features || tenantObj?.featureFlags;
        if (!raw) return {};
        if (typeof raw === "string") {
            try {
                return JSON.parse(raw);
            } catch {
                return {};
            }
        }
        if (typeof raw === "object") {
            const filtered: Record<string, boolean> = {};
            Object.entries(raw).forEach(([k, v]) => {
                if (v !== null) {
                    filtered[k] = !!v;
                }
            });
            return filtered;
        }
        return {};
    };

    const [features, setFeatures] = useState<Record<string, boolean>>(() => parseFeatures(tenant));
    const [deletedKeys, setDeletedKeys] = useState<Set<string>>(new Set());

    useEffect(() => {
        setFeatures(parseFeatures(tenant));
        setDeletedKeys(new Set());
    }, [tenant.id]);
    
    const [newFlagKey, setNewFlagKey] = useState("");

    const handleToggle = (key: string, checked: boolean) => {
        setFeatures(prev => ({ ...prev, [key]: checked }));
    };

    const handleRemove = (key: string) => {
        setDeletedKeys(prev => new Set(prev).add(key));
        setFeatures(prev => {
            const next = { ...prev };
            delete next[key];
            return next;
        });
    };

    const handleAddFlag = () => {
        const key = newFlagKey.trim().replace(/\s+/g, "_").toLowerCase();
        if (key && !(key in features)) {
            setFeatures(prev => ({ ...prev, [key]: false }));
            setNewFlagKey("");
        }
    };

    const handleSubmit = async () => {
        setIsSaving(true);
        try {
            // Prepare payload: include deletions as null if backend supports JSONB prune
            const payload = { ...features };
            deletedKeys.forEach(key => {
                (payload as any)[key] = null;
            });

            await updateTenantFeatures(tenant.id, payload);
            toast({
                title: "Features Saved",
                description: "Tenant feature flags successfully updated.",
                variant: "success",
            });
            onUpdate();
        } catch (err: any) {
            toast({
                title: "Update Failed",
                description: err.message || "Unable to update feature flags at this time.",
                variant: "error",
            });
        } finally {
            setIsSaving(false);
        }
    };


    const featureKeys = Object.keys(features).sort();

    return (
        <div className="flex flex-col gap-8 max-w-3xl">
            <div className="flex flex-col gap-4">
                {featureKeys.length === 0 ? (
                    <div className="p-6 text-center text-sm text-txt-muted border border-border-subtle rounded-xl bg-surface/50">
                        No feature flags defined for this workspace.
                    </div>
                ) : (
                    <div className="border border-border-subtle rounded-xl overflow-hidden divide-y divide-border-subtle">
                        {featureKeys.map(key => (
                            <div key={key} className="flex items-center justify-between p-4 bg-card">
                                <div className="flex flex-col gap-1">
                                    <span className="text-sm font-semibold text-white tracking-wide">{key}</span>
                                    <span className="text-xs text-txt-muted">Boolean toggle capability</span>
                                </div>
                                <div className="flex items-center gap-4">
                                    <Swith 
                                        checked={features[key]} 
                                        onCheckedChange={(c) => handleToggle(key, c)} 
                                    />
                                    <button 
                                        type="button"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            handleRemove(key);
                                        }}
                                        className="text-txt-muted hover:text-error-base transition-colors p-1"
                                        title="Remove feature flag"
                                    >
                                        <Trash2 size={16} />
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            <div className="flex items-end gap-4 p-5 border border-border-subtle rounded-xl bg-surface/30">
                <div className="flex-1 flex flex-col gap-2">
                    <label className="text-sm font-medium text-white/70">Add New Feature Flag</label>
                    <Input 
                        placeholder="e.g. enable_crypto_payments" 
                        value={newFlagKey}
                        onChange={(e) => setNewFlagKey(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === "Enter") {
                                e.preventDefault();
                                handleAddFlag();
                            }
                        }}
                    />
                </div>
                <Button type="button" onClick={handleAddFlag} variant="outline" className="flex items-center gap-2">
                    <Plus size={16} />
                    Add Flag
                </Button>
            </div>

            <div className="flex justify-end pt-4">
                <Button onClick={handleSubmit} loading={isSaving} className="min-w-32">
                    Save Features
                </Button>
            </div>
        </div>
    );
}
