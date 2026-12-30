import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import ExcelJS from 'exceljs';
import { buildList, readDetails } from './clean.mjs';

const store = JSON.parse(readFileSync('data/store.json', 'utf8'));
const book = new ExcelJS.Workbook();
await book.xlsx.readFile('data/medicines.xlsx');

const value = (v) => {
  if (v && typeof v === 'object' && !(v instanceof Date)) {
    if ('result' in v) return v.result;
    if ('richText' in v) return v.richText.map((r) => r.text).join('');
    if ('text' in v) return v.text;
    if ('error' in v) return undefined;
  }
  return v;
};
const sheet = book.worksheets[0];
const rows = [];
for (let r = 1; r <= sheet.rowCount; r++) {
  const row = [];
  for (let c = 1; c <= sheet.columnCount; c++) row.push(value(sheet.getRow(r).getCell(c).value));
  rows.push(row);
}

const today = new Date(Date.now() + 5.5 * 36e5).toISOString().slice(0, 10); // India date
const { medicines, held, check } = buildList(rows, { today, showPurchasePrice: store.showPurchasePrice, details: readDetails(readFileSync('data/medicine-details.csv', 'utf8')) });
if (!medicines.length) throw new Error('No medicines could be published from data/medicines.xlsx.');

mkdirSync('src/generated', { recursive: true });
writeFileSync('src/generated/medicines.json', JSON.stringify(medicines));
const show = (list) => list.map((p) => `- ${p.line ? `Row ${p.line}: ` : ''}${p.name}: ${p.why}`).join('\n') || '- None';
writeFileSync('medicine-report.md', `# Medicine list check, ${today}\n\n${medicines.length} medicines published.\n\n## Held back from the site (${held.length})\n\n${show(held)}\n\n## Published, but please check (${check.length})\n\n${show(check)}\n`);
console.log(`${medicines.length} medicines published, ${held.length} rows held back, ${check.length} to check. See medicine-report.md`);
