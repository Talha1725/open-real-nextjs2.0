"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { updateAdminLegal } from "@/lib/api/admin";
import type { LegalConfig } from "@/types/admin";
import { Check, Loader2, FileText, MapPin, Scale } from "lucide-react";
import type { LegalFormProps } from "@/types/components";

export function LegalForm({ initialData }: LegalFormProps) {
    const [config, setConfig] = useState<LegalConfig>(initialData);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

    const handleSave = async () => {
        setSaving(true);
        setMessage(null);
        try {
            await updateAdminLegal(config);
            setMessage({ type: "success", text: "Legal settings updated successfully!" });
        } catch (err) {
            setMessage({ type: "error", text: "Failed to update legal settings." });
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="space-y-12 max-w-4xl">
            <div className="space-y-12">
                {/* Entity Information Section */}
                <div className="space-y-6">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded bg-card flex items-center justify-center border border-border-subtle">
                            <Scale className="w-5 h-5 text-accent-base" />
                        </div>
                        <h3 className="text-lg font-medium text-white">Entity Details</h3>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-surface/30 p-6 rounded-2xl border border-border-subtle">
                        <div className="space-y-2">
                            <label className="text-sm text-txt-muted flex items-center gap-2">
                                Copyright Holder
                            </label>
                            <Input
                                value={config.copyrightHolder || ""}
                                onChange={(e) => setConfig({ ...config, copyrightHolder: e.target.value })}
                                placeholder="OpenReal Ltd"
                            />
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm text-txt-muted flex items-center gap-2">
                                Company Address
                            </label>
                            <textarea
                                className="w-full min-h-[100px] rounded-[12px] border border-border-subtle bg-surface/50 p-3 text-sm text-white placeholder:text-txt-muted focus:outline-none focus:border-accent-base transition-colors"
                                value={config.companyAddress || ""}
                                onChange={(e) => setConfig({ ...config, companyAddress: e.target.value })}
                                placeholder="123 Financial St, London, UK"
                            />
                        </div>
                    </div>
                </div>

                {/* Notices & Links Section */}
                <div className="space-y-6">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded bg-card flex items-center justify-center border border-border-subtle">
                            <FileText className="w-5 h-5 text-info-base" />
                        </div>
                        <h3 className="text-lg font-medium text-white">Notices & External Links</h3>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-surface/30 p-6 rounded-2xl border border-border-subtle">
                        <div className="md:col-span-2 space-y-2">
                            <label className="text-sm text-txt-muted flex items-center gap-2">
                                Regulatory Notice
                            </label>
                            <textarea
                                className="w-full min-h-[120px] rounded-[12px] border border-border-subtle bg-surface/50 p-3 text-sm text-white placeholder:text-txt-muted focus:outline-none focus:border-accent-base transition-colors"
                                value={config.regulatoryNotice || ""}
                                onChange={(e) => setConfig({ ...config, regulatoryNotice: e.target.value })}
                                placeholder="OpenReal is not a regulated investment platform..."
                            />
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm text-txt-muted">Terms of Service URL</label>
                            <Input
                                value={config.termsUrl || ""}
                                onChange={(e) => setConfig({ ...config, termsUrl: e.target.value })}
                                placeholder="https://example.com/terms"
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm text-txt-muted">Privacy Policy URL</label>
                            <Input
                                value={config.privacyUrl || ""}
                                onChange={(e) => setConfig({ ...config, privacyUrl: e.target.value })}
                                placeholder="https://example.com/privacy"
                            />
                        </div>
                    </div>
                </div>
            </div>

            <div className="flex items-center justify-between pt-8 border-t border-border-subtle">
                <div>
                    {message && (
                        <div className={`flex items-center gap-2 text-sm ${message.type === "success" ? "text-success-base" : "text-error-base"}`}>
                            {message.type === "success" && <Check className="w-4 h-4" />}
                            {message.text}
                        </div>
                    )}
                </div>
                <Button onClick={handleSave} disabled={saving} className="min-w-[140px] h-11 text-base">
                    {saving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                    Save Changes
                </Button>
            </div>
        </div>
    );
}
