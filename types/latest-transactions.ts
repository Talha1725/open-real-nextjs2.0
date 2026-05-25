export const LATEST_TRANSACTIONS_BRACKET_TABS = ["$0 - $100k", "$100k-$1M", "$1M-$10M", "$10M+"] as const;

export type LatestTransactionsBracketTab = (typeof LATEST_TRANSACTIONS_BRACKET_TABS)[number];

export type LatestTransactionsBaseRow = {
    id: number | string;
    title: string;
    network: string;
    networkRaw?: string;
    type: string;
    categoryRaw?: string;
    amount: number;
    time: string;
    status?: string;
};

export type LatestTransactionsInstrumentRow = {
    id: number;
    title: string;
    subtitle?: string;
    network: string;
    amount: number;
    /** Overrides `amount` formatting when set */
    amountDisplay?: string;
    time: string;
    addressShort?: string;
    iconClassName?: string;
};

export type LatestTransactionsTableProps = {
    title?: string;
    subtitle?: string;
    /** When true, show amount bracket tabs (default overview behavior). */
    showBracketTabs?: boolean;
    /** When true, show 24h / 7d / 30d filter. */
    showTimeFilter?: boolean;
    /**
     * Instrument-style rows (icon, optional ticker, address). When provided, bracket math is not applied.
     */
    instrumentRows?: LatestTransactionsInstrumentRow[];
    /** Base transaction rows for overview mode. */
    transactionRows?: LatestTransactionsBaseRow[];
    /** When true, remove the border from the table. */
    borderless?: boolean;
    onRegionClick?: (region: string) => void;
    onCategoryClick?: (category: string) => void;
};

