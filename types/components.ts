import { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from "react";
import type { BrandingConfig } from "@/types/admin";
import type { StatusTone } from "@/types/status-pill";
import type { IntegrationsConfig } from "@/types/admin";
import type { LegalConfig } from "@/types/admin";
import type { WorkflowsConfig } from "@/types/admin";
import type { SupportConfig } from "@/types/admin";
import type { TenantOverview } from "@/types/super-admin";
import type { NewsItem } from "@/types/public";
import { buttonVariants } from "@/components/ui/button";
import { VariantProps } from "class-variance-authority";
import { ExportFormat } from "@/lib/utils/export";

export interface ButtonProps
    extends ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
    asChild?: boolean;
    loading?: boolean;
    fullWidth?: boolean;
}

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
    label?: string;
    error?: string;
    hint?: string;
    leftIcon?: ReactNode;
    rightIcon?: ReactNode;
}

export interface SelectOption {
    value: string;
    label: string;
}

export interface SelectProps {
    label?: string;
    error?: string;
    hint?: string;
    required?: boolean;
    placeholder?: string;
    options: readonly SelectOption[];
    value?: string;
    onChange?: (value: string) => void;
    className?: string;
    containerClassName?: string;
}

export interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type"> {
    label?: ReactNode;
    error?: string;
    checkboxColor?: string;
    tickColor?: string;
}

export type PasswordInputProps = Omit<InputProps, "type" | "rightIcon">;

export interface AuthCardProps {
    children: ReactNode;
    className?: string;
    insideClassName?: string;
}

export interface AuthHeaderProps {
    title: string;
    subtitle?: string;
}

export interface TabOption {
    label: string;
    value: string;
}

export interface TabGroupProps {
    options: TabOption[] | string[];
    value: string;
    onChange: (value: string) => void;
    className?: string;
}

export type TabItem<T extends string> = {
    key: T;
    label: string;
};

export type TabNavProps<T extends string> = {
    items: Array<TabItem<T>>;
    activeKey: T;
    onChange: (key: T) => void;
    className?: string;
    style?: React.CSSProperties;
};

export interface SearchInputProps {
    className?: string;
    placeholder?: string;
    iconSize?: number;
    value?: string;
    onChange?: (value: string) => void;
    onSubmit?: () => void;
    submitLabel?: string;
}

export interface HeaderSearchFormProps {
    initialQuery: string;
    onSubmitSearch: (query: string) => void;
}

export interface BrandingFormProps {
    initialData: BrandingConfig;
}

export interface FilterBarProps {
    search?: string;
    assetClass?: string;
    region?: string;
    onSearchChange?: (value: string) => void;
    onAssetClassChange?: (value: string) => void;
    onRegionChange?: (value: string) => void;
}

export interface BackLinkButtonProps {
    href: string;
    label: string;
}


export type ToastVariant = "success" | "warning" | "error" | "info";

export type ToastInput = {
    title?: string;
    description: string;
    variant?: ToastVariant;
    duration?: number;
};

export type ToastItem = ToastInput & {
    id: string;
    variant: ToastVariant;
    duration: number;
};

export type ToastContextType = {
    toast: (input: ToastInput) => void;
};

export interface PaginationProps {
    totalItems: number;
    itemsPerPage: number;
    currentPage: number;
    onPageChange: (page: number) => void;
    onItemsPerPageChange: (count: number) => void;
    itemsLabel?: string;
    className?: string;
}

export type PersonalInformationCardProps = {
    firstName?: string;
    lastName?: string;
    email?: string;
    phone?: string;
    country?: string;
    firstNameError?: string;
    lastNameError?: string;
    emailError?: string;
    phoneError?: string;
    onFirstNameChange?: (value: string) => void;
    onLastNameChange?: (value: string) => void;
    onEmailChange?: (value: string) => void;
    onPhoneChange?: (value: string) => void;
    onCountryChange?: (value: string) => void;
    title?: string;
    readOnly?: boolean;
    showPhone?: boolean;
    showCountry?: boolean;
    showSaveButton?: boolean;
    className?: string;
    children?: ReactNode;
};

export type SwithProps = {
    checked?: boolean;
    disabled?: boolean;
    className?: string;
    onCheckedChange?: (checked: boolean) => void;
};

export type ToggleSwitchProps = {
    checked: boolean;
    onCheckedChange: (checked: boolean) => void;
    label?: string;
    disabled?: boolean;
    className?: string;
    buttonClassName?: string;
    labelClassName?: string;
};

export type FormModalProps = {
    open: boolean;
    title: string;
    description?: string;
    onClose: () => void;
    children?: ReactNode;
    footer?: ReactNode;
    contentClassName?: string;
};

export type AccessDeniedStateProps = {
    title?: string;
    message?: string;
    ctaLabel?: string;
    ctaHref?: string;
    className?: string;
};

export interface KYCBannerProps {
    title?: string;
    kycStatus?: string;
    variant?: "default" | "verified" | "buyer";
    onStartVerification?: () => void;
    isStartingVerification?: boolean;
}

