"use client";

import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { DashboardLayout } from "@/components/dashboard/dashboard-layout";
import { AccessDeniedState } from "@/components/dashboard/access-denied-state";
import { PageHeader } from "@/components/dashboard/page-header";
import { Button } from "@/components/ui/button";
import { Swith } from "@/components/ui/swith";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { FormModal } from "@/components/ui/form-modal";
import { useToast } from "@/components/ui/toast";
import { useAuth } from "@/components/auth/auth-provider";
import { InfoBanner } from "@/components/dashboard/info-banner";
import { splitName } from "@/lib/utils/format";
import { Lock, Shield } from "lucide-react";
import { ApiRequestError } from "@/lib/api/auth-get";
import { profileSchema } from "@/lib/validations/account";
import {
    changeMyPassword,
    disableMfa,
    enableMfa,
    fetchMyProfile,
    fetchMyVerification,
    setupMfa,
    updateMyProfile,
} from "@/lib/api/account";
import type { MfaSetupResponse, VerificationResponse } from "@/types/account";

export default function AccountSettingsPage() {
    const { user, updateUser } = useAuth();
    const { toast } = useToast();
    const { firstName, lastName } = splitName(user?.fullName ?? "");
    const [verification, setVerification] = useState<VerificationResponse | null>(null);
    const [profile, setProfile] = useState({
        firstName,
        lastName,
        email: user?.email ?? "",
        phone: user?.phone ?? "",
        country: "United States",
    });
    const [mfaEnabled, setMfaEnabled] = useState(Boolean(user?.mfaEnabled));
    const [isLoading, setIsLoading] = useState(true);
    const [permissionDenied, setPermissionDenied] = useState(false);
    const [isSavingProfile, setIsSavingProfile] = useState(false);
    const [isChangingMfa, setIsChangingMfa] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [firstNameError, setFirstNameError] = useState<string | undefined>();
    const [lastNameError, setLastNameError] = useState<string | undefined>();
    const [phoneError, setPhoneError] = useState<string | undefined>();
    const [passwordModalOpen, setPasswordModalOpen] = useState(false);
    const [passwordForm, setPasswordForm] = useState({
        currentPassword: "",
        newPassword: "",
    });
    const [passwordSubmitting, setPasswordSubmitting] = useState(false);
    const [securityModalError, setSecurityModalError] = useState<string | null>(null);
    const [mfaModalOpen, setMfaModalOpen] = useState(false);
    const [mfaAction, setMfaAction] = useState<"enable" | "disable">("enable");
    const [mfaSetupData, setMfaSetupData] = useState<MfaSetupResponse | null>(null);
    const [mfaCode, setMfaCode] = useState("");

    useEffect(() => {
        let isMounted = true;

        const loadAccount = async () => {
            setIsLoading(true);
            try {
                const [profileResponse, verificationResponse] = await Promise.all([
                    fetchMyProfile(),
                    fetchMyVerification(),
                ]);

                if (!isMounted) return;

                const names = splitName(profileResponse.fullName);
                setProfile({
                    firstName: names.firstName,
                    lastName: names.lastName,
                    email: profileResponse.email,
                    phone: profileResponse.phone ?? "",
                    country: "United States",
                });
                setMfaEnabled(profileResponse.mfaEnabled);
                setVerification(verificationResponse);
            } catch (loadError) {
                console.error("Failed to load account data:", loadError);
                if (!isMounted) return;
                if (loadError instanceof ApiRequestError && loadError.status === 403) {
                    setPermissionDenied(true);
                    setError(null);
                } else {
                    setError("Unable to load account settings.");
                }
            } finally {
                if (isMounted) {
                    setIsLoading(false);
                }
            }
        };

        loadAccount();

        return () => {
            isMounted = false;
        };
    }, []);

    const kycVerified = useMemo(() => {
        const status = verification?.status?.toUpperCase();
        const eligibility = verification?.eligibilityStatus?.toUpperCase();
        return status === "APPROVED" && eligibility === "ELIGIBLE";
    }, [verification?.eligibilityStatus, verification?.status]);

    const verificationBadge = useMemo(() => {
        const status = verification?.status?.toUpperCase();
        if (status === "APPROVED") return "Verified Investor";
        if (status === "IN_PROGRESS" || status === "PENDING_REVIEW") return "In Review";
        if (status === "REJECTED") return "Rejected";
        return "Not Started";
    }, [verification?.status]);

    const validateProfileField = (field: "firstName" | "lastName" | "phone") => {
        const result = profileSchema.shape[field].safeParse(profile[field]);
        const message = result.success ? undefined : result.error.issues[0]?.message;

        if (field === "firstName") setFirstNameError(message);
        if (field === "lastName") setLastNameError(message);
        if (field === "phone") setPhoneError(message);
    };

    const onSaveProfile = async () => {
        setIsSavingProfile(true);
        setError(null);
        setFirstNameError(undefined);
        setLastNameError(undefined);
        setPhoneError(undefined);

        const result = profileSchema.safeParse({
            firstName: profile.firstName,
            lastName: profile.lastName,
            phone: profile.phone,
        });

        if (!result.success) {
            const formattedErrors = result.error.format();
            if (formattedErrors.firstName) setFirstNameError(formattedErrors.firstName._errors[0]);
            if (formattedErrors.lastName) setLastNameError(formattedErrors.lastName._errors[0]);
            if (formattedErrors.phone) setPhoneError(formattedErrors.phone._errors[0]);
            setIsSavingProfile(false);
            return;
        }

        try {
            const fullName = `${result.data.firstName} ${result.data.lastName}`.trim();
            const phone = result.data.phone;
            await updateMyProfile({
                fullName,
                phone,
            });
            updateUser((previousUser) =>
                previousUser
                    ? {
                        ...previousUser,
                        fullName,
                        phone,
                    }
                    : previousUser,
            );
            toast({
                variant: "success",
                title: "Profile updated",
                description: "Your account details were saved.",
            });
        } catch (saveError) {
            console.error("Failed to update profile:", saveError);
            if (saveError instanceof ApiRequestError) {
                setError(saveError.message);
                toast({
                    variant: "error",
                    title: "Save failed",
                    description: saveError.message,
                });
            } else if (saveError instanceof Error) {
                setError(saveError.message || "Unable to save profile changes.");
                toast({
                    variant: "error",
                    title: "Save failed",
                    description: saveError.message || "Unable to save profile changes.",
                });
            } else {
                setError("Unable to save profile changes.");
                toast({
                    variant: "error",
                    title: "Save failed",
                    description: "Unable to save profile changes.",
                });
            }
        } finally {
            setIsSavingProfile(false);
        }
    };

    const onToggleMfa = async (nextChecked: boolean) => {
        if (isChangingMfa) return;
        setError(null);
        setSecurityModalError(null);

        try {
            if (nextChecked && !mfaEnabled) {
                const setup = await setupMfa();
                setMfaAction("enable");
                setMfaSetupData(setup);
                setMfaCode("");
                setMfaModalOpen(true);
                return;
            }

            if (!nextChecked && mfaEnabled) {
                setMfaAction("disable");
                setMfaSetupData(null);
                setMfaCode("");
                setMfaModalOpen(true);
            }
        } catch (mfaError) {
            console.error("Failed to update MFA:", mfaError);
            if (mfaError instanceof ApiRequestError) {
                setError(mfaError.message);
                toast({
                    variant: "error",
                    title: "MFA setup failed",
                    description: mfaError.message,
                });
            } else if (mfaError instanceof Error) {
                setError(mfaError.message || "Unable to update MFA settings.");
                toast({
                    variant: "error",
                    title: "MFA setup failed",
                    description: mfaError.message || "Unable to update MFA settings.",
                });
            } else {
                setError("Unable to update MFA settings.");
                toast({
                    variant: "error",
                    title: "MFA setup failed",
                    description: "Unable to update MFA settings.",
                });
            }
        }
    };

    const onChangePassword = () => {
        setError(null);
        setSecurityModalError(null);
        setPasswordForm({ currentPassword: "", newPassword: "" });
        setPasswordModalOpen(true);
    };

    const submitPasswordChange = async () => {
        if (passwordSubmitting) return;
        if (!passwordForm.currentPassword.trim() || !passwordForm.newPassword.trim()) {
            setSecurityModalError("Both current and new password are required.");
            return;
        }

        setPasswordSubmitting(true);
        setSecurityModalError(null);
        try {
            await changeMyPassword({
                currentPassword: passwordForm.currentPassword,
                newPassword: passwordForm.newPassword,
            });
            toast({
                variant: "success",
                title: "Password changed",
                description: "Your password was updated successfully.",
            });
            setPasswordModalOpen(false);
        } catch (passwordError) {
            console.error("Failed to change password:", passwordError);
            if (passwordError instanceof ApiRequestError) {
                setSecurityModalError(passwordError.message);
            } else if (passwordError instanceof Error) {
                setSecurityModalError(passwordError.message || "Unable to change password.");
            } else {
                setSecurityModalError("Unable to change password.");
            }
        } finally {
            setPasswordSubmitting(false);
        }
    };

    const submitMfaAction = async () => {
        if (isChangingMfa) return;
        if (!mfaCode.trim()) {
            setSecurityModalError("Enter the 6-digit code from your authenticator app.");
            return;
        }

        setIsChangingMfa(true);
        setSecurityModalError(null);
        try {
            if (mfaAction === "enable") {
                if (!mfaSetupData?.secret) {
                    throw new Error("MFA setup session is missing.");
                }
                await enableMfa({ secret: mfaSetupData.secret, code: mfaCode.trim() });
                setMfaEnabled(true);
                toast({
                    variant: "success",
                    title: "MFA enabled",
                    description: "Two-factor authentication is now active.",
                });
            } else {
                await disableMfa({ code: mfaCode.trim() });
                setMfaEnabled(false);
                toast({
                    variant: "success",
                    title: "MFA disabled",
                    description: "Two-factor authentication has been turned off.",
                });
            }
            setMfaModalOpen(false);
        } catch (mfaError) {
            console.error("Failed to confirm MFA action:", mfaError);
            if (mfaError instanceof ApiRequestError) {
                setSecurityModalError(mfaError.message);
            } else if (mfaError instanceof Error) {
                setSecurityModalError(mfaError.message || "Unable to update MFA settings.");
            } else {
                setSecurityModalError("Unable to update MFA settings.");
            }
        } finally {
            setIsChangingMfa(false);
        }
    };

    return (
        <DashboardLayout>
            <div className="px-4 md:px-8 pt-4 md:pt-12 w-full flex flex-col min-h-[calc(100vh-64px)]">
                <div className="flex-1 flex flex-col gap-6 md:gap-8 pb-8 md:pb-20 w-full">
                    <PageHeader
                        title="Account Settings"
                        description="Manage your profile, verification, and security settings."
                    />

                    <InfoBanner
                        className="rounded-2xl border-border-subtle bg-card/50 px-4 py-4 md:px-5 md:py-5 !bg-glow-0 border !bg-card/50"
                        icon={<Shield size={18} />}
                        title={
                            <div className="flex flex-wrap items-center gap-2">
                                <span>KYC Verification Progress</span>
                                <span className="rounded-full border border-success-base/30 bg-success-base/10 px-2 py-0.5 text-[10px] md:text-xs font-semibold text-success-base">
                                    {verificationBadge}
                                </span>
                            </div>
                        }
                        message={
                            kycVerified
                                ? "Your identity has been verified. You have access to all investment features."
                                : "Your verification is in progress. Access may be limited until review is complete."
                        }
                    />

                    {isLoading ? (
                        <p className="text-sm text-txt-muted">Loading account settings...</p>
                    ) : null}
                    {error ? <p className="text-sm text-error-base">{error}</p> : null}
                    {permissionDenied ? (
                        <AccessDeniedState message="You do not have permission to view account settings." />
                    ) : null}

                    {!permissionDenied ? (
                    <div className="grid grid-cols-1 xl:grid-cols-[1fr_1fr] gap-4 md:gap-5">
                        <section className="rounded-2xl border border-border-subtle bg-card/35 p-4 md:p-5">
                            <div className="flex items-center gap-2 mb-4">
                                <h3 className="text-white text-base md:text-lg font-semibold">Personal Information</h3>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                <Input
                                    label="First Name"
                                    value={profile.firstName}
                                    onChange={(event) =>
                                        setProfile((prev) => ({ ...prev, firstName: event.target.value }))
                                    }
                                    onBlur={() => validateProfileField("firstName")}
                                    maxLength={50}
                                    error={firstNameError}
                                    required
                                />
                                <Input
                                    label="Last Name"
                                    value={profile.lastName}
                                    onChange={(event) =>
                                        setProfile((prev) => ({ ...prev, lastName: event.target.value }))
                                    }
                                    onBlur={() => validateProfileField("lastName")}
                                    maxLength={50}
                                    error={lastNameError}
                                    required
                                />
                                <Input
                                    label="Email"
                                    type="email"
                                    value={profile.email}
                                    readOnly
                                />
                                <Input
                                    label="Phone"
                                    value={profile.phone}
                                    onChange={(event) =>
                                        setProfile((prev) => ({ ...prev, phone: event.target.value }))
                                    }
                                    onBlur={() => validateProfileField("phone")}
                                    placeholder="+1 555 000 0000"
                                    inputMode="tel"
                                    maxLength={20}
                                    error={phoneError}
                                    required
                                />
                            </div>

                            <div className="mt-3">
                                <Input
                                    label="Country of Residence"
                                    value={profile.country}
                                    readOnly
                                />
                                <p className="text-xs text-txt-muted mt-1">
                                    Speak with our team to update your country of residence.
                                </p>
                            </div>

                            <div className="mt-4">
                                <Button
                                    variant="primary"
                                    onClick={onSaveProfile}
                                    disabled={isSavingProfile || isLoading}
                                >
                                    {isSavingProfile ? "Saving..." : "Save Changes"}
                                </Button>
                            </div>
                        </section>

                        <section className="rounded-2xl border border-border-subtle bg-card/35 p-4 md:p-5 h-fit">
                            <div className="flex items-center justify-between mb-4">
                                <h3 className="text-white text-base md:text-lg font-semibold">Security</h3>
                                <span className="rounded-full border border-border-subtle bg-white/5 px-2 py-0.5 text-[10px] font-semibold text-txt-secondary uppercase tracking-wide">
                                    3 Active
                                </span>
                            </div>

                            <div className="space-y-3">
                                <div className="rounded-xl border border-border-subtle bg-white/[0.02] px-4 py-3 flex items-center justify-between gap-4">
                                    <div>
                                        <p className="text-sm font-semibold text-white">Two-factor authentication</p>
                                        <p className="text-xs text-txt-muted">Add an extra layer of security to your account.</p>
                                    </div>
                                    <Swith checked={mfaEnabled} onCheckedChange={onToggleMfa} disabled={isChangingMfa || isLoading} />
                                </div>

                                <div className="rounded-xl border border-border-subtle bg-white/[0.02] px-4 py-3 flex items-center justify-between gap-4">
                                    <div className="flex items-start gap-2">
                                        <Lock size={16} className="text-txt-muted mt-0.5 shrink-0" />
                                        <div>
                                            <p className="text-sm font-semibold text-white">Password</p>
                                            <p className="text-xs text-txt-muted">Last changed 3 months ago.</p>
                                        </div>
                                    </div>
                                    <Button variant="primary" size="sm" onClick={onChangePassword}>
                                        Change Password
                                    </Button>
                                </div>
                            </div>
                        </section>
                    </div>
                    ) : null}

                    {/* Danger Zone - Hidden for the current milestone per requirements */}
                    {/* {!permissionDenied ? (
                    <SectionCard className="bg-card/35 p-4 md:p-5 flex-col md:flex-row md:items-center md:justify-between gap-4">
                        <div className="flex items-start gap-3">
                            <div className="h-9 w-9 rounded-lg overflow-hidden shrink-0">
                                <Image
                                    src={dangerZone}
                                    alt="Danger zone"
                                    width={40}
                                    height={40}
                                    className="h-full w-full"
                                />
                            </div>
                            <div>
                                <h3 className="text-white text-sm md:text-base font-semibold">Danger Zone</h3>
                                <p className="text-xs md:text-sm text-txt-muted">
                                    We may retain certain records to comply with legal and regulatory obligations.
                                </p>
                            </div>
                        </div>
                        <Button variant="destructive">Delete Account</Button>
                    </SectionCard>
                    ) : null} */}
                </div>
            </div>

            {!permissionDenied ? (
            <>
            <FormModal
                open={passwordModalOpen}
                title="Change Password"
                description="Update your account password."
                onClose={() => {
                    if (passwordSubmitting) return;
                    setPasswordModalOpen(false);
                    setSecurityModalError(null);
                }}
                footer={(
                    <>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => {
                                setPasswordModalOpen(false);
                                setSecurityModalError(null);
                            }}
                            disabled={passwordSubmitting}
                        >
                            Cancel
                        </Button>
                        <Button
                            type="button"
                            variant="primary"
                            onClick={submitPasswordChange}
                            loading={passwordSubmitting}
                            disabled={passwordSubmitting}
                        >
                            Change Password
                        </Button>
                    </>
                )}
            >
                {securityModalError ? (
                    <p className="text-sm text-error-base">{securityModalError}</p>
                ) : null}
                <PasswordInput
                    label="Current Password"
                    value={passwordForm.currentPassword}
                    onChange={(event) =>
                        setPasswordForm((prev) => ({ ...prev, currentPassword: event.target.value }))
                    }
                />
                <PasswordInput
                    label="New Password"
                    value={passwordForm.newPassword}
                    onChange={(event) =>
                        setPasswordForm((prev) => ({ ...prev, newPassword: event.target.value }))
                    }
                    hint="Use at least 8 characters, including uppercase, number, and special character."
                />
            </FormModal>

            <FormModal
                open={mfaModalOpen}
                title={mfaAction === "enable" ? "Enable Two-Factor Authentication" : "Disable Two-Factor Authentication"}
                description={
                    mfaAction === "enable"
                        ? "Scan the QR code with your authenticator app, then enter the generated 6-digit code."
                        : "Enter your current authenticator code to disable MFA."
                }
                onClose={() => {
                    if (isChangingMfa) return;
                    setMfaModalOpen(false);
                    setSecurityModalError(null);
                    setMfaCode("");
                }}
                footer={(
                    <>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => {
                                setMfaModalOpen(false);
                                setSecurityModalError(null);
                                setMfaCode("");
                            }}
                            disabled={isChangingMfa}
                        >
                            Cancel
                        </Button>
                        <Button
                            type="button"
                            variant="primary"
                            onClick={submitMfaAction}
                            loading={isChangingMfa}
                            disabled={isChangingMfa}
                        >
                            Confirm
                        </Button>
                    </>
                )}
            >
                {securityModalError ? (
                    <p className="text-sm text-error-base">{securityModalError}</p>
                ) : null}

                {mfaAction === "enable" && mfaSetupData ? (
                    <div className="rounded-xl border border-border-subtle bg-white/[0.02] p-3 flex flex-col gap-2">
                        {mfaSetupData.qrCodeUrl ? (
                            <Image
                                src={mfaSetupData.qrCodeUrl}
                                alt="MFA QR code"
                                width={220}
                                height={220}
                                unoptimized
                                className="w-[220px] h-[220px] rounded-lg border border-border-subtle"
                            />
                        ) : null}
                        <p className="text-xs text-txt-muted break-all">
                            Setup key: <span className="text-white">{mfaSetupData.secret}</span>
                        </p>
                    </div>
                ) : null}

                <Input
                    label="Authentication Code"
                    value={mfaCode}
                    onChange={(event) => setMfaCode(event.target.value)}
                    placeholder="Enter 6-digit code"
                />
            </FormModal>
            </>
            ) : null}
        </DashboardLayout>
    );
}
