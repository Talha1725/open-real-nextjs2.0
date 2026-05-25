"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { updateAdminIntegrations } from "@/lib/api/admin";
import type { IntegrationsConfig } from "@/types/admin";
import { Check, Loader2, CreditCard, ShieldCheck } from "lucide-react";
import type { IntegrationsFormProps } from "@/types/components";

export function IntegrationsForm({ initialData }: IntegrationsFormProps) {
    const [config, setConfig] = useState<IntegrationsConfig>(initialData);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

    const handleSave = async () => {
        setSaving(true);
        setMessage(null);
        try {
            await updateAdminIntegrations(config);
            setMessage({ type: "success", text: "Integrations updated successfully!" });
        } catch (err) {
            setMessage({ type: "error", text: "Failed to update integrations." });
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="space-y-12 max-w-4xl">
            <div className="space-y-12">
                {/* Identity Verification Section */}
                <div className="space-y-6">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded bg-card flex items-center justify-center border border-border-subtle">
                            <ShieldCheck className="w-5 h-5 text-success-base" />
                        </div>
                        <h3 className="text-lg font-medium text-white">Identity Verification (KYC/KYB)</h3>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-surface/30 p-6 rounded-2xl border border-border-subtle">
                        <div className="space-y-2">
                            <label className="text-sm text-txt-muted">Provider</label>
                            <Select
                                value={config.kycProvider}
                                onChange={(val: any) => setConfig({ ...config, kycProvider: val })}
                                options={[
                                    { value: "sumsub", label: "Sumsub (Recommended)" },
                                    { value: "onfido", label: "Onfido" },
                                    { value: "manual", label: "Manual Review (Offline)" },
                                ]}
                            />
                            <p className="text-xs text-txt-muted italic mt-1">Changes to the provider may require backend re-configuration of secret keys.</p>
                        </div>
                    </div>
                </div>

                {/* Payment Configuration Section */}
                <div className="space-y-6">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded bg-card flex items-center justify-center border border-border-subtle">
                            <CreditCard className="w-5 h-5 text-accent-base" />
                        </div>
                        <h3 className="text-lg font-medium text-white">Payment & Banking Details</h3>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-surface/30 p-6 rounded-2xl border border-border-subtle">
                        <div className="space-y-2">
                            <label className="text-sm text-txt-muted">Account Name</label>
                            <Input
                                value={config.paymentConfig?.accountName || ""}
                                onChange={(e) => setConfig({
                                    ...config,
                                    paymentConfig: { ...config.paymentConfig, accountName: e.target.value }
                                })}
                                placeholder="Your Company Custody Account"
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm text-txt-muted">IBAN / Account Number</label>
                            <Input
                                value={config.paymentConfig?.iban || ""}
                                onChange={(e) => setConfig({
                                    ...config,
                                    paymentConfig: { ...config.paymentConfig, iban: e.target.value }
                                })}
                                placeholder="GB00 0000 0000..."
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm text-txt-muted">Bank Name</label>
                            <Input
                                value={config.paymentConfig?.bankName || ""}
                                onChange={(e) => setConfig({
                                    ...config,
                                    paymentConfig: { ...config.paymentConfig, bankName: e.target.value }
                                })}
                                placeholder="National Westminster Bank"
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm text-txt-muted">SWIFT / BIC</label>
                            <Input
                                value={config.paymentConfig?.swift || ""}
                                onChange={(e) => setConfig({
                                    ...config,
                                    paymentConfig: { ...config.paymentConfig, swift: e.target.value }
                                })}
                                placeholder="NWBKGB2L"
                            />
                        </div>
                        <div className="md:col-span-2 space-y-2">
                            <label className="text-sm text-txt-muted">Internal Note (Instructions)</label>
                            <textarea
                                className="w-full min-h-[80px] rounded-[12px] border border-border-subtle bg-surface/50 p-3 text-sm text-white placeholder:text-txt-muted focus:outline-none focus:border-accent-base transition-colors"
                                value={config.paymentConfig?.note || ""}
                                onChange={(e) => setConfig({
                                    ...config,
                                    paymentConfig: { ...config.paymentConfig, note: e.target.value }
                                })}
                                placeholder="Add payment instructions shown to investors..."
                            />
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
