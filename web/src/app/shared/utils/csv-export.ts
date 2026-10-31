export function downloadCsv(filename: string, rows: ReadonlyArray<object>): void {
  if (rows.length === 0) {
    return;
  }
  const records = rows as ReadonlyArray<Record<string, unknown>>;
  const headers = Object.keys(records[0]);
  const lines = [
    headers.join(','),
    ...records.map((row) => headers.map((h) => escapeCsvCell(row[h])).join(',')),
  ];
  downloadText(filename, lines.join('\n'), 'text/csv;charset=utf-8;');
}

export function downloadJson(filename: string, data: unknown): void {
  downloadText(filename, JSON.stringify(data, null, 2), 'application/json;charset=utf-8;');
}

function escapeCsvCell(value: unknown): string {
  if (value === null || value === undefined) {
    return '';
  }
  const str = String(value);
  return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
}

function downloadText(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}
