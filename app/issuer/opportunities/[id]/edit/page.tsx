"use client";

import Link from "next/link";
import Image from "next/image";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { type CreateOpportunityPayload } from "@/types/issuer";
import { useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, Eye, Plus, Trash2 } from "lucide-react";
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { FileUploadCard } from "@/components/common/file-upload-card";
import { DocumentPreviewModal } from "@/components/common/document-preview-modal";
import { OpportunityTextareaField } from "@/components/issuer/opportunity-textarea-field";
import { OpportunityDocumentUploadField } from "@/components/issuer/opportunity-document-upload-field";
import {
  OPPORTUNITY_ASSET_CLASS_OPTIONS,
  OPPORTUNITY_COUNTRY_OPTIONS,
  OPPORTUNITY_CURRENCY_OPTIONS,
  OPPORTUNITY_DOCUMENT_FIELDS,
} from "@/lib/constants/issuer-opportunity-form";
import { useToast } from "@/components/ui/toast";
import {
  deleteOpportunityDocument,
  fetchIssuerOpportunityDetail,
  updateOpportunity,
  uploadOpportunityDocument,
  uploadOpportunityHeroImage,
} from "@/lib/api/issuer";
import { ApiError } from "@/lib/api/auth";
import {
  ASSET_CLASS_API_MAP,
  REGION_API_MAP,
  DOCUMENT_CATEGORY_BY_KEY,
  ALLOWED_DOCUMENT_MIME_TYPES,
  ALLOWED_DOCUMENT_EXTENSIONS,
  MAX_DOCUMENT_FILE_SIZE_BYTES,
  ALLOWED_HERO_IMAGE_MIME_TYPES,
  ALLOWED_HERO_IMAGE_EXTENSIONS,
  HERO_IMAGE_FORMAT_HINT,
} from "@/lib/constants/issuer";
import {
  editOpportunitySchema,
  type EditOpportunityFormValues,
} from "@/lib/validations/issuer";
import { cn } from "@/lib/utils";
import { resolveOpportunityImageSrc } from "@/lib/utils/media";

const UPLOAD_RETRY_LIMIT = 3;
const UPLOAD_RETRY_DELAY_MS = 800;
const INTER_UPLOAD_DELAY_MS = 250;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const EDITABLE_STATUSES = new Set(["DRAFT", "REJECTED"]);

type ExistingDocumentPreview = {
  fieldKey: string;
  id: string;
  fileName: string;
  category: string;
};

const DOCUMENT_KEY_BY_CATEGORY = Object.entries(
  DOCUMENT_CATEGORY_BY_KEY,
).reduce<Record<string, string>>((acc, [key, category]) => {
  if (!acc[category]) {
    acc[category] = key;
  }
  return acc;
}, {});

