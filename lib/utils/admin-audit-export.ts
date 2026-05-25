import { exportTableRowsAsCsv, exportTableRowsAsPrintablePdf } from "@/lib/utils/kyc-export";
import type { AuditLogRow, ExportColumn } from "@/types/admin";

const AUDIT_LOG_EXPORT_COLUMNS: ExportColumn<AuditLogRow>[] = [
    { header: "Timestamp", accessor: (row) => row.timestamp },
    { header: "Actor", accessor: (row) => row.actor },
    { header: "Action", accessor: (row) => row.action },
    { header: "Target", accessor: (row) => row.target },
    { header: "IP", accessor: (row) => row.ipAddress },
];

export function exportAuditLogsAsCsv(rows: AuditLogRow[]) {
    exportTableRowsAsCsv(rows, AUDIT_LOG_EXPORT_COLUMNS, "audit-log");
}

export function exportAuditLogsAsPrintablePdf(rows: AuditLogRow[]) {
    return exportTableRowsAsPrintablePdf(rows, AUDIT_LOG_EXPORT_COLUMNS, "Audit Log");
}
