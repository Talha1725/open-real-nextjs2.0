"use client";

import { use, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AcknowledgementsSection } from "@/components/dashboard/acknowledgements-section";
import { BackLinkButton } from "@/components/dashboard/back-link-button";
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { StatCard } from "@/components/dashboard/stat-card";
import { FileUploadCard } from "@/components/common/file-upload-card";
import { useAuth } from "@/components/auth/auth-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/toast";
import { createTransferRequest, fetchMyTransfers, inviteBuyerToTransfer } from "@/lib/api/investor-transfers";
import { fetchInvestorHoldingDetail } from "@/lib/api/investor-home";
import { ApiRequestError } from "@/lib/api/auth-get";
import { cn } from "@/lib/utils";
import { instantSupport, rightArrow } from "@/public/assets/Investor-portal/portfolio";
import Image from "next/image";
import type { InvestorHoldingDetailResponse } from "@/types/investor-home";
import type { BuyerTab, ConfirmationsState } from "@/types/transfer-hub";

const BUYER_TABS = [
    { key: "known", label: "Known Buyer" },
    { key: "managed", label: "Issuer-Managed Transfer" },
] as const;

const JURISDICTION_OPTIONS = [
    { value: "US", label: "United States" },
    { value: "UK", label: "United Kingdom" },
    { value: "EU", label: "European Union" },
    { value: "UAE", label: "United Arab Emirates" },
];

const ENTITY_TYPE_OPTIONS = [
    { value: "INDIVIDUAL", label: "Individual" },
    { value: "COMPANY", label: "Company" },
    { value: "TRUST", label: "Trust" },
    { value: "FOUNDATION", label: "Foundation" },
];

const TRANSFER_PROCESS_ITEMS = [
    { title: "Buyer invitation sent", desc: "An email has been sent to the buyer." },
    { title: "Buyer must complete verification", desc: "The buyer will need to verify their identity." },
    { title: "Compliance review begins", desc: "After required documents are available." },
    { title: "Ownership register update", desc: "Register will be updated upon approval." },
    { title: "Transfer completed", desc: "Ownership transfer finalized." },
];

const DEFAULT_CONFIRMATIONS: ConfirmationsState = {
    legalResident: false,
    providedAccurateInfo: false,
    subjectToApprovals: false,
    requestDoesNotCompleteTransfer: false,
};

