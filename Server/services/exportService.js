import ExcelJS from 'exceljs';
import { csvCell } from '../utils/helpers.js';

export function buildCsvReport({ title, periodLabel, summaryRows = [], columns, rows }) {
  const lines = [];
  lines.push(csvCell('ShopEZ: One-Stop Shop for Online Purchases'));
  lines.push(csvCell(title));
  lines.push(`${csvCell('Reporting Period')},${csvCell(periodLabel)}`);
  lines.push(`${csvCell('Generated At (Asia/Jakarta)')},${csvCell(new Date().toLocaleString('en-US', { timeZone: 'Asia/Jakarta' }))}`);
  lines.push('');

  if (summaryRows.length > 0) {
    lines.push(csvCell('SUMMARY'));
    for (const [label, value] of summaryRows) {
      lines.push(`${csvCell(label)},${csvCell(value)}`);
    }
    lines.push('');
  }

  lines.push(columns.map((c) => csvCell(c.label)).join(','));
  for (const row of rows) {
    lines.push(columns.map((c) => csvCell(row[c.key] ?? '')).join(','));
  }

  return '\uFEFF' + lines.join('\r\n');
}

export async function buildExcelReport({ title, periodLabel, summaryRows = [], columns, rows }) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'ShopEZ: One-Stop Shop for Online Purchases';
  workbook.created = new Date();

  const sheet = workbook.addWorksheet(title.slice(0, 31));
  sheet.addRow(['ShopEZ: One-Stop Shop for Online Purchases']).font = { bold: true, size: 14 };
  sheet.addRow([title]).font = { bold: true, size: 12 };
  sheet.addRow(['Reporting Period:', periodLabel]);
  sheet.addRow([
    'Generated At (Asia/Jakarta):',
    new Date().toLocaleString('en-US', { timeZone: 'Asia/Jakarta' }),
  ]);
  sheet.addRow([]);

  if (summaryRows.length > 0) {
    const hdr = sheet.addRow(['Metric', 'Value']);
    hdr.font = { bold: true };
    for (const [label, value] of summaryRows) {
      sheet.addRow([label, value]);
    }
    sheet.addRow([]);
  }

  const headerRow = sheet.addRow(columns.map((c) => c.label));
  headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  headerRow.eachCell((cell) => {
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF4F46E5' },
    };
  });

  for (const row of rows) {
    sheet.addRow(columns.map((c) => row[c.key] ?? ''));
  }

  columns.forEach((c, idx) => {
    sheet.getColumn(idx + 1).width = c.width || 18;
  });

  return workbook.xlsx.writeBuffer();
}
