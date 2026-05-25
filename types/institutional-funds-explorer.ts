export type InstitutionalFundsExplorerSortKey =
    | "fund"
    | "manager"
    | "strategy"
    | "totalValue"
    | "liquidity"
    | "domicile"
    | "structure";

export type InstitutionalFundsExplorerDomicile = {
    code: string;
    label: string;
    flag: string;
};

export type InstitutionalFundsExplorerRow = {
    id: string;
    sortIndex?: number;
    fundName: string;
    fundSub: string;
    manager: string;
    strategy: string;
    totalValueB: number;
    liquidity: string;
    domicile: InstitutionalFundsExplorerDomicile;
    structure: string;
    fundCount?: number;
    childRows?: InstitutionalFundsExplorerRow[];
};

export type InstitutionalFundsExplorerTableProps = {
    title?: string;
    subtitle?: string;
    rows: InstitutionalFundsExplorerRow[];
    downloadFileName?: string;
    totalResults?: number;
    itemsPerPage?: number;
};