export interface WelcomeCtaProps {
    onStartVerification?: () => void;
    isStartingVerification?: boolean;
    ctaLabel?: string;
}

export interface DocumentPreviewModalProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    documentId?: string;
    documentTitle?: string;
    fileUrlOverride?: string | null;
}

export interface UserDetailModalProps {
    userId: string | null;
    open: boolean;
    onClose: (updated?: boolean) => void;
}

export type SumsubLaunchConfig = {
    accessToken: string;
    refreshUrl?: string;
    email?: string;
    phone?: string;
    lang?: string;
};

export type SumsubWebSdkProps = {
    config: SumsubLaunchConfig;
    className?: string;
    onApplicantLoaded?: () => void;
    onApplicantSubmitted?: () => void;
    onError?: (error: string) => void;
};

export type AcknowledgementItem = {
    id: string;
    label: string;
    checked: boolean;
};

export interface AcknowledgementsSectionProps {
    title?: string;
    items: AcknowledgementItem[];
    onToggle: (id: string, checked: boolean) => void;
    className?: string;
    itemClassName?: string;
}

export type VerticalStatusTimelineItem = {
    id: string;
    label: string;
    tone: StatusTone;
    timestamp: string;
    note?: string;
};

export type VerticalStatusTimelineProps = {
    title: string;
    items: VerticalStatusTimelineItem[];
    className?: string;
    emptyMessage?: string;
};
export interface IntegrationsFormProps {
    initialData: IntegrationsConfig;
}
export interface LegalFormProps {
    initialData: LegalConfig;
}
export interface WorkflowsFormProps {
    initialData: WorkflowsConfig;
}
export interface SupportFormProps {
    initialData: SupportConfig;
}

export interface TableDropdownItem {
    label: ReactNode;
    icon?: ReactNode;
    onClick: () => void;
    disabled?: boolean;
    className?: string;
}

export interface TableDropdownProps {
    items: TableDropdownItem[];
    disabled?: boolean;
    triggerIcon?: ReactNode;
}

export interface TenantActionsDropdownProps {
    tenant: TenantOverview;
    onSuspend: (id: string) => Promise<void>;
    onReactivate: (id: string) => Promise<void>;
    isProcessing: boolean;
}

export interface ParticipantCardProps {
    role: string;
    name: string;
    email?: string;
}

export interface SectionProps {
    title: string;
    children: React.ReactNode;
    action?: React.ReactNode;
    className?: string;
    headerClassName?: string;
}

export interface SummaryItemProps {
    label: string;
    value: string | number;
    className?: string;
}

export interface SupportBannerProps {
    title?: string;
    description?: string;
    buttonLabel?: string;
    onAction?: () => void;
}

export interface SelectBuyerModalProps {
    open: boolean;
    onClose: () => void;
    /** Assign a known, verified buyer user id to the transfer case. */
    onAssignBuyer?: (buyerId: string) => void;
    /** Invite a buyer by email (issuer-managed). */
    onInviteBuyer?: (payload: { email: string; invitedUserId?: string; message?: string; expiresInDays?: number }) => void;
}

export interface PriorityRightsModalProps {
    open: boolean;
    onClose: () => void;
    notice?: {
        title: string;
        status?: string;
        tone?: StatusTone;
        details?: string;
        expiresAt?: string | null;
        unitsRequested?: string | number | null;
        /** When the notice has no per-holder quantity, fall back to case quantity */
        caseQuantity?: string | number | null;
        proposedPrice?: string | number | null;
        currency?: string | null;
        assetTitle?: string | null;
        rofrWindowDays?: number | null;
    } | null;
}

export interface ModalSectionProps {
    title: string;
    children: React.ReactNode;
    className?: string;
}

export interface PriorityRightsViewProps {
    onBack: () => void;
    notices: Array<{
        id: string;
        status?: string | null;
        expiresAt?: string | null;
        holder?: { fullName?: string | null } | null;
        unitsRequested?: string | number | null;
        quantity?: string | number | null;
    }>;
    assetTitle?: string | null;
    pricePerShare?: string | number | null;
    currency?: string | null;
    caseQuantity?: string | number | null;
    rofrWindowDays?: number | null;
}

export interface NoticeRowProps {
    title: string;
    details: string;
    status: string;
    tone: StatusTone;
    timeRemaining?: string;
    onClick: () => void;
}

export interface NewsArticleModalProps {
    item: NewsItem | null;
    isOpen: boolean;
    onClose: () => void;
}

export interface MethodologyBarProps {
    updatedAt?: string;
    accentColor?: string;
    className?: string;
}

export interface DataExportDropdownProps {
    onExport: (format: ExportFormat) => void | Promise<void>;
    loading?: boolean;
    className?: string;
    buttonClassName?: string;
    align?: "left" | "right";
}

export type BreadcrumbLinkProps = {
    parentHref: string;
    parentLabel: string;
    currentLabel: string;
};

export interface ThrottleModalProps {
    throttleUntil: number | null;
    setThrottleUntil: (val: number | null) => void;
}