export default function OwnershipTransferRequestPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = use(params);
    const router = useRouter();
    const { user } = useAuth();
    const { toast } = useToast();

    const [holding, setHolding] = useState<InvestorHoldingDetailResponse | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [buyerTab, setBuyerTab] = useState<BuyerTab>("known");

    const [buyerName, setBuyerName] = useState("");
    const [buyerEmail, setBuyerEmail] = useState("");
    const [buyerType, setBuyerType] = useState("");
    const [buyerJurisdiction, setBuyerJurisdiction] = useState("");
    const [entityType, setEntityType] = useState("");
    const [referenceNote, setReferenceNote] = useState("");

    const [quantity, setQuantity] = useState("");
    const [percentage, setPercentage] = useState("");
    const [effectiveDate, setEffectiveDate] = useState("");
    const [internalReference, setInternalReference] = useState("");
    const [notes, setNotes] = useState("");
    const [selectedFiles, setSelectedFiles] = useState<File[]>([]);

    const [confirmations, setConfirmations] = useState<ConfirmationsState>(DEFAULT_CONFIRMATIONS);
    const [buyerDetailsSaved, setBuyerDetailsSaved] = useState(false);
    const [createdTransferCaseId, setCreatedTransferCaseId] = useState<string | null>(null);

    const draftKey = useMemo(() => `or_transfer_request_draft_${id}`, [id]);

    const persistDraft = () => {
        try {
            if (typeof window === "undefined") return;
            const payload = {
                buyerTab,
                buyerName,
                buyerEmail,
                buyerType,
                buyerJurisdiction,
                entityType,
                referenceNote,
                quantity,
                percentage,
                effectiveDate,
                internalReference,
                notes,
                confirmations,
            };
            localStorage.setItem(draftKey, JSON.stringify(payload));
        } catch {
            // Best-effort only
        }
    };

    const restoreDraft = () => {
        try {
            if (typeof window === "undefined") return;
            const raw = localStorage.getItem(draftKey);
            if (!raw) return;
            const parsed = JSON.parse(raw) as any;
            if (parsed?.buyerTab) setBuyerTab(parsed.buyerTab);
            if (typeof parsed?.buyerName === "string") setBuyerName(parsed.buyerName);
            if (typeof parsed?.buyerEmail === "string") setBuyerEmail(parsed.buyerEmail);
            if (typeof parsed?.buyerType === "string") setBuyerType(parsed.buyerType);
            if (typeof parsed?.buyerJurisdiction === "string") setBuyerJurisdiction(parsed.buyerJurisdiction);
            if (typeof parsed?.entityType === "string") setEntityType(parsed.entityType);
            if (typeof parsed?.referenceNote === "string") setReferenceNote(parsed.referenceNote);
            if (typeof parsed?.quantity === "string") setQuantity(parsed.quantity);
            if (typeof parsed?.percentage === "string") setPercentage(parsed.percentage);
            if (typeof parsed?.effectiveDate === "string") setEffectiveDate(parsed.effectiveDate);
            if (typeof parsed?.internalReference === "string") setInternalReference(parsed.internalReference);
            if (typeof parsed?.notes === "string") setNotes(parsed.notes);
            if (parsed?.confirmations && typeof parsed.confirmations === "object") {
                setConfirmations((prev) => ({ ...prev, ...parsed.confirmations }));
            }
        } catch {
            // Ignore corrupt drafts
        }
    };

    useEffect(() => {
        let isMounted = true;
        void (async () => {
            try {
                setIsLoading(true);
                const detail = await fetchInvestorHoldingDetail(id);
                if (!isMounted) return;
                setHolding(detail);
                restoreDraft();
            } catch (loadError) {
                console.error("Failed to load holding for transfer request:", loadError);
                if (!isMounted) return;
                setError("Unable to load holding details right now.");
            } finally {
                if (isMounted) {
                    setIsLoading(false);
                }
            }
        })();
        return () => {
            isMounted = false;
        };
    }, [id]);

    const parsedUnits = useMemo(() => {
        if (!holding) return 0;
        const asNumber = Number(holding.units);
        return Number.isFinite(asNumber) ? asNumber : 0;
    }, [holding]);

    const holdingStats = useMemo(
        () =>
            !holding
                ? []
                : [
                    { title: "Asset Name", value: holding.opportunity.title },
                    { title: "SPV / Issuer", value: holding.investmentRequest?.referenceNumber || "N/A" },
                    { title: "Total Held", value: `${parsedUnits.toLocaleString()} Units` },
                    { title: "Transferable", value: `${parsedUnits.toLocaleString()} Units` },
                    { title: "Holder", value: user?.fullName || "Investor" },
                    { title: "Holding ID", value: holding.id },
                ],
        [holding, parsedUnits, user?.fullName]
    );

    const defaultProposedPrice = useMemo(() => {
        if (!holding) return 1;
        const amount = Number(holding.investmentRequest?.amount ?? 0);
        if (!Number.isFinite(amount) || amount <= 0 || parsedUnits <= 0) return 1;
        return Number((amount / parsedUnits).toFixed(2));
    }, [holding, parsedUnits]);

    const isIssuerManagedTransfer = buyerTab === "managed";
    const allConfirmationsChecked = Object.values(confirmations).every(Boolean);

    useEffect(() => {
        if (isIssuerManagedTransfer && selectedFiles.length > 0) {
            setSelectedFiles([]);
        }
    }, [isIssuerManagedTransfer, selectedFiles.length]);

    const handleToggleConfirmation = (key: keyof ConfirmationsState) => {
        setConfirmations((prev) => ({ ...prev, [key]: !prev[key] }));
    };

    const handleSaveDraft = () => {
        persistDraft();
        toast({
            variant: "info",
            title: "Draft saved",
            description: "Your transfer request draft has been saved locally.",
        });
    };

    const handleSendInvite = async () => {
        if (!holding) return;
        if (!buyerEmail.trim()) {
            toast({ variant: "warning", title: "Buyer email required", description: "Please provide buyer email." });
            return;
        }
        if (!entityType) {
            toast({ variant: "warning", title: "Entity type required", description: "Please select buyer entity type." });
            return;
        }
        if (!buyerJurisdiction) {
            toast({ variant: "warning", title: "Jurisdiction required", description: "Please select buyer jurisdiction." });
            return;
        }
        // Need a transfer case id to attach the invite to.
        // If the case isn't created yet, we create it first using the same validations as submit.
        let transferCaseId = createdTransferCaseId;
        try {
            if (!transferCaseId) {
                if (!effectiveDate) {
                    toast({ variant: "warning", title: "Effective date required", description: "Please choose requested effective date." });
                    return;
                }
                if (!allConfirmationsChecked) {
                    toast({
                        variant: "warning",
                        title: "Confirm declarations",
                        description: "Please confirm all declarations before sending an invite.",
                    });
                    return;
                }
                const qty = validateAndGetQuantity();
                if (qty === null) return;

                setIsSubmitting(true);
                const created = await createTransferRequest({
                    holdingId: holding.id,
                    quantity: qty,
                    proposedPrice: defaultProposedPrice,
                    currency: holding.opportunity.currency || "USD",
                });
                transferCaseId = created.id;
                setCreatedTransferCaseId(created.id);
            }

            await inviteBuyerToTransfer(transferCaseId, { email: buyerEmail.trim().toLowerCase() });
            setBuyerDetailsSaved(true);
            persistDraft();
            toast({
                variant: "success",
                title: "Invitation sent",
                description: "Buyer invitation has been sent successfully.",
            });
        } catch (e) {
            if (e instanceof ApiRequestError) {
                const failedRule = e.payload?.failedRules?.find((r) => r?.rule === "noActiveTransfer");
                const reason = String(failedRule?.reason ?? e.message ?? "");
                const match = reason.match(/\(([^)]+)\)\s*$/);
                const existingRef = match?.[1];

                // If a transfer already exists, reuse it instead of creating another.
                if (existingRef) {
                    try {
                        const transfersRes = await fetchMyTransfers({ limit: 100 });
                        const existing = transfersRes.data.find((t) => t.reference === existingRef);
                        if (existing) {
                            setCreatedTransferCaseId(existing.id);
                            await inviteBuyerToTransfer(existing.id, { email: buyerEmail.trim().toLowerCase() });
                            setBuyerDetailsSaved(true);
                            persistDraft();
                            toast({
                                variant: "success",
                                title: "Invitation sent",
                                description: "Buyer invitation has been sent successfully.",
                            });
                            return;
                        }
                    } catch {
                        // Fall through to generic message
                    }

                    toast({
                        variant: "warning",
                        title: "Active transfer already exists",
                        description: `Open transfer ${existingRef} in Transfer Hub and send invite from there.`,
                    });
                    return;
                }
            }

            // Backend enforces KYC_READY gate; surface a clear message without breaking flow.
            const message =
                e instanceof ApiRequestError
                    ? e.payload?.reasons?.[0] ?? e.message
                    : e instanceof Error
                        ? e.message
                        : "Unable to send invite right now. Please try again.";
            toast({
                variant: "warning",
                title: "Invite not available yet",
                description: message,
            });
        } finally {
            setIsSubmitting(false);
        }
    };

    const validateAndGetQuantity = (): number | null => {
        const qty = Number(quantity.replace(/,/g, "").trim());
        if (!Number.isFinite(qty) || qty <= 0) {
            toast({ variant: "warning", title: "Invalid quantity", description: "Enter a valid quantity greater than zero." });
            return null;
        }
        if (parsedUnits > 0 && qty > parsedUnits) {
            toast({
                variant: "warning",
                title: "Quantity exceeds holdings",
                description: `You can transfer up to ${parsedUnits.toLocaleString()} units.`,
            });
            return null;
        }
        return qty;
    };

    const handleSubmit = async () => {
        if (!holding) return;
        if (!buyerEmail.trim()) {
            toast({ variant: "warning", title: "Buyer email required", description: "Please provide buyer email." });
            return;
        }
        if (!entityType) {
            toast({ variant: "warning", title: "Entity type required", description: "Please select buyer entity type." });
            return;
        }
        if (!buyerJurisdiction) {
            toast({ variant: "warning", title: "Jurisdiction required", description: "Please select buyer jurisdiction." });
            return;
        }
        if (!effectiveDate) {
            toast({ variant: "warning", title: "Effective date required", description: "Please choose requested effective date." });
            return;
        }
        if (!allConfirmationsChecked) {
            toast({
                variant: "warning",
                title: "Confirm declarations",
                description: "Please confirm all declarations before submitting.",
            });
            return;
        }

        const qty = validateAndGetQuantity();
        if (qty === null) return;

        try {
            setIsSubmitting(true);

            const created = await createTransferRequest({
                holdingId: holding.id,
                quantity: qty,
                proposedPrice: defaultProposedPrice,
                currency: holding.opportunity.currency || "USD",
            });

            toast({
                variant: "success",
                title: "Transfer request submitted",
                description: "Your ownership transfer request has been created.",
            });

            // Not silently discard buyer details: best-effort invite call.
            // Backend may block invite until status becomes KYC_READY; we surface a clear message.
            try {
                const email = buyerEmail.trim().toLowerCase();
                const messageParts = [
                    buyerName.trim() ? `Name: ${buyerName.trim()}` : null,
                    entityType ? `Entity: ${entityType}` : null,
                    buyerJurisdiction ? `Jurisdiction: ${buyerJurisdiction}` : null,
                    referenceNote.trim() ? `Note: ${referenceNote.trim()}` : null,
                ].filter(Boolean);
                await inviteBuyerToTransfer(created.id, {
                    email,
                    message: messageParts.length ? messageParts.join(" • ") : undefined,
                });
                toast({
                    variant: "success",
                    title: "Invitation sent",
                    description: "Buyer invitation has been sent successfully.",
                });
            } catch (e) {
                toast({
                    variant: "info",
                    title: "Invite will be available later",
                    description: "This transfer must reach KYC-ready before the invite can be sent. You can send it from Transfer Hub once available.",
                });
            }

            persistDraft();
            router.push(`/portfolio/${id}/request-transfer/${created.id}/created`);
        } catch (submitError) {
            console.error("Failed to submit transfer request:", submitError);
            const description = submitError instanceof ApiRequestError
                ? submitError.payload?.reasons?.[0] ?? submitError.message
                : "Unable to submit transfer request. Please try again.";
            toast({
                variant: "error",
                title: "Submission failed",
                description,
            });
        } finally {
            setIsSubmitting(false);
        }
    };

    if (isLoading) {
        return (
            <DashboardLayout>
                <div className="px-4 md:px-8 pt-6 md:pt-10 w-full flex items-center justify-center min-h-[50vh]">
                    <p className="text-sm text-txt-muted text-center animate-pulse">Loading transfer request screen...</p>
                </div>
            </DashboardLayout>
        );
    }

    if (!holding || error) {
        return (
            <DashboardLayout>
                <div className="px-4 md:px-8 pt-6 md:pt-10 w-full">
                    <BackLinkButton href={`/portfolio/${id}`} label="Back to Holding Details" />
                    <div className="mt-6 rounded-xl border border-border-subtle bg-card/30 p-6 flex flex-col items-center justify-center min-h-[30vh]">
                        <p className="text-sm text-error-base bg-error-base/10 px-4 py-2 rounded-lg">{error || "Holding not found."}</p>
                    </div>
                </div>
            </DashboardLayout>
        );
    }

    return (
        <DashboardLayout>
            <div className="px-4 md:px-8 pt-4 md:pt-8 pb-12 w-full">
                <BackLinkButton href={`/portfolio/${id}`} label="Back to Holding Details" />

                <div className="mt-5">
                    <h1 className="text-[32px] leading-tight font-bold text-white mb-1.5">Ownership Transfer Request</h1>
                    <p className="text-[11px] text-txt-muted max-w-[760px]">
                        Submit a transfer request for this holding. OpenReal facilitates verification, documentation, and register update only.
                    </p>
                </div>

                <div className="mt-7 grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_320px] gap-5 xl:gap-5">
                    <div className="flex flex-col gap-4">
                        <section className="rounded-xl border border-border-subtle bg-card/30 px-4 py-4 md:px-5 md:py-5">
                            <h2 className="text-sm font-semibold text-white mb-4">Distribution History</h2>
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                                {holdingStats.map((stat, idx) => (
                                    <StatCard
                                        key={idx}
                                        title={stat.title}
                                        value={stat.value}
                                        titleClassName="text-[9px] font-medium uppercase tracking-[0.04em] text-txt-secondary leading-4"
                                        valueClassName="text-sm md:text-base font-semibold text-white tracking-normal"
                                        cardClassName="border-border-subtle bg-card/40 hover:border-white/20 rounded-lg"
                                        contentClassName="p-3 gap-2"
                                    />
                                ))}
                            </div>
                        </section>

                        <section className="rounded-xl border border-border-subtle bg-card/30 px-4 py-4 md:px-5 md:py-5">
                            <div className="flex items-start justify-between gap-4 mb-4">
                                <h2 className="text-sm font-semibold text-white">Buyer Details</h2>
                                <Tabs defaultValue={buyerTab} onValueChange={(v) => setBuyerTab(v as BuyerTab)} className="w-full">
                                    <TabsList className="ml-auto bg-card/40 border border-border-subtle p-1 h-auto flex flex-wrap max-w-max rounded-md">
                                        {BUYER_TABS.map((tab) => (
                                            <TabsTrigger
                                                key={tab.key}
                                                value={tab.key}
                                                className={cn(
                                                    "px-3 py-1.5 text-[11px] font-medium transition-all rounded-[6px] cursor-pointer",
                                                    "text-txt-secondary hover:text-white border-transparent",
                                                    "data-[state=active]:bg-primary-base/20 data-[state=active]:text-white data-[state=active]:border-primary-base/40"
                                                )}
                                            >
                                                {tab.label}
                                            </TabsTrigger>
                                        ))}
                                    </TabsList>
                                </Tabs>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-3 gap-y-3">
                                <Input label="Buyer Full Name*" placeholder="Type here" value={buyerName} onChange={(e) => setBuyerName(e.target.value)} required className="h-10 rounded-lg text-[12px]" />
                                <Input label="Buyer Email*" type="email" placeholder="Type here" value={buyerEmail} onChange={(e) => setBuyerEmail(e.target.value)} required className="h-10 rounded-lg text-[12px]" />
                                <Select label="Buyer Jurisdiction*" placeholder="Select" options={JURISDICTION_OPTIONS} value={buyerJurisdiction} onChange={setBuyerJurisdiction} required className="h-10 rounded-lg text-[12px]" />
                                <Select label="Entity Type*" placeholder="Select" options={ENTITY_TYPE_OPTIONS} value={entityType} onChange={setEntityType} required className="h-10 rounded-lg text-[12px]" />
                                <div className="md:col-span-2">
                                    <Input label="Reference Note (Optional)" placeholder="Type here" value={referenceNote} onChange={(e) => setReferenceNote(e.target.value)} className="h-10 rounded-lg text-[12px]" />
                                </div>
                                <div className="md:col-span-2">
                                    <Input label="Type" placeholder="Type here" value={buyerType} onChange={(e) => setBuyerType(e.target.value)} className="h-10 rounded-lg text-[12px]" />
                                </div>
                            </div>

                            <div className="mt-4">
                                <Button
                                    type="button"
                                    size="sm"
                                    onClick={handleSendInvite}
                                    loading={isSubmitting}
                                    className="h-8 rounded-md px-4 text-[11px] font-semibold"
                                >
                                    Send Invite
                                </Button>
                                {buyerDetailsSaved ? (
                                    <p className="mt-2 text-[10px] text-txt-muted">Buyer details saved.</p>
                                ) : null}
                            </div>
                        </section>

                        <section className="rounded-xl border border-border-subtle bg-card/30 px-4 py-4 md:px-5 md:py-5">
                            <div className="mb-4 border-b border-border-subtle pb-4">
                                <h2 className="text-sm font-semibold text-white">Transfer Details</h2>
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-3 gap-y-3">
                                <Input label="Quantity / Units to Transfer*" placeholder="Type here" value={quantity} onChange={(e) => setQuantity(e.target.value)} required className="h-10 rounded-lg text-[12px]" />
                                <Input label="Percentage (Optional)" placeholder="Type here" value={percentage} onChange={(e) => setPercentage(e.target.value)} className="h-10 rounded-lg text-[12px]" />
                                <Input label="Effective Date Requested*" type="date" value={effectiveDate} onChange={(e) => setEffectiveDate(e.target.value)} required className="h-10 rounded-lg text-[12px]" />
                                <Input label="Internal Reference (Optional)" placeholder="Type here" value={internalReference} onChange={(e) => setInternalReference(e.target.value)} className="h-10 rounded-lg text-[12px]" />
                                <div className="md:col-span-2">
                                    <Input label="Notes (Optional)" placeholder="Type here" value={notes} onChange={(e) => setNotes(e.target.value)} className="h-10 rounded-lg text-[12px]" />
                                </div>
                            </div>
                        </section>

                        {!isIssuerManagedTransfer ? (
                            <section className="rounded-xl border border-transparent bg-transparent">
                                <div className="px-1 pb-3">
                                    <h2 className="text-[11px] font-semibold text-white">Documents*</h2>
                                    <p className="text-[10px] text-txt-muted mt-1">Upload the signed transfer agreement and any supporting documents.</p>
                                </div>
                                <FileUploadCard
                                    title="Upload documents"
                                    helperText="Drag & Drop your file or"
                                    browseText="Browse files"
                                    accept=".pdf,.png,.jpg,.jpeg"
                                    multiple
                                    onFilesSelected={(files) => setSelectedFiles(Array.from(files))}
                                    className="rounded-lg py-8"
                                    iconClassName="w-5 h-5"
                                    contentClassName="space-y-2"
                                />
                                {selectedFiles.length > 0 ? <p className="text-[11px] text-txt-muted mt-2 px-1">{selectedFiles.length} file(s) selected</p> : null}
                            </section>
                        ) : null}

                        <section className="rounded-xl bg-transparent pt-1">
                            <AcknowledgementsSection
                                title="Confirmations & Declarations"
                                items={[
                                    { id: "legalResident", label: "I confirm the buyer was identified independently", checked: confirmations.legalResident, },
                                    { id: "providedAccurateInfo", label: "I confirm the information provided is accurate", checked: confirmations.providedAccurateInfo, },
                                    { id: "subjectToApprovals", label: "I understand the transfer is subject to verification, approvals, and register update", checked: confirmations.subjectToApprovals, },
                                    { id: "requestDoesNotCompleteTransfer", label: "I understand submission of this request does not complete the transfer", checked: confirmations.requestDoesNotCompleteTransfer, },
                                ]}
                                onToggle={(key) => handleToggleConfirmation(key as keyof ConfirmationsState)}
                                className="gap-3"
                                itemClassName="text-[11px] text-txt-secondary leading-5"
                            />
                        </section>

                        <div className="flex flex-wrap items-center gap-2 mt-1">
                            <Button type="button" onClick={handleSubmit} loading={isSubmitting} className="h-9 min-w-[156px] rounded-md px-4 text-[11px] font-semibold">
                                Submit Transfer Request
                            </Button>
                            <Button type="button" variant="outline" onClick={handleSaveDraft} className="h-9 rounded-md px-4 text-[11px]">
                                Save Draft
                            </Button>
                        </div>
                    </div>

                    <div className="flex flex-col gap-4">
                        <section className="rounded-xl border border-border-subtle bg-card/30 px-4 py-4 md:px-5 md:py-5">
                            <h2 className="text-sm font-semibold text-white mb-4">Transfer Process</h2>
                            <div className="space-y-3">
                                {TRANSFER_PROCESS_ITEMS.map((item, index) => (
                                    <div key={item.title} className="flex items-start gap-3">
                                        <span className="inline-flex shrink-0 w-5 h-5 items-center justify-center rounded-full border border-white/20 bg-white/5 text-[10px] font-semibold text-white">
                                            {index + 1}
                                        </span>
                                        <div className="pt-0.5">
                                            <p className="text-[11px] font-semibold text-white leading-tight mb-1">{item.title}</p>
                                            <p className="text-[10px] text-txt-muted leading-[1.45]">{item.desc}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </section>

                        <section className="rounded-xl border border-border-subtle bg-card/30 px-4 py-4 md:px-5 md:py-5">
                            <p className="text-[10px] leading-[1.6] text-txt-muted">
                                OpenReal does not match buyers and sellers and does not execute trades. Ownership transfer completes only after required verification, approvals, and formal register update.
                            </p>
                        </section>

                        <section className="rounded-xl border border-border-subtle bg-card/30 px-4 py-4 md:px-5 md:py-5">
                            <div className="flex items-start gap-3">
                                <Image src={instantSupport} alt="Support" width={36} height={36} className="w-9 h-9 object-contain shrink-0" />
                                <div className="min-w-0 flex-1">
                                    <h3 className="text-sm font-semibold text-white">Need Help?</h3>
                                    <p className="text-[10px] text-txt-muted mt-1 leading-[1.5]">
                                        Our investor relations team is here to assist you with any questions about this holding.
                                    </p>
                                    <Button asChild className="mt-3 h-8 rounded-md px-3 text-[11px] w-full justify-center">
                                        <Link href="/support">
                                            Speak with our team
                                            <Image src={rightArrow} alt="Arrow right" width={14} height={14} className="w-3.5 h-3.5 ml-1" />
                                        </Link>
                                    </Button>
                                </div>
                            </div>
                        </section>
                    </div>
                </div>
            </div>
        </DashboardLayout>
    );
}
