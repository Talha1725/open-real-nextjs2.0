import { useEffect, useMemo, useState } from "react";
import {
    Dialog,
    DialogContent,
    DialogTitle,
} from "@/components/ui/dialog";
import { X, Search, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { TabGroup } from "@/components/dashboard/tab-group";
import type { SelectBuyerModalProps } from "@/types/components";

export function SelectBuyerModal({ open, onClose, onAssignBuyer, onInviteBuyer }: SelectBuyerModalProps) {
    const [tab, setTab] = useState<string>("known");
    const [knownBuyerId, setKnownBuyerId] = useState("");

    const [inviteEmail, setInviteEmail] = useState("");
    const [inviteMessage, setInviteMessage] = useState("");
    const [inviteExpiresInDays, setInviteExpiresInDays] = useState("14");

    useEffect(() => {
        if (!open) {
            setTab("known");
            setKnownBuyerId("");
            setInviteEmail("");
            setInviteMessage("");
            setInviteExpiresInDays("14");
        }
    }, [open]);

    const expiresDaysNumber = useMemo(() => {
        const n = Number(inviteExpiresInDays);
        return Number.isFinite(n) && n > 0 ? Math.floor(n) : 14;
    }, [inviteExpiresInDays]);

    return (
        <Dialog open={open} onOpenChange={(val) => !val && onClose()}>
            <DialogContent
                aria-describedby={undefined}
                className="p-0 gap-0 sm:max-w-[700px] border-border-subtle bg-card rounded-2xl overflow-hidden [&>button]:hidden shadow-lg"
            >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between p-6 pb-5 border-b border-border-subtle gap-4">
                    <DialogTitle className="text-xl md:text-[22px] font-bold text-foreground tracking-tight">
                        Select User
                    </DialogTitle>

                    <div className="flex items-center gap-3">
                        <TabGroup
                            options={[
                                { label: "Known Buyer", value: "known" },
                                { label: "Issuer-Managed Transfer", value: "managed" },
                            ]}
                            value={tab}
                            onChange={(val) => setTab(val)}
                            className="bg-input-bg border-border-subtle p-1"
                        />
                        <button
                            type="button"
                            onClick={onClose}
                            className="w-10 h-10 shrink-0 flex items-center justify-center bg-input-bg border border-border-subtle hover:bg-white/10 rounded-xl transition-all"
                        >
                            <X className="w-[18px] h-[18px] text-txt-muted" />
                        </button>
                    </div>
                </div>

                <div className="p-6">
                    {tab === "known" ? (
                        <div className="flex flex-col gap-6 min-h-[360px]">
                            <div className="flex flex-col gap-2">
                                <label className="text-[13.5px] font-bold text-foreground tracking-wide">
                                    Select Buyer<span className="text-error-base ml-1">*</span>
                                </label>
                                <div className="relative">
                                    <Input
                                        placeholder="Paste Buyer User ID (uuid)"
                                        value={knownBuyerId}
                                        onChange={(e) => setKnownBuyerId(e.target.value)}
                                        leftIcon={<Search className="w-[18px] h-[18px] text-txt-muted" />}
                                        className="bg-input-bg border-border-subtle hover:border-border-input-hover focus:border-border-focus h-12 text-[14.5px] rounded-[10px] pl-[42px] pr-10 transition-all shadow-inner"
                                    />
                                    <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none">
                                        <ChevronDown className="w-4 h-4 text-txt-muted" />
                                    </div>
                                </div>
                                <p className="text-xs text-txt-muted">
                                    Enter the buyer&apos;s user id, or wire this field to your admin user-picker when available.
                                </p>
                            </div>

                            <div className="mt-auto flex items-center justify-end gap-3 pt-6 border-t border-border-subtle">
                                <Button variant="outline" onClick={onClose} className="h-11 rounded-[10px] px-8 font-bold text-[14px]">
                                    Cancel
                                </Button>
                                <Button
                                    variant="primary"
                                    onClick={() => onAssignBuyer?.(knownBuyerId.trim())}
                                    disabled={!knownBuyerId.trim()}
                                    className="h-11 rounded-[10px] px-10 font-bold text-[14px] disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    Assign
                                </Button>
                            </div>
                        </div>
                    ) : (
                        <div className="flex flex-col gap-6">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-6">
                                <div className="flex flex-col gap-2">
                                    <label className="text-[13.5px] font-bold text-foreground tracking-wide uppercase">
                                        Buyer Email <span className="text-error-base ml-1">*</span>
                                    </label>
                                    <Input
                                        placeholder="buyer@example.com"
                                        value={inviteEmail}
                                        onChange={(e) => setInviteEmail(e.target.value)}
                                        className="bg-input-bg border-border-subtle hover:border-border-input-hover h-11 text-[14.5px] rounded-[10px] transition-all"
                                    />
                                </div>
                                <div className="flex flex-col gap-2">
                                    <label className="text-[13.5px] font-bold text-foreground tracking-wide uppercase">
                                        Expiry (days){" "}
                                        <span className="text-txt-muted italic font-normal ml-1 lowercase">(Optional)</span>
                                    </label>
                                    <Input
                                        type="number"
                                        min={1}
                                        value={inviteExpiresInDays}
                                        onChange={(e) => setInviteExpiresInDays(e.target.value)}
                                        className="bg-input-bg border-border-subtle hover:border-border-input-hover h-11 text-[14.5px] rounded-[10px] transition-all"
                                    />
                                </div>
                            </div>

                            <div className="flex flex-col gap-2 mt-1">
                                <label className="text-[13.5px] font-bold text-foreground tracking-wide uppercase">
                                    Reference Note{" "}
                                    <span className="text-txt-muted italic font-normal ml-1 lowercase">(Optional)</span>
                                </label>
                                <Input
                                    placeholder="Type here"
                                    value={inviteMessage}
                                    onChange={(e) => setInviteMessage(e.target.value)}
                                    className="bg-input-bg border-border-subtle hover:border-border-input-hover h-11 text-[14.5px] rounded-[10px] transition-all"
                                />
                            </div>

                            <div className="flex items-center justify-end gap-3 pt-6 mt-4 border-t border-border-subtle">
                                <Button variant="outline" onClick={onClose} className="h-11 rounded-[10px] px-8 font-bold text-[14px]">
                                    Cancel
                                </Button>
                                <Button
                                    variant="primary"
                                    disabled={!inviteEmail.trim()}
                                    onClick={() =>
                                        onInviteBuyer?.({
                                            email: inviteEmail.trim(),
                                            message: inviteMessage.trim() || undefined,
                                            expiresInDays: expiresDaysNumber,
                                        })
                                    }
                                    className="h-11 rounded-[10px] px-10 font-bold text-[14px] disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    Invite
                                </Button>
                            </div>
                        </div>
                    )}
                </div>
            </DialogContent>
        </Dialog>
    );
}
