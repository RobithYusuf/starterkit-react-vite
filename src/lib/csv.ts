export interface CsvColumn<T> {
  header: string;
  value: (row: T) => string | number | boolean | null | undefined;
}

/**
 * A cell that starts with one of these is a formula. Spreadsheets with another
 * list separator, `;` in most of Europe and in Indonesia, also start a new cell
 * in the middle of the text.
 */
const FORMULA_START = /(^|[;\t\r\n])(\s*[=+\-@])/g;

/** Escapes one cell and defuses spreadsheet formulas (CSV injection). */
function toCell(value: string | number | boolean | null | undefined): string {
  if (value === null || value === undefined) return '';
  const text = typeof value === 'string' ? value.replace(FORMULA_START, "$1'$2") : String(value);
  return /[",;\t\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

export function toCsv<T>(rows: readonly T[], columns: readonly CsvColumn<T>[]): string {
  return [
    columns.map((column) => toCell(column.header)),
    ...rows.map((row) => columns.map((column) => toCell(column.value(row)))),
  ]
    .map((cells) => cells.join(','))
    .join('\r\n');
}

export function downloadCsv(filename: string, csv: string): void {
  // The BOM makes Excel read the file as UTF-8.
  const url = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
