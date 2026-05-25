"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { updateAdminBranding, uploadAdminLogo } from "@/lib/api/admin";
import type { BrandingConfig } from "@/types/admin";
import type { BrandingFormProps } from "@/types/components";
import { Upload, Check, Loader2, Image as ImageIcon, Palette } from "lucide-react";

export function BrandingForm({ initialData }: BrandingFormProps) {
    const [config, setConfig] = useState<BrandingConfig>(initialData);
    const [saving, setSaving] = useState(false);
    const [uploading, setUploading] = useState<string | null>(null);
    const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

    const handleSave = async () => {
        setSaving(true);
        setMessage(null);
        try {
            // Filter out logos from the payload as they are handled by a different endpoint
            const { logoPrimary, logoMonochrome, logoFavicon, ...payload } = config;
            await updateAdminBranding(payload);
            setMessage({ type: "success", text: "Branding settings updated successfully!" });
        } catch (err) {
            setMessage({ type: "error", text: "Failed to update branding settings." });
        } finally {
            setSaving(false);
        }
    };

    const handleLogoUpload = async (file: File, type: "primary" | "monochrome" | "favicon") => {
        setUploading(type);
        setMessage(null);
        try {
            await uploadAdminLogo(file, type);
            // In a real app, the backend might return the new URL. 
            // For now, we'll just indicate success.
            setMessage({ type: "success", text: `${type.charAt(0).toUpperCase() + type.slice(1)} logo uploaded successfully!` });
        } catch (err) {
            setMessage({ type: "error", text: `Failed to upload ${type} logo.` });
        } finally {
            setUploading(null);
        }
    };

    return (
        <div className="space-y-12 max-w-4xl">
            {/* Visual Identity Section */}
            <div className="space-y-6">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded bg-card flex items-center justify-center border border-border-subtle">
                        <Palette className="w-5 h-5 text-accent-base" />
                    </div>
                    <h3 className="text-lg font-medium text-white">Visual Identity</h3>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-surface/30 p-6 rounded-2xl border border-border-subtle">
                    <div className="space-y-4">
                        <div className="space-y-2">
                            <label className="text-sm text-txt-muted">Primary Background</label>
                            <div className="flex gap-2">
                                <div 
                                    className="w-10 h-10 rounded border border-border-subtle shrink-0" 
                                    style={{ backgroundColor: config.bgPrimary }}
                                />
                                <Input 
                                    value={config.bgPrimary || ""} 
                                    onChange={(e) => setConfig({ ...config, bgPrimary: e.target.value })}
                                    placeholder="#0D0F14"
                                />
                            </div>
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm text-txt-muted">Text Primary</label>
                            <div className="flex gap-2">
                                <div 
                                    className="w-10 h-10 rounded border border-border-subtle shrink-0" 
                                    style={{ backgroundColor: config.textPrimary }}
                                />
                                <Input 
                                    value={config.textPrimary || ""} 
                                    onChange={(e) => setConfig({ ...config, textPrimary: e.target.value })}
                                    placeholder="#FFFFFF"
                                />
                            </div>
                        </div>
                    </div>

                    <div className="space-y-4">
                        <div className="space-y-2">
                            <label className="text-sm text-txt-muted">Accent Color</label>
                            <div className="flex gap-2">
                                <div 
                                    className="w-10 h-10 rounded border border-border-subtle shrink-0" 
                                    style={{ backgroundColor: config.accent }}
                                />
                                <Input 
                                    value={config.accent || ""} 
                                    onChange={(e) => setConfig({ ...config, accent: e.target.value })}
                                    placeholder="#4F7BF7"
                                />
                            </div>
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm text-txt-muted">Border Color</label>
                            <div className="flex gap-2">
                                <div 
                                    className="w-10 h-10 rounded border border-border-subtle shrink-0" 
                                    style={{ backgroundColor: config.border }}
                                />
                                <Input 
                                    value={config.border || ""} 
                                    onChange={(e) => setConfig({ ...config, border: e.target.value })}
                                    placeholder="#2A2E3D"
                                />
                            </div>
                        </div>
                    </div>
                    
                    <div className="md:col-span-2 space-y-2">
                        <label className="text-sm text-txt-muted">Font Family (Base)</label>
                        <Input 
                            value={config.fontFamily || ""} 
                            onChange={(e) => setConfig({ ...config, fontFamily: e.target.value })}
                            placeholder="Inter, sans-serif"
                        />
                    </div>
                </div>
            </div>

            {/* Logos & Assets Section */}
            <div className="space-y-6">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded bg-card flex items-center justify-center border border-border-subtle">
                        <ImageIcon className="w-5 h-5 text-success-base" />
                    </div>
                    <h3 className="text-lg font-medium text-white">Logos & Assets</h3>
                </div>
                
                <div className="space-y-4">
                    {[
                        { name: "Primary Logo", key: "primary" as const, current: config.logoPrimary },
                        { name: "Monochrome Logo", key: "monochrome" as const, current: config.logoMonochrome },
                        { name: "Favicon", key: "favicon" as const, current: config.logoFavicon },
                    ].map((logo) => (
                        <div key={logo.key} className="p-4 rounded-xl border border-border-subtle bg-surface/30 flex items-center justify-between gap-4">
                            <div className="flex items-center gap-3">
                                <div className="w-12 h-12 rounded bg-card flex items-center justify-center border border-border-subtle overflow-hidden">
                                    {logo.current ? (
                                        <img src={logo.current} alt={logo.name} className="max-w-full max-h-full object-contain p-1" />
                                    ) : (
                                        <ImageIcon className="w-5 h-5 text-txt-muted" />
                                    )}
                                </div>
                                <div>
                                    <div className="text-sm font-medium text-white">{logo.name}</div>
                                    <div className="text-xs text-txt-muted">PNG, SVG or ICO (max 2MB)</div>
                                </div>
                            </div>
                            <div className="relative">
                                <input 
                                    type="file" 
                                    className="absolute inset-0 opacity-0 cursor-pointer z-10" 
                                    onChange={(e) => {
                                        const file = e.target.files?.[0];
                                        if (file) void handleLogoUpload(file, logo.key);
                                    }}
                                    disabled={!!uploading}
                                />
                                <Button variant="outline" size="sm" className="gap-2" disabled={uploading === logo.key}>
                                    {uploading === logo.key ? (
                                        <Loader2 className="w-4 h-4 animate-spin" />
                                    ) : (
                                        <Upload className="w-4 h-4" />
                                    )}
                                    {uploading === logo.key ? "Uploading..." : "Upload New"}
                                </Button>
                            </div>
                        </div>
                    ))}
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
