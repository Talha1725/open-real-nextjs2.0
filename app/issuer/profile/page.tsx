"use client";

import { useEffect, useMemo, useState } from "react";
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { IssuerProfileHeader } from "@/components/issuer/profile/issuer-profile-header";
import { IssuerKybStatusCard } from "@/components/issuer/profile/issuer-kyb-status-card";
import { IssuerProfileFormCard } from "@/components/issuer/profile/issuer-profile-form-card";
import { useAuth } from "@/components/auth/auth-provider";
import { useToast } from "@/components/ui/toast";
import { fetchIssuerProfile, getIssuerKybStatus, updateIssuerProfile } from "@/lib/api/issuer";
import { ApiError } from "@/lib/api/auth";
import { OPPORTUNITY_COUNTRY_OPTIONS } from "@/lib/constants/issuer-opportunity-form";
import type { IssuerProfileApi } from "@/types/issuer";
import type { GetIssuerKybStatusResponse } from "@/types/issuer-kyb";
import type { StatusTone } from "@/types/status-pill";

const companyFields = [
  "Entity Legal Name",
  "Country",
  "Entity Type",
  "Registration Number",
];

const primaryContactFields = ["Full Name", "Email", "Phone", "Role"];

export default function IssuerProfilePage() {
  const { user, isLoading: isAuthLoading } = useAuth();
  const { toast } = useToast();
  const [profile, setProfile] = useState<IssuerProfileApi | null>(null);
  const [kybStatus, setKybStatus] = useState<GetIssuerKybStatusResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [companyValues, setCompanyValues] = useState<Record<string, string>>({
    "Entity Legal Name": "",
    Country: "",
    "Entity Type": "Issuer",
    "Registration Number": "",
  });

  useEffect(() => {
    let isMounted = true;

    const loadProfile = async () => {
      try {
        setLoading(true);
        setError(null);
        const [response, kybResponse] = await Promise.all([
          fetchIssuerProfile(),
          getIssuerKybStatus(),
        ]);
        if (!isMounted) return;
        setProfile(response);
        setKybStatus(kybResponse);
        setCompanyValues({
          "Entity Legal Name": response.name ?? "",
          Country: response.countryOfIncorporation ?? "",
          "Entity Type": "Issuer",
          "Registration Number": response.registrationNumber ?? "",
        });
      } catch (fetchError) {
        if (!isMounted) return;
        let message = "Failed to load profile.";
        if (fetchError instanceof ApiError) {
          message = fetchError.message;
        }
        setError(message);
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    loadProfile();

    return () => {
      isMounted = false;
    };
  }, []);

  const primaryContactValues = useMemo(
    () => ({
      "Full Name": user?.fullName ?? "",
      Email: user?.email ?? "",
      Phone: user?.phone ?? "",
      Role: user?.role ?? "",
    }),
    [user],
  );

  const countryOptions = useMemo(() => {
    const base = OPPORTUNITY_COUNTRY_OPTIONS.map((option) => ({
      value: option.label,
      label: option.label,
    }));

    if (
      profile?.countryOfIncorporation &&
      !base.some((option) => option.value === profile.countryOfIncorporation)
    ) {
      return [
        ...base,
        {
          value: profile.countryOfIncorporation,
          label: profile.countryOfIncorporation,
        },
      ];
    }

    return base;
  }, [profile?.countryOfIncorporation]);

  const handleCompanyFieldChange = (field: string, value: string) => {
    setCompanyValues((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleSaveCompanyProfile = async () => {
    try {
      setIsSaving(true);
      const updated = await updateIssuerProfile({
        name: companyValues["Entity Legal Name"] ?? "",
        registrationNumber: companyValues["Registration Number"] ?? "",
        countryOfIncorporation: companyValues.Country ?? "",
      });
      setProfile(updated);
      setCompanyValues((prev) => ({
        ...prev,
        "Entity Legal Name": updated.name ?? "",
        Country: updated.countryOfIncorporation ?? "",
        "Registration Number": updated.registrationNumber ?? "",
      }));
      toast({
        variant: "success",
        title: "Profile updated",
        description: "Issuer profile has been updated successfully.",
      });
    } catch (saveError) {
      let message = "Failed to update issuer profile.";
      if (saveError instanceof ApiError) {
        message = saveError.message;
      }
      toast({
        variant: "error",
        title: "Update failed",
        description: message,
      });
    } finally {
      setIsSaving(false);
    }
  };

  const effectiveKybStatus = kybStatus?.kybStatus ?? kybStatus?.status ?? "";
  const normalizedStatus = effectiveKybStatus.toUpperCase();
  const kybTone: StatusTone =
    normalizedStatus === "APPROVED" || normalizedStatus === "ACTIVE"
      ? "success"
      : normalizedStatus === "REJECTED"
        ? "error"
        : normalizedStatus === "NOT_STARTED"
          ? "info"
        : "warning";

  const kybLabel = effectiveKybStatus
    ? `KYB ${effectiveKybStatus.charAt(0).toUpperCase()}${effectiveKybStatus.slice(1).toLowerCase()}`
    : "KYB Pending";

  return (
    <DashboardLayout>
      <div className="px-4 md:px-8 pt-4 md:pt-12 w-full flex flex-col h-full gap-8 mb-12">
        <IssuerProfileHeader />

        <IssuerKybStatusCard statusLabel={kybLabel} tone={kybTone} />

        {error && (
          <p className="text-xs text-error-base">{error}</p>
        )}

        <section className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          <IssuerProfileFormCard
            title="Company Information"
            fields={companyFields}
            values={companyValues}
            loading={loading}
            readOnly={false}
            readOnlyFields={["Entity Type"]}
            selectFieldOptions={{ Country: countryOptions }}
            onFieldChange={handleCompanyFieldChange}
            onSave={handleSaveCompanyProfile}
            saveLoading={isSaving}
            showSaveButton
          />

          <IssuerProfileFormCard
            title="Primary Contact"
            fields={primaryContactFields}
            values={primaryContactValues}
            loading={isAuthLoading}
          />
        </section>
      </div>
    </DashboardLayout>
  );
}
