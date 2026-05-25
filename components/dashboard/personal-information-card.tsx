import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { PersonalInformationCardProps } from "@/types/components";
import { cn } from "@/lib/utils";

export function PersonalInformationCard({
    firstName = "",
    lastName = "",
    email = "",
    phone = "",
    country = "United States",
    firstNameError,
    lastNameError,
    emailError,
    phoneError,
    onFirstNameChange,
    onLastNameChange,
    onEmailChange,
    onPhoneChange,
    onCountryChange,
    title = "Personal Information",
    readOnly = true,
    showPhone = true,
    showCountry = true,
    showSaveButton = true,
    className,
    children,
}: PersonalInformationCardProps) {
    return (
        <section className={cn("rounded-2xl border border-border-subtle bg-card/35 p-4 md:p-5", className)}>
            <div className="flex items-center gap-2 mb-4">
                <h3 className="text-white text-base md:text-lg font-semibold">{title}</h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <Input
                    label="First Name"
                    value={firstName}
                    onChange={(e) => onFirstNameChange?.(e.target.value)}
                    error={firstNameError}
                    readOnly={readOnly}
                    placeholder="First name"
                    required={!readOnly}
                />
                <Input
                    label="Last Name"
                    value={lastName}
                    onChange={(e) => onLastNameChange?.(e.target.value)}
                    error={lastNameError}
                    readOnly={readOnly}
                    placeholder="Last name"
                    required={!readOnly}
                />
                <div className={!showPhone ? "md:col-span-2" : ""}>
                    <Input
                        label="Email"
                        type="email"
                        value={email}
                        onChange={(e) => onEmailChange?.(e.target.value)}
                        error={emailError}
                        readOnly={readOnly}
                        placeholder="you@email.com"
                        required={!readOnly}
                    />
                </div>
                {showPhone && (
                    <Input
                        label="Phone"
                        value={phone}
                        onChange={(e) => onPhoneChange?.(e.target.value)}
                        error={phoneError}
                        readOnly={readOnly}
                        placeholder="+1 (555) 123-4567"
                    />
                )}
            </div>

            {showCountry && (
                <div className="mt-3">
                    <Input
                        label="Country of Residence"
                        value={country}
                        onChange={(e) => onCountryChange?.(e.target.value)}
                        readOnly={readOnly}
                        placeholder="United States"
                    />
                    {readOnly && (
                        <p className="text-xs text-txt-muted mt-1">Speak with our team to update your country of residence.</p>
                    )}
                </div>
            )}

            {children}

            {showSaveButton && (
                <div className="mt-4">
                    <Button variant="primary">Save Changes</Button>
                </div>
            )}
        </section>
    );
}
