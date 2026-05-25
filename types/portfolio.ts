export interface Holding {
    id: string;
    asset: string;
    assetClass: string;
    region: string;
    invested: string;
    estimated: string;
    asOf: string;
    change: string;
    status: string;
}

export interface QuickAction {
    label: string;
    icon: string;
}

export interface DistributionRecord {
    date: string;
    type: string;
    amount: string;
    status: string;
}

export type DistributionRow = {
    date: string;
    type: string;
    amount: string;
    status: string;
};

export interface DocumentRecord {
    title: string;
    date: string;
}

export interface HoldingDetail extends Holding {
    targetReturn: string;
    investmentPeriod: string;
    distributionFrequency: string;
    structure: string;
    history: DistributionRecord[];
    documents: DocumentRecord[];
}
