import type { ExportColumn, KycQueueRow } from "@/types/admin";

function escapeHtml(value: string): string {
    return value
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#39;");
}

function downloadCsv(csvContent: string, filename: string) {
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = filename;
    link.click();
    URL.revokeObjectURL(link.href);
}

export function exportTableRowsAsCsv<T>(
    rows: T[],
    columns: ExportColumn<T>[],
    filenameBase: string,
) {
    const headers = columns.map((column) => column.header);
    const csvContent = [
        headers.join(","),
        ...rows.map((row) =>
            columns.map((column) => column.accessor(row))
                .map((value) => `"${String(value).replace(/"/g, '""')}"`)
                .join(","),
        ),
    ].join("\n");

    downloadCsv(csvContent, `${filenameBase}-${new Date().toISOString().slice(0, 10)}.csv`);
}

export function exportTableRowsAsPrintablePdf<T>(
    rows: T[],
    columns: ExportColumn<T>[],
    title: string,
) {
    const headerCells = columns.map((column) => `<th>${escapeHtml(column.header)}</th>`).join("");
    const bodyRows = rows
        .map((row) => {
            const cells = columns
                .map((column) => `<td>${escapeHtml(column.accessor(row))}</td>`)
                .join("");
            return `<tr>${cells}</tr>`;
        })
        .join("");

    const content = `
        <html>
            <head>
                <title>${escapeHtml(title)}</title>
                <style>
                    body { font-family: Arial, sans-serif; padding: 24px; }
                    h1 { margin-bottom: 16px; }
                    table { width: 100%; border-collapse: collapse; font-size: 12px; }
                    th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
                    th { background: #f4f4f4; }
                </style>
            </head>
            <body>
                <h1>${escapeHtml(title)}</h1>
                <table>
                    <thead>
                        <tr>${headerCells}</tr>
                    </thead>
                    <tbody>${bodyRows}</tbody>
                </table>
            </body>
        </html>
    `;

    const printWindow = window.open("", "_blank", "width=1000,height=700");
    if (!printWindow) return false;
    printWindow.document.write(content);
    printWindow.document.close();
    printWindow.focus();
    printWindow.print();
    return true;
}

const KYC_EXPORT_COLUMNS: ExportColumn<KycQueueRow>[] = [
    { header: "Name", accessor: (row) => row.name },
    { header: "Countries", accessor: (row) => row.country },
    { header: "Submitted", accessor: (row) => row.submitted },
    { header: "Reviewer", accessor: (row) => row.reviewer },
    { header: "Status", accessor: (row) => row.status },
];

export function exportRowsAsCsv(rows: KycQueueRow[]) {
    exportTableRowsAsCsv(rows, KYC_EXPORT_COLUMNS, "kyc-queue");
}

export function exportRowsAsPrintablePdf(rows: KycQueueRow[]) {
    return exportTableRowsAsPrintablePdf(rows, KYC_EXPORT_COLUMNS, "KYC Queue");
}
