import { toPng, toSvg } from "html-to-image";

/**
 * Supported data export formats.
 */
export type ExportFormat = "csv" | "excel" | "png" | "svg";

/**
 * Standard utility for escaping CSV cells.
 */
export function escapeCsvCell(value: string | number | null | undefined): string {
    const stringValue = value === null || value === undefined ? "" : String(value);
    // Escape quotes by doubling them and wrapping the whole cell in quotes
    return `"${stringValue.replace(/"/g, '""')}"`;
}

/**
 * Standard utility for escaping HTML content.
 */
export function escapeHtml(value: string | number | null | undefined): string {
    const stringValue = value === null || value === undefined ? "" : String(value);
    return stringValue
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

/**
 * Trigger a browser download for a given Blob.
 */
export function downloadBlob(blob: Blob, fileName: string) {
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = fileName;
    anchor.click();
    URL.revokeObjectURL(url);
}

/**
 * Generate and download a CSV file from headers and rows.
 */
export function exportToCsv(filename: string, headers: string[], rows: (string | number)[][]) {
    const csvContent = [
        headers.map(escapeCsvCell).join(","),
        ...rows.map(row => row.map(escapeCsvCell).join(","))
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8" });
    downloadBlob(blob, filename.endsWith(".csv") ? filename : `${filename}.csv`);
}

/**
 * Generate and download a basic Excel-compatible HTML file.
 */
export function exportToExcel(filename: string, headers: string[], rows: (string | number)[][]) {
    const htmlContent = `
        <html>
            <head><meta charset="utf-8" /></head>
            <body>
                <table border="1">
                    <thead>
                        <tr>${headers.map(h => `<th>${escapeHtml(h)}</th>`).join("")}</tr>
                    </thead>
                    <tbody>
                        ${rows.map(row => `
                            <tr>${row.map(cell => `<td>${escapeHtml(cell)}</td>`).join("")}</tr>
                        `).join("")}
                    </tbody>
                </table>
            </body>
        </html>
    `.trim();

    const blob = new Blob([htmlContent], { type: "application/vnd.ms-excel;charset=utf-8" });
    downloadBlob(blob, filename.endsWith(".xls") ? filename : `${filename}.xls`);
}

/**
 * Standardizes filename extensions.
 */
function ensureExtension(filename: string, ext: string): string {
    const suffix = `.${ext}`;
    return filename.toLowerCase().endsWith(suffix) ? filename : `${filename}${suffix}`;
}

/**
 * Exports a DOM element as an image (PNG or SVG).
 */
export async function exportElementToImage(
    element: HTMLElement | SVGElement,
    format: "png" | "svg",
    filename: string,
    backgroundColor = "#141518"
) {
    try {
        const options = {
            backgroundColor,
            style: {
                borderRadius: "18px",
            },
        };

        let dataUrl: string;
        if (format === "png") {
            dataUrl = await toPng(element as any, options);
        } else {
            dataUrl = await toSvg(element as any, options);
        }

        const link = document.createElement("a");
        link.download = ensureExtension(filename, format);
        link.href = dataUrl;
        link.click();
    } catch (error) {
        console.error(`Failed to export ${format}:`, error);
        throw error;
    }
}
