"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AuthCard } from "@/components/auth/auth-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { X } from "lucide-react";
import { FileUploadCard } from "@/components/common/file-upload-card";
import { KybUnderReviewModal } from "@/components/kyb/kyb-under-review-modal";
import { submitIssuerKyb, getIssuerKybStatus, uploadIssuerKybDocument } from "@/lib/api/issuer";
import { ApiError } from "@/lib/api/auth";
import { useToast } from "@/components/ui/toast";
import { useAuth } from "@/components/auth/auth-provider";
import { issuerKybSchema, IssuerKybFormValues } from "@/lib/validations/issuer-kyb";

const COUNTRY_OPTIONS = [
  { value: "United States", label: "United States" },
  { value: "United Kingdom", label: "United Kingdom" },
  { value: "European Union", label: "European Union" },
];

const ENTITY_TYPE_OPTIONS = [
  { value: "corporation", label: "Corporation" },
  { value: "llc", label: "Limited Liability Company" },
  { value: "partnership", label: "Partnership" },
];

export default function KybVerificationPage() {
  const router = useRouter();
  const { toast } = useToast();
  const { user } = useAuth();
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [serverError, setServerError] = useState<string | null>(null);
  const [selectedDocuments, setSelectedDocuments] = useState<File[]>([]);

  const {
    register,
    control,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<IssuerKybFormValues>({
    resolver: zodResolver(issuerKybSchema),
    defaultValues: {
      organizationName: "",
      countryOfIncorporation: "",
      entityType: "",
      registrationNumber: "",
      representativeName: user?.fullName || "",
      representativeEmail: user?.email || "",
      ownershipControlInformation: "",
    },
  });

  useEffect(() => {
    async function checkStatus() {
      try {
        const response = await getIssuerKybStatus();
        if (response.status === "PENDING" || response.status === "APPROVED") {
          setIsSubmitted(true);
        }
      } catch (error) {
        console.error("Failed to fetch KYB status:", error);
      } finally {
        setInitialLoading(false);
      }
    }
    checkStatus();
  }, []);

  useEffect(() => {
    if (user?.fullName) {
      setValue("representativeName", user.fullName);
    }
    if (user?.email) {
      setValue("representativeEmail", user.email);
    }
  }, [user, setValue]);

  const onSubmit = async (values: IssuerKybFormValues) => {
    setServerError(null);
    try {
      if (selectedDocuments.length === 0) {
        const message = "Please upload at least one required document.";
        setServerError(message);
        toast({
          variant: "warning",
          title: "Documents required",
          description: message,
        });
        return;
      }

      const kybEntityId = user?.id || `kyb-${Date.now()}`;
      const uploadedDocs = await Promise.all(
        selectedDocuments.map((file) => uploadIssuerKybDocument(file, kybEntityId)),
      );
      const documentKeys = uploadedDocs
        .map((item) => item.fileKey)
        .filter((key): key is string => Boolean(key));

      await submitIssuerKyb({
        organizationName: values.organizationName.trim(),
        registrationNumber: values.registrationNumber.trim(),
        countryOfIncorporation: values.countryOfIncorporation,
        representativeName: values.representativeName.trim(),
        representativeEmail: values.representativeEmail.trim(),
        documentKeys,
      });

      toast({
        variant: "success",
        title: "KYB submitted",
        description: "Your KYB application has been submitted for review.",
      });
      setIsSubmitted(true);
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        toast({
          variant: "warning",
          title: "Already submitted",
          description: error.message || "KYB already submitted.",
        });
        setIsSubmitted(true);
      } else {
        const message =
          error instanceof ApiError
            ? error.message
            : "Unable to submit KYB. Please try again.";
        setServerError(message);
        toast({
          variant: "error",
          title: "Submission failed",
          description: message,
        });
      }
    }
  };

  const handleGoToDashboard = () => {
    router.push(user?.role?.toUpperCase() === "ISSUER" ? "/issuer/dashboard" : "/home");
  };

  if (initialLoading) {
    return (
      <AuthCard className="max-w-[1000px] min-h-[400px] flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 border-4 border-primary-base border-t-transparent rounded-full animate-spin" />
          <p className="text-white font-medium">Checking your status...</p>
        </div>
      </AuthCard>
    );
  }

  return (
    <>
      {isSubmitted ? (
        <KybUnderReviewModal
          open={isSubmitted}
          onClose={() => setIsSubmitted(false)}
          onGoToDashboard={handleGoToDashboard}
        />
      ) : (
        <AuthCard className="max-w-[1000px] p-0" insideClassName="p-0">
          <div className="p-6 border-b border-border-subtle gap-3 flex items-center justify-between">
            <div>
              <h1 className="sm:text-2xl text-xl font-bold text-white tracking-tight">
                KYB Verification
              </h1>
              <p className="text-sm text-txt-muted font-semibold">
                Complete your Know Your Business verification
              </p>
            </div>
            <div>
              <button className="bg-[#4CAF821A] w-10 h-10 rounded-xl flex items-center justify-center">
                <X className="w-6 h-6 text-white stroke-1" />
              </button>
            </div>
          </div>
          <form className="flex flex-col gap-6" onSubmit={handleSubmit(onSubmit)}>
            <div className="p-6 pb-0 flex flex-col gap-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="md:col-span-2">
                  <Input
                    label="Entity Legal Name"
                    required
                    placeholder="Type here"
                    className="md:col-span-2"
                    error={errors.organizationName?.message}
                    {...register("organizationName")}
                  />
                </div>

                <Controller
                  name="countryOfIncorporation"
                  control={control}
                  render={({ field }) => (
                    <Select
                      label="Country"
                      required
                      placeholder="Select"
                      options={COUNTRY_OPTIONS}
                      value={field.value}
                      onChange={field.onChange}
                      error={errors.countryOfIncorporation?.message}
                    />
                  )}
                />

                <Controller
                  name="entityType"
                  control={control}
                  render={({ field }) => (
                    <Select
                      label="Entity Type"
                      required
                      placeholder="Select"
                      options={ENTITY_TYPE_OPTIONS}
                      value={field.value}
                      onChange={field.onChange}
                      error={errors.entityType?.message}
                    />
                  )}
                />

                <Input
                  label="Registration Number"
                  required
                  placeholder="Type here"
                  error={errors.registrationNumber?.message}
                  {...register("registrationNumber")}
                />
                <Input
                  label="Representative Name"
                  required
                  placeholder="Type here"
                  error={errors.representativeName?.message}
                  {...register("representativeName")}
                />
                <Input
                  label="Representative Email"
                  required
                  type="email"
                  placeholder="Type here"
                  error={errors.representativeEmail?.message}
                  {...register("representativeEmail")}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-medium text-white">
                  Ownership / Control Information
                  <span className="text-error-base">*</span>
                </label>
                <textarea
                  className="min-h-[110px] rounded-[10px] border-[1.5px] border-border-input bg-input-bg hover:border-border-input-hover focus:border-border-focus focus:outline-none focus:ring-2 focus:ring-border-focus/20 text-sm text-white placeholder:text-txt-placeholder px-4 py-3 resize-none"
                  placeholder="Type here"
                  {...register("ownershipControlInformation")}
                />
                {errors.ownershipControlInformation?.message ? (
                  <p className="text-xs text-error-base">{errors.ownershipControlInformation.message}</p>
                ) : null}
                <p className="text-xs text-txt-muted">
                  Provide details about ownership structure, ultimate beneficial
                  owners (UBOs), and any individuals with significant control.
                </p>
              </div>

              <div className="flex flex-col gap-3">
                <label className="text-sm font-medium text-white">
                  Required Documents
                  <span className="text-error-base">*</span>
                </label>
                <FileUploadCard
                  note="Certificate, register of members, director list, UBO declaration, proof of registered address"
                  accept=".pdf,.png,.jpg,.jpeg"
                  multiple
                  onFilesSelected={(files) => {
                    setSelectedDocuments(Array.from(files));
                  }}
                />
                {selectedDocuments.length > 0 ? (
                  <p className="text-xs text-txt-muted">
                    {selectedDocuments.length} file{selectedDocuments.length > 1 ? "s" : ""} selected for upload.
                  </p>
                ) : null}
              </div>

              {serverError ? (
                <div className="rounded-lg bg-error-base/10 border border-error-base/20 px-4 py-3">
                  <p className="text-sm text-error-base">{serverError}</p>
                </div>
              ) : null}
            </div>

            <div className="p-6 border-t border-border-subtle mt-4 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
              <Button
                type="button"
                variant="outline"
                size="lg"
                className="md:w-auto border-primary-base text-primary-base"
              >
                Save as Draft
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="lg"
                className="md:w-auto"
                loading={isSubmitting}
              >
                Submit For Review
              </Button>
            </div>
          </form>
        </AuthCard>
      )}
    </>
  );
}
