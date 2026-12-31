/**
 * 100% free client-side export utilities: Copy Summary, RFC-4180 CSV Download, and Print/PDF.
 */

function escapeCsvCell(value) {
  const str = value === null || value === undefined ? '' : String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export async function copySummaryText(title, lines) {
  const dateStr = new Date().toISOString().slice(0, 10);
  const body = [
    `${title} (${dateStr})`,
    '='.repeat(Math.min(64, title.length + 14)),
    ...lines,
    '',
    'Generated 100% client-side (free, zero signup) at https://wi2112.github.io/ecom-cashflow-tools/ — educational estimate only.',
  ].join('\n');

  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(body);
      return { ok: true, text: body };
    }
  } catch {
    // Fallback below
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = body;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return { ok, text: body };
  } catch {
    return { ok: false, text: body };
  }
}

export function downloadCsv(filename, headers, rows) {
  const csvLines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
    '',
    [escapeCsvCell('Generated free & 100% client-side via E-Commerce Cashflow Suite'), escapeCsvCell('https://wi2112.github.io/ecom-cashflow-tools/')].join(','),
  ];
  // UTF-8 BOM ensures Excel opens currency symbols (€, £, ¥) without mojibake
  const blob = new Blob([`\uFEFF${csvLines.join('\r\n')}`], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename.endsWith('.csv') ? filename : `${filename}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function triggerPrintPdf() {
  window.print();
}
