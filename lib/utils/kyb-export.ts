import type { ExportColumn, KybQueueRow } from "@/types/admin";
import { exportTableRowsAsCsv, exportTableRowsAsPrintablePdf } from "@/lib/utils/kyc-export";

const KYB_EXPORT_COLUMNS: ExportColumn<KybQueueRow>[] = [
    { header: "Entity Name", accessor: (row: KybQueueRow) => row.entityName },
    { header: "Countries", accessor: (row: KybQueueRow) => row.country },
    { header: "Submitted", accessor: (row: KybQueueRow) => row.submitted },
    { header: "Type", accessor: (row: KybQueueRow) => row.type },
    { header: "Status", accessor: (row: KybQueueRow) => row.status },
];

export function exportKybRowsAsCsv(rows: KybQueueRow[]) {
    exportTableRowsAsCsv(rows, KYB_EXPORT_COLUMNS, "kyb-queue");
}

export function exportKybRowsAsPrintablePdf(rows: KybQueueRow[]) {
    return exportTableRowsAsPrintablePdf(rows, KYB_EXPORT_COLUMNS, "KYB Queue");
}
