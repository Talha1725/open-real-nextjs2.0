import { exportTableRowsAsCsv, exportTableRowsAsPrintablePdf } from "@/lib/utils/kyc-export";
import { formatDate } from "@/lib/utils/format";
import type { ExportColumn, OpportunityReviewRow } from "@/types/admin";

const OPPORTUNITY_REVIEW_EXPORT_COLUMNS: ExportColumn<OpportunityReviewRow>[] = [
    { header: "Opportunity", accessor: (row) => row.title },
    { header: "Issuer", accessor: (row) => row.issuer },
    { header: "Asset Class", accessor: (row) => row.assetClass },
    { header: "Submitted", accessor: (row) => formatDate(row.submittedAt) },
    { header: "Status", accessor: (row) => row.status },
];

export function exportOpportunityReviewAsCsv(rows: OpportunityReviewRow[]) {
    exportTableRowsAsCsv(rows, OPPORTUNITY_REVIEW_EXPORT_COLUMNS, "opportunity-review");
}

export function exportOpportunityReviewAsPrintablePdf(rows: OpportunityReviewRow[]) {
    return exportTableRowsAsPrintablePdf(rows, OPPORTUNITY_REVIEW_EXPORT_COLUMNS, "Opportunity Review");
}
