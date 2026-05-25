import type { FormEvent } from "react";

export type BackendRequestConfigResponse = {
    opportunityId: string;
    title: string;
    minimumAmount: number | string;
    maximumAmount: number | string;
    currency: string;
    acknowledgements?: string[];
    paymentConfig?: {
        iban?: string;
        swift?: string;
        bankName?: string;
        accountName?: string;
    } | null;
};

export type RequestConfigResponse = {
    opportunityId?: string;
    title?: string;
    minAmount: number;
    maxAmount: number;
    currency: string;
    acknowledgements: string[];
    paymentConfig?: {
        iban?: string;
        swift?: string;
        bankName?: string;
        accountName?: string;
    } | null;
};

export type CreateInvestmentRequestPayload = {
    opportunityId: string;
    amount: number;
    acknowledgements: string[];
};

export type InvestmentRequestDetail = {
    id: string;
    referenceNumber: string;
    amount: number | string;
    currency: string;
    status: string;
    createdAt?: string;
    expiresAt?: string;
    opportunity?: {
        title?: string;
        assetClass?: string;
        region?: string;
    };
    paymentInstruction?: {
        receivingAccountName?: string;
        receivingAccountIban?: string;
        receivingBankName?: string;
        receivingBankSwift?: string;
        paymentReference?: string;
    } | null;
};

export type CreateInvestmentRequestResponse = {
    request: InvestmentRequestDetail;
    paymentInstruction?: InvestmentRequestDetail["paymentInstruction"];
};

export type InvestmentRequestModalProps = {
    open: boolean;
    listingTitle: string;
    requestConfig: RequestConfigResponse | null;
    amount: string;
    checked: Record<number, boolean>;
    loadingConfig: boolean;
    requestError: string | null;
    canSubmit: boolean;
    submitting: boolean;
    onClose: () => void;
    onAmountChange: (value: string) => void;
    onToggleAcknowledgement: (index: number, value: boolean) => void;
    onSubmit: (event: FormEvent<HTMLFormElement>) => void;
};
