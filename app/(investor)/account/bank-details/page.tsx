"use client";

import { FormEvent, useEffect, useState } from "react";
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { AccessDeniedState } from "@/components/dashboard/access-denied-state";
import { PageHeader } from "@/components/dashboard/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { ApiRequestError } from "@/lib/api/auth-get";
import { fetchMyBankDetails, updateMyBankDetails } from "@/lib/api/account";
import type { UpdateBankDetailsPayload } from "@/types/account";

export default function BankDetailsPage() {
    const { toast } = useToast();
    const [form, setForm] = useState<UpdateBankDetailsPayload>({
        accountHolderName: "",
        iban: "",
        accountNumber: "",
        bankName: "",
        swiftBic: "",
        sortCode: "",
        currency: "GBP",
    });
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [permissionDenied, setPermissionDenied] = useState(false);

    useEffect(() => {
        let isMounted = true;
        const load = async () => {
            try {
                const response = await fetchMyBankDetails();
                if (!isMounted) return;
                setForm({
                    accountHolderName: response.accountHolderName ?? "",
                    iban: response.iban ?? "",
                    accountNumber: response.accountNumber ?? "",
                    bankName: response.bankName ?? "",
                    swiftBic: response.swiftBic ?? "",
                    sortCode: response.sortCode ?? "",
                    currency: response.currency ?? "GBP",
                });
            } catch (err) {
                if (!isMounted) return;
                console.error("Failed to load bank details:", err);
                if (err instanceof ApiRequestError && err.status === 403) {
                    setPermissionDenied(true);
                    setError(null);
                } else {
                    setError("Unable to load bank details.");
                }
            } finally {
                if (isMounted) setLoading(false);
            }
        };
        load();
        return () => {
            isMounted = false;
        };
    }, []);

    const onSubmit = async (event: FormEvent) => {
        event.preventDefault();
        setSaving(true);
        setError(null);
        try {
            await updateMyBankDetails(form);
            toast({
                variant: "success",
                title: "Bank details updated",
                description: "Your payout details were saved.",
            });
        } catch (err) {
            console.error("Failed to update bank details:", err);
            if (err instanceof ApiRequestError && err.status === 403) {
                setPermissionDenied(true);
                setError(null);
            } else {
                const description =
                    err instanceof ApiRequestError
                        ? err.message
                        : "Unable to update bank details.";
                setError(description);
                toast({
                    variant: "error",
                    title: "Update failed",
                    description,
                });
            }
        } finally {
            setSaving(false);
        }
    };

    return (
        <DashboardLayout>
            <div className="px-4 md:px-8 pt-4 md:pt-12 w-full flex flex-col min-h-[calc(100vh-64px)]">
                <div className="flex-1 flex flex-col gap-6 md:gap-8 pb-8 md:pb-20 w-full">
                    <PageHeader
                        title="Bank Details"
                        description="Add or update your payment details."
                    />

                    {permissionDenied ? (
                        <AccessDeniedState message="You do not have permission to manage bank details." />
                    ) : (
                    <form
                        onSubmit={onSubmit}
                        className="rounded-2xl border border-border-subtle bg-card/40 p-5 md:p-6 flex flex-col gap-4 max-w-2xl"
                    >
                        {loading ? <p className="text-sm text-txt-muted">Loading existing details...</p> : null}
                        {error ? <p className="text-sm text-error-base">{error}</p> : null}

                        <Input
                            value={form.accountHolderName ?? ""}
                            onChange={(e) => setForm((prev) => ({ ...prev, accountHolderName: e.target.value }))}
                            placeholder="Account holder name"
                        />
                        <Input
                            value={form.iban ?? ""}
                            onChange={(e) => setForm((prev) => ({ ...prev, iban: e.target.value }))}
                            placeholder="IBAN"
                        />
                        <Input
                            value={form.accountNumber ?? ""}
                            onChange={(e) => setForm((prev) => ({ ...prev, accountNumber: e.target.value }))}
                            placeholder="Account number"
                        />
                        <Input
                            value={form.bankName ?? ""}
                            onChange={(e) => setForm((prev) => ({ ...prev, bankName: e.target.value }))}
                            placeholder="Bank name"
                        />
                        <Input
                            value={form.swiftBic ?? ""}
                            onChange={(e) => setForm((prev) => ({ ...prev, swiftBic: e.target.value }))}
                            placeholder="SWIFT / BIC"
                        />
                        <Input
                            value={form.sortCode ?? ""}
                            onChange={(e) => setForm((prev) => ({ ...prev, sortCode: e.target.value }))}
                            placeholder="Sort code"
                        />
                        <Input
                            value={form.currency ?? "GBP"}
                            onChange={(e) => setForm((prev) => ({ ...prev, currency: e.target.value.toUpperCase() }))}
                            placeholder="Currency (ISO, e.g. GBP)"
                        />

                        <div>
                            <Button type="submit" disabled={saving || loading}>
                                {saving ? "Saving..." : "Save Bank Details"}
                            </Button>
                        </div>
                    </form>
                    )}
                </div>
            </div>
        </DashboardLayout>
    );
}
