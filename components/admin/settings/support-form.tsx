"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { updateAdminSupport } from "@/lib/api/admin";
import { supportSettingsSchema } from "@/lib/validations/admin-settings";
import type { SupportConfig } from "@/types/admin";
import { Check, Loader2, Mail, MessageSquare } from "lucide-react";
import type { SupportFormProps } from "@/types/components";

export function SupportForm({ initialData }: SupportFormProps) {
    const [config, setConfig] = useState<SupportConfig>(initialData);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
    const [emailError, setEmailError] = useState<string | undefined>();
    const [phoneError, setPhoneError] = useState<string | undefined>();

    const validateField = (field: "email" | "phone") => {
        const result = supportSettingsSchema.shape[field].safeParse(config[field] ?? "");
        const error = result.success ? undefined : result.error.issues[0]?.message;
        if (field === "email") setEmailError(error);
        if (field === "phone") setPhoneError(error);
        return !error;
    };

    const handleSave = async () => {
        setSaving(true);
        setMessage(null);
        setEmailError(undefined);
        setPhoneError(undefined);

        const result = supportSettingsSchema.safeParse({
            email: config.email ?? "",
            phone: config.phone ?? "",
            chatEnabled: config.chatEnabled,
        });

        if (!result.success) {
            const errors = result.error.format();
            setEmailError(errors.email?._errors[0]);
            setPhoneError(errors.phone?._errors[0]);
            setSaving(false);
            return;
        }

        try {
            await updateAdminSupport({
                ...config,
                email: result.data.email || undefined,
                phone: result.data.phone || undefined,
            });
            setConfig((prev) => ({
                ...prev,
                email: result.data.email,
                phone: result.data.phone,
            }));
            setMessage({ type: "success", text: "Support settings updated successfully!" });
        } catch {
            setMessage({ type: "error", text: "Failed to update support settings." });
        } finally {
            setSaving(false);
        }
    };

    return (
        <div className="space-y-12 max-w-4xl">
            <div className="space-y-6">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded bg-card flex items-center justify-center border border-border-subtle">
                        <Mail className="w-5 h-5 text-accent-base" />
                    </div>
                    <h3 className="text-lg font-medium text-white">Contact Channels</h3>
                </div>

                <div className="space-y-6 bg-surface/30 p-6 rounded-2xl border border-border-subtle">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-2">
                            <label className="text-sm text-txt-muted flex items-center gap-2">
                                Support Email
                            </label>
                            <Input
                                value={config.email || ""}
                                onChange={(e) => setConfig({ ...config, email: e.target.value })}
                                onBlur={() => validateField("email")}
                                placeholder="support@example.com"
                                maxLength={254}
                                error={emailError}
                            />
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm text-txt-muted flex items-center gap-2">
                                Support Phone
                            </label>
                            <Input
                                value={config.phone || ""}
                                onChange={(e) => setConfig({ ...config, phone: e.target.value })}
                                onBlur={() => validateField("phone")}
                                placeholder="+1 234 567 890"
                                inputMode="tel"
                                maxLength={20}
                                error={phoneError}
                            />
                        </div>
                    </div>

                    <div className="flex items-center justify-between p-4 rounded-xl border border-border-subtle bg-card/50">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded bg-card flex items-center justify-center border border-border-subtle">
                                <MessageSquare className="w-5 h-5 text-accent-base" />
                            </div>
                            <div>
                                <div className="text-sm font-medium text-white">Enable Live Chat</div>
                                <div className="text-xs text-txt-muted">Allow users to reach you via the embedded chat widget.</div>
                            </div>
                        </div>
                        <div
                            className={`w-12 h-6 rounded-full cursor-pointer transition-colors relative ${config.chatEnabled ? "bg-accent-base" : "bg-surface"}`}
                            onClick={() => setConfig({ ...config, chatEnabled: !config.chatEnabled })}
                        >
                            <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-all ${config.chatEnabled ? "left-7" : "left-1"}`} />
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
