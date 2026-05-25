"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { updateAdminWorkflows } from "@/lib/api/admin";
import type { WorkflowsConfig } from "@/types/admin";
import { Check, Loader2, Clock, FileCheck, HelpCircle, X, Plus } from "lucide-react";

interface WorkflowsFormProps {
    initialData: WorkflowsConfig;
}

export function WorkflowsForm({ initialData }: WorkflowsFormProps) {
    const [config, setConfig] = useState<WorkflowsConfig>(initialData);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
    const [newAck, setNewAck] = useState("");

    const handleSave = async () => {
        setSaving(true);
        setMessage(null);
        try {
            await updateAdminWorkflows(config);
            setMessage({ type: "success", text: "Workflows updated successfully!" });
        } catch (err) {
            setMessage({ type: "error", text: "Failed to update workflows." });
        } finally {
            setSaving(false);
        }
    };

    const addAck = () => {
        if (!newAck.trim()) return;
        setConfig({
            ...config,
            requiredAcknowledgements: [...(config.requiredAcknowledgements ?? []), newAck.trim()],
        });
        setNewAck("");
    };

    const removeAck = (index: number) => {
        const filtered = config.requiredAcknowledgements.filter((_, i) => i !== index);
        setConfig({ ...config, requiredAcknowledgements: filtered });
    };

    return (
        <div className="space-y-12 max-w-4xl">
            <div className="space-y-12">
                {/* Lifecycles Section */}
                <div className="space-y-6">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded bg-card flex items-center justify-center border border-border-subtle">
                            <Clock className="w-5 h-5 text-warning-base" />
                        </div>
                        <h3 className="text-lg font-medium text-white">Lifecycle Settings</h3>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-surface/30 p-6 rounded-2xl border border-border-subtle">
                        <div className="space-y-2">
                            <label className="text-sm text-txt-muted flex items-center gap-2">
                                Request Expiry (Days)
                                <HelpCircle className="w-3 h-3 text-txt-muted" />
                            </label>
                            <Input 
                                type="number"
                                value={config.requestExpiryDays} 
                                onChange={(e) => setConfig({ ...config, requestExpiryDays: parseInt(e.target.value) || 0 })}
                                placeholder="7"
                            />
                            <p className="text-xs text-txt-muted italic mt-1">Number of days before an unconfirmed investment request expires.</p>
                        </div>
                        
                        <div className="space-y-2">
                            <label className="text-sm text-txt-muted">Max File Upload (MB)</label>
                            <Input 
                                type="number"
                                value={config.maxFileUploadMB} 
                                onChange={(e) => setConfig({ ...config, maxFileUploadMB: parseInt(e.target.value) || 0 })}
                                placeholder="10"
                            />
                        </div>
                    </div>
                </div>

                {/* Compliance Section */}
                <div className="space-y-6">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded bg-card flex items-center justify-center border border-border-subtle">
                            <FileCheck className="w-5 h-5 text-info-base" />
                        </div>
                        <h3 className="text-lg font-medium text-white">Compliance Acknowledgements</h3>
                    </div>
                    
                    <div className="space-y-6 bg-surface/30 p-6 rounded-2xl border border-border-subtle">
                        <div className="space-y-4">
                            <div className="flex gap-2">
                                <Input 
                                    className="bg-card/50"
                                    value={newAck} 
                                    onChange={(e) => setNewAck(e.target.value)}
                                    placeholder="Enter new acknowledgement text..."
                                    onKeyDown={(e) => e.key === "Enter" && addAck()}
                                />
                                <Button size="icon" onClick={addAck}>
                                    <Plus className="w-4 h-4" />
                                </Button>
                            </div>

                            <div className="space-y-2">
                                {config.requiredAcknowledgements?.map((ack, index) => (
                                    <div key={index} className="flex items-center justify-between gap-3 p-3 rounded-lg border border-border-subtle bg-card/40 group">
                                        <p className="text-xs text-white leading-relaxed">{ack}</p>
                                        <button 
                                            onClick={() => removeAck(index)}
                                            className="p-1 opacity-0 group-hover:opacity-100 hover:text-error-base transition-all"
                                        >
                                            <X className="w-3 h-3" />
                                        </button>
                                    </div>
                                ))}
                                {(!config.requiredAcknowledgements || config.requiredAcknowledgements.length === 0) && (
                                    <div className="text-xs text-txt-muted italic py-4 text-center border border-dashed border-border-subtle rounded-lg bg-card/20">
                                        No mandatory acknowledgements defined.
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div className="flex items-center justify-between pt-6 border-t border-border-subtle">
                <div>
                    {message && (
                        <div className={`flex items-center gap-2 text-sm ${message.type === "success" ? "text-success-base" : "text-error-base"}`}>
                            {message.type === "success" && <Check className="w-4 h-4" />}
                            {message.text}
                        </div>
                    )}
                </div>
                <Button onClick={handleSave} disabled={saving} className="min-w-[120px]">
                    {saving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                    Save Changes
                </Button>
            </div>
        </div>
    );
}