export default function NewOpportunityPage() {
  const { toast } = useToast();
  const params = useParams<{ id: string }>();
  const editOpportunityId = params?.id;
  const router = useRouter();
  const [documents, setDocuments] = useState<Record<string, File | null>>({});
  const [heroImage, setHeroImage] = useState<File | null>(null);
  const [heroImageError, setHeroImageError] = useState<string | null>(null);
  const [documentErrors, setDocumentErrors] = useState<
    Record<string, string | null>
  >({});
  const [isPrefillLoading, setIsPrefillLoading] = useState(true);
  const [existingHeroImageUrl, setExistingHeroImageUrl] = useState<
    string | null
  >(null);
  const [existingDocuments, setExistingDocuments] = useState<
    Record<string, ExistingDocumentPreview>
  >({});
  const [selectedExistingDocument, setSelectedExistingDocument] = useState<
    ExistingDocumentPreview | undefined
  >(undefined);
  const [isDocumentPreviewOpen, setIsDocumentPreviewOpen] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    control,
    reset,
    formState: { isSubmitting, errors },
  } = useForm<EditOpportunityFormValues>({
    resolver: zodResolver(editOpportunitySchema),
    defaultValues: {
      title: "",
      assetClass: "",
      country: "",
      currency: "",
      summary: "",
      investmentThesis: "",
      whatInvestorsAreBuying: "",
      risks: "",
      feesAndConflicts: "",
      faq: [],
    },
  });

  const {
    fields: faqFields,
    append: appendFaq,
    remove: removeFaq,
  } = useFieldArray({
    control,
    name: "faq",
  });

  const assetClassValue = watch("assetClass");
  const countryValue = watch("country");
  const currencyValue = watch("currency");

  const handlePreviewExistingDocument = (document: ExistingDocumentPreview) => {
    setSelectedExistingDocument(document);
    setIsDocumentPreviewOpen(true);
  };

  const handleDocumentFilesChange = (key: string, files: FileList) => {
    const [file] = Array.from(files);
    if (!file) return;

    if (existingDocuments[key]) {
      toast({
        variant: "warning",
        title: "Delete existing document first",
        description:
          "Please delete the current document before uploading a new one.",
      });
      return;
    }

    if (file.size > MAX_DOCUMENT_FILE_SIZE_BYTES) {
      toast({
        variant: "warning",
        title: "File too large",
        description: "Document must be 10MB or smaller.",
      });
      return;
    }

    const mimeAllowed = ALLOWED_DOCUMENT_MIME_TYPES.includes(file.type);
    const ext = file.name.slice(file.name.lastIndexOf(".")).toLowerCase();
    const extAllowed = ALLOWED_DOCUMENT_EXTENSIONS.includes(ext);

    if (!mimeAllowed && !extAllowed) {
      toast({
        variant: "warning",
        title: "Invalid file type",
        description: "File type not allowed. Accepted: PDF, PNG, JPG, JPEG.",
      });
      return;
    }

    setDocuments((prev) => ({
      ...prev,
      [key]: file,
    }));
    setDocumentErrors((prev) => ({ ...prev, [key]: null }));
  };

  const handleDeleteExistingDocument = async (
    document: ExistingDocumentPreview,
  ) => {
    if (!editOpportunityId || editOpportunityId === "undefined") {
      return;
    }

    try {
      await deleteOpportunityDocument(editOpportunityId, document.id);
      setExistingDocuments((prev) => {
        const next = { ...prev };
        delete next[document.fieldKey];
        return next;
      });
      toast({
        variant: "success",
        title: "Document deleted",
        description: "You can now upload a replacement document.",
      });
    } catch (error) {
      let message = "Failed to delete document.";
      if (error instanceof ApiError) {
        message = error.message;
      }
      toast({
        variant: "error",
        title: "Delete failed",
        description: message,
      });
    }
  };

  useEffect(() => {
    let isMounted = true;

    if (!editOpportunityId || editOpportunityId === "undefined") {
      setIsPrefillLoading(false);
      return () => {
        isMounted = false;
      };
    }

    const loadOpportunity = async () => {
      try {
        setIsPrefillLoading(true);
        const api = await fetchIssuerOpportunityDetail(editOpportunityId);
        if (!isMounted) return;

        if (!EDITABLE_STATUSES.has((api.status ?? "").toUpperCase())) {
          toast({
            variant: "warning",
            title: "Editing not allowed",
            description: "Only Draft or Rejected opportunities can be edited.",
          });
          router.replace(`/issuer/opportunities/${editOpportunityId}`);
          return;
        }

        const assetClassFormValue =
          Object.entries(ASSET_CLASS_API_MAP).find(
            ([, apiValue]) => apiValue === api.assetClass,
          )?.[0] ?? "";

        const preferredCountryByRegion: Record<string, string> = {
          NORTH_AMERICA: "us",
          EUROPE: "eu",
          MIDDLE_EAST: "uae",
        };

        const countryFormValue =
          preferredCountryByRegion[api.region] ??
          Object.entries(REGION_API_MAP).find(
            ([, apiValue]) => apiValue === api.region,
          )?.[0] ??
          "";

        reset({
          title: api.title ?? "",
          assetClass: assetClassFormValue,
          country: countryFormValue,
          currency: api.currency ?? "",
          summary: api.summary ?? "",
          investmentThesis: api.investmentThesis ?? "",
          whatInvestorsAreBuying: api.whatYouAreBuying ?? "",
          risks: api.risks ?? "",
          feesAndConflicts: api.feesAndConflicts ?? "",
          minimumAmount: Number(api.minimumAmount) || 0,
          maximumAmount: Number(api.maximumAmount) || 0,
          faq:
            api.faq?.map((item) => ({
              question: item.question ?? "",
              answer: item.answer ?? "",
            })) ?? [],
        });

        setExistingHeroImageUrl(resolveOpportunityImageSrc(api.heroImageUrl, null));

        const nextExistingDocs: Record<string, ExistingDocumentPreview> = {};
        api.documents.forEach((document) => {
          const key = DOCUMENT_KEY_BY_CATEGORY[document.category];
          if (!key || nextExistingDocs[key]) return;

          nextExistingDocs[key] = {
            fieldKey: key,
            id: document.id,
            fileName: document.fileName,
            category: document.category,
          };
        });
        setExistingDocuments(nextExistingDocs);
      } catch (error) {
        if (!isMounted) return;
        let message = "Failed to load opportunity data.";
        if (error instanceof ApiError) {
          message = error.message;
        }
        toast({
          variant: "error",
          title: "Load failed",
          description: message,
        });
      } finally {
        if (isMounted) {
          setIsPrefillLoading(false);
        }
      }
    };

    loadOpportunity();

    return () => {
      isMounted = false;
    };
  }, [editOpportunityId, reset, router, toast]);

  const handleHeroImageChange = (files: FileList) => {
    const [file] = Array.from(files);
    if (!file) return;

    const mimeAllowed = ALLOWED_HERO_IMAGE_MIME_TYPES.includes(file.type);
    const ext = file.name.slice(file.name.lastIndexOf(".")).toLowerCase();
    const extAllowed = ALLOWED_HERO_IMAGE_EXTENSIONS.includes(ext);

    if (!mimeAllowed && !extAllowed) {
      toast({
        variant: "warning",
        title: "Invalid image type",
        description: "Image type not allowed. Accepted: PNG, JPG, JPEG, WEBP.",
      });
      return;
    }

    setHeroImage(file);
    setHeroImageError(null);
  };

  const createOrUpdateDraft = async (values: EditOpportunityFormValues) => {
    if (!editOpportunityId || editOpportunityId === "undefined") {
      throw new Error("Opportunity ID is missing.");
    }

    const assetClassApi = ASSET_CLASS_API_MAP[values.assetClass];
    const regionApi = REGION_API_MAP[values.country];

    const payload: Partial<CreateOpportunityPayload> = {
      title: values.title,
      summary: values.summary || undefined,
      investmentThesis: values.investmentThesis || undefined,
      whatYouAreBuying: values.whatInvestorsAreBuying || undefined,
      risks: values.risks || undefined,
      feesAndConflicts: values.feesAndConflicts || undefined,
      faq: values.faq?.length > 0 ? values.faq : undefined,
      assetClass: assetClassApi || undefined,
      region: regionApi || undefined,
      minimumAmount: Number.isNaN(values.minimumAmount) ? undefined : values.minimumAmount,
      maximumAmount: Number.isNaN(values.maximumAmount) ? undefined : values.maximumAmount,
      currency: values.currency || undefined,
    };

    await updateOpportunity(editOpportunityId, payload as CreateOpportunityPayload);
    const opportunityId = editOpportunityId;

    const uploadWithRateLimitRetry = async (
      uploadTask: () => Promise<void>,
    ) => {
      for (let attempt = 0; attempt < UPLOAD_RETRY_LIMIT; attempt += 1) {
        try {
          await uploadTask();
          return;
        } catch (error) {
          const isRateLimited =
            error instanceof ApiError && error.status === 429;
          const isLastAttempt = attempt === UPLOAD_RETRY_LIMIT - 1;

          if (!isRateLimited || isLastAttempt) {
            throw error;
          }

          await sleep(UPLOAD_RETRY_DELAY_MS * (attempt + 1));
        }
      }
    };
    if (heroImage) {
      await uploadWithRateLimitRetry(() =>
        uploadOpportunityHeroImage(opportunityId, heroImage),
      );
      await sleep(INTER_UPLOAD_DELAY_MS);
    }

    for (const [key, file] of Object.entries(documents)) {
      if (!file) continue;
      const category = DOCUMENT_CATEGORY_BY_KEY[key];
      if (!category) continue;

      await uploadWithRateLimitRetry(() =>
        uploadOpportunityDocument(opportunityId, file, category),
      );
      await sleep(INTER_UPLOAD_DELAY_MS);
    }

    return opportunityId;
  };

  const onSubmit = async (values: EditOpportunityFormValues) => {
    try {
      if (!heroImage && !existingHeroImageUrl) {
        setHeroImageError("Hero image is required.");
        toast({
          variant: "warning",
          title: "Hero image required",
          description:
            "Please upload a hero image before submitting for review.",
        });
        return;
      }

      const missingRequiredDocs = OPPORTUNITY_DOCUMENT_FIELDS.filter(
        (field) =>
          field.required &&
          !documents[field.key] &&
          !existingDocuments[field.key],
      );

      if (missingRequiredDocs.length > 0) {
        const names = missingRequiredDocs.map((d) => d.label).join(", ");
        setDocumentErrors((prev) => {
          const next = { ...prev };
          missingRequiredDocs.forEach((field) => {
            next[field.key] = "This document is required.";
          });
          return next;
        });
        toast({
          variant: "warning",
          title: "Documents required",
          description: `Please upload the following required documents: ${names}.`,
        });
        return;
      }

      const opportunityId = await createOrUpdateDraft(values);

      toast({
        variant: "success",
        title: "Changes saved",
        description: "Your opportunity has been updated.",
      });
      router.push(`/issuer/opportunities/${opportunityId}`);
    } catch (error) {
      let message = "Something went wrong while saving changes.";
      if (error instanceof ApiError) {
        message = error.message;
      }
      toast({
        variant: "error",
        title: "Save failed",
        description: message,
      });
    }
  };

  return (
    <DashboardLayout>
      <div className="px-4 md:px-8 py-4 md:py-12 w-full flex flex-col">
        <div className="flex flex-col">
          <div className="flex flex-col gap-6">
            <Link
              href="/issuer/opportunities"
              className="flex w-fit items-center gap-2"
            >
              <div className="flex w-fit items-center gap-2">
                <div className="border rounded-xl border-primary-active w-10! h-10! flex items-center justify-center">
                  <ArrowLeft className="w-6! h-6! text-primary-active stroke-1" />
                </div>
                <p>Back to Opportunities</p>
              </div>
            </Link>

            <div>
              <h1 className="text-3xl font-semibold text-white">
                Edit Opportunity
              </h1>
              <p className="text-white/70 text-sm mt-1">
                Update an existing investment opportunity
              </p>
              {isPrefillLoading && (
                <p className="text-xs text-white/60 mt-2">
                  Loading opportunity data...
                </p>
              )}
            </div>
          </div>

          <form
            className="flex flex-col gap-6 mt-6"
            onSubmit={handleSubmit(onSubmit)}
          >
            <div className="grid grid-cols-1 gap-5 items-start">
              <div className="flex flex-col md:flex-row justify-between gap-5">
                <div className="flex flex-col gap-1.5 w-full">
                  <label className="text-sm font-semibold text-white">
                    Upload Opportunity Images
                    <span className="text-error-base">*</span>
                  </label>
                  <FileUploadCard
                    title="Upload Image"
                    className="min-h-[220px]"
                    multiple={false}
                    accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
                    note={HERO_IMAGE_FORMAT_HINT}
                    onFilesSelected={handleHeroImageChange}
                    selectedFileName={heroImage?.name}
                  />
                  {heroImageError && (
                    <p className="text-xs text-error-base mt-1">
                      {heroImageError}
                    </p>
                  )}
                </div>
                {existingHeroImageUrl && !heroImage && (
                  <div className="mt-3 w-full">
                    <p className="text-xs text-white/70 mb-2">
                      Current hero image
                    </p>
                    <div className="relative h-[200px] w-full rounded-xl overflow-hidden border border-border-subtle">
                      <Image
                        src={existingHeroImageUrl}
                        alt="Current hero image"
                        fill
                        unoptimized
                        className="object-contain"
                      />
                    </div>
                  </div>
                )}
              </div>
              <div className="flex flex-col gap-5">
                <Input
                  label="Opportunity Title"
                  required
                  placeholder="Type here"
                  error={errors.title?.message}
                  {...register("title")}
                />

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <Select
                    label="Asset Class"
                    required
                    placeholder="Select"
                    options={OPPORTUNITY_ASSET_CLASS_OPTIONS}
                    value={assetClassValue}
                    onChange={(val) =>
                      setValue("assetClass", val, { shouldValidate: true })
                    }
                    error={errors.assetClass?.message}
                  />
                  <Select
                    label="Country"
                    required
                    placeholder="Select"
                    options={OPPORTUNITY_COUNTRY_OPTIONS}
                    value={countryValue}
                    onChange={(val) =>
                      setValue("country", val, { shouldValidate: true })
                    }
                    error={errors.country?.message}
                  />
                  <Select
                    label="Currency"
                    required
                    placeholder="Select"
                    options={OPPORTUNITY_CURRENCY_OPTIONS}
                    value={currencyValue}
                    onChange={(val) =>
                      setValue("currency", val, { shouldValidate: true })
                    }
                    error={errors.currency?.message}
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
              <OpportunityTextareaField
                label="Summary"
                required
                rows={4}
                error={errors.summary?.message}
                {...register("summary")}
              />
              <OpportunityTextareaField
                label="Investment Thesis"
                required
                rows={4}
                error={errors.investmentThesis?.message}
                {...register("investmentThesis")}
              />
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
              <OpportunityTextareaField
                label="What Investors Are Buying"
                required
                rows={4}
                error={errors.whatInvestorsAreBuying?.message}
                {...register("whatInvestorsAreBuying")}
              />
              <OpportunityTextareaField
                label="Risks"
                required
                rows={4}
                error={errors.risks?.message}
                {...register("risks")}
              />
              <OpportunityTextareaField
                label="Fees and Conflicts"
                required
                rows={4}
                error={errors.feesAndConflicts?.message}
                {...register("feesAndConflicts")}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Minimum Amount"
                required
                placeholder="Type here"
                type="number"
                min={1}
                error={errors.minimumAmount?.message}
                {...register("minimumAmount", { valueAsNumber: true })}
              />
              <Input
                label="Maximum Amount"
                required
                placeholder="Type here"
                type="number"
                min={1}
                error={errors.maximumAmount?.message}
                {...register("maximumAmount", { valueAsNumber: true })}
              />
            </div>

            <div className="flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <label className="text-sm font-semibold text-white">FAQ</label>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="border-primary-base text-primary-base"
                  onClick={() => appendFaq({ question: "", answer: "" })}
                >
                  <Plus className="w-4 h-4" />
                  Add FAQ
                </Button>
              </div>

              <div className="rounded-xl border-2 bg-card/35 border-border-input p-4">
                {faqFields.length === 0 && (
                  <p className="text-sm text-white/60">No FAQ added yet.</p>
                )}

                {faqFields.map((field, index) => (
                  <div
                    key={field.id}
                    className={cn(
                      index === faqFields.length - 1
                        ? "mb-0"
                        : "mb-4 border-b border-border-input pb-4",
                    )}
                  >
                    <div className="flex flex-col gap-4">
                      <div className="flex items-end justify-between">
                        <Input
                          label="Question"
                          placeholder="Type here"
                          error={errors.faq?.[index]?.question?.message}
                          {...register(`faq.${index}.question` as const)}
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="text-error-base hover:text-error-base mb-2"
                          onClick={() => removeFaq(index)}
                        >
                          <Trash2 className="w-4 h-4" />
                          Remove
                        </Button>
                      </div>

                      <div className="flex flex-col gap-1.5">
                        <div className="flex items-center justify-between">
                          <label className="text-sm font-semibold text-white">
                            Answer
                          </label>
                        </div>
                        <textarea
                          rows={3}
                          placeholder="Type here"
                          className="w-full rounded-[10px] border-[1.5px] border-border-input bg-input-bg hover:border-border-input-hover focus:border-border-focus focus:outline-none focus:ring-2 focus:ring-border-focus/20 text-sm text-white placeholder:text-txt-placeholder px-4 py-3 resize-none"
                          {...register(`faq.${index}.answer` as const)}
                        />
                        {errors.faq?.[index]?.answer?.message && (
                          <p className="mt-1 text-xs text-error-base">
                            {errors.faq?.[index]?.answer?.message}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
              {OPPORTUNITY_DOCUMENT_FIELDS.map((field) => (
                <OpportunityDocumentUploadField
                  key={field.key}
                  label={field.label}
                  required={field.required}
                  optionalLabel={field.optionalLabel}
                  fileName={
                    documents[field.key]?.name ??
                    existingDocuments[field.key]?.fileName
                  }
                  error={documentErrors[field.key] ?? undefined}
                  onFilesSelected={(files) =>
                    handleDocumentFilesChange(field.key, files)
                  }
                />
              ))}
            </div>

            {Object.values(existingDocuments).length > 0 && (
              <div className="rounded-2xl border border-border-subtle bg-card/30 p-4">
                <h3 className="text-sm font-semibold text-white mb-3">
                  Existing Documents
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {Object.values(existingDocuments).map((document) => (
                    <div
                      key={document.id}
                      className="rounded-xl border border-border-subtle bg-card/30 p-3 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-white truncate">
                          {document.fileName}
                        </p>
                        <p className="text-xs text-txt-muted">
                          {document.category}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          className="text-error-base hover:text-error-base/80 transition-colors"
                          type="button"
                          onClick={() => handleDeleteExistingDocument(document)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                        <button
                          className="text-white/70 hover:text-white transition-colors"
                          type="button"
                          onClick={() =>
                            handlePreviewExistingDocument(document)
                          }
                        >
                          <Eye size={16} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="pt-2 flex flex-col md:flex-row items-stretch md:items-center justify-end gap-3">
              <Button
                type="submit"
                variant="primary"
                size="lg"
                className="md:w-auto"
                loading={isSubmitting || isPrefillLoading}
              >
                Save Changes
              </Button>
            </div>
          </form>

          <DocumentPreviewModal
            open={isDocumentPreviewOpen}
            onOpenChange={setIsDocumentPreviewOpen}
            documentId={selectedExistingDocument?.id}
            documentTitle={selectedExistingDocument?.fileName}
          />
        </div>
      </div>
    </DashboardLayout>
  );
}
