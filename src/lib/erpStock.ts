import type { ScannedItem } from '@/hooks/useScannedItems';

/**
 * One row of the Prime ERP stock export (the ".xls" that is really a
 * tab-separated text file with columns like COMPCODE, IC, ser_no, gw, nw, cmd ...).
 */
export interface ErpStockRow {
  tag: string;          // display tag, e.g. WCH1035
  keys: string[];       // normalised keys this row can be matched by
  narration: string;
  gross: number;
  net: number;
  pieces: number;
  purity: string;
  code: string;         // the "sc" column
  status: 'stock' | 'issued' | 'cancelled';
  cmd: string;
  receivedDate: string;
  issuedDate: string;
}

export interface ErpStockFile {
  fileName: string;
  loadedAt: string;
  rows: ErpStockRow[];
}

/** Uppercase, keep only letters/digits, drop leading zeros of the number part. */
export function normaliseTag(raw: string): string {
  const s = (raw || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  return s.replace(/^([A-Z]*)0+(\d)/, '$1$2');
}

function cleanCell(v: string | undefined): string {
  let s = (v ?? '').trim();
  // Prime writes some values as Excel formulas: =("916")
  const m = s.match(/^=\(?"(.*)"\)?$/);
  if (m) s = m[1];
  return s.replace(/^"(.*)"$/, '$1').trim();
}

function num(v: string | undefined): number {
  const n = parseFloat(cleanCell(v));
  return isNaN(n) ? 0 : n;
}

/** Reads the ERP export. Accepts the tab-separated .xls Prime produces, or a CSV with the same columns. */
export async function parseErpStockFile(file: File): Promise<ErpStockFile> {
  const buf = new Uint8Array(await file.arrayBuffer());
  const isBinaryExcel =
    (buf[0] === 0xd0 && buf[1] === 0xcf) || (buf[0] === 0x50 && buf[1] === 0x4b);
  if (isBinaryExcel) {
    throw new Error(
      'This file was re-saved in Excel format. Please use the stock file exactly as exported from Prime (not opened and saved in Excel), or save it as "Text (Tab delimited)".'
    );
  }

  const text = new TextDecoder('windows-1252').decode(buf);
  const lines = text.split(/\r?\n/).filter((l) => l.trim() !== '');
  if (lines.length < 2) throw new Error('The stock file is empty.');

  const delimiter = lines[0].includes('\t') ? '\t' : ',';
  const header = lines[0].split(delimiter).map((h) => cleanCell(h).toLowerCase());
  const col = (name: string) => header.indexOf(name.toLowerCase());

  const iIC = col('IC');
  const iSer = col('ser_no');
  if (iIC < 0 || iSer < 0) {
    throw new Error('Could not find the "IC" and "ser_no" columns. Is this the Prime stock export?');
  }
  const iComp = col('COMPCODE');
  const iBarcode = col('BARCODE');
  const iImage = col('image');
  const iGw = col('gw');
  const iNw = col('nw');
  const iPcs = col('pcs');
  const iNarr = col('NARRATION');
  const iPurity = col('purity');
  const iSc = col('sc');
  const iCmd = col('cmd');
  const iRdate = col('rdate');
  const iIdate = col('idate');

  const rows: ErpStockRow[] = [];
  for (const line of lines.slice(1)) {
    const c = line.split(delimiter);
    const ic = cleanCell(c[iIC]);
    const ser = cleanCell(c[iSer]);
    if (!ic && !ser) continue;

    const comp = iComp >= 0 ? cleanCell(c[iComp]) : '';
    const tag = `${ic}${ser}`;
    const keys = new Set<string>([normaliseTag(tag)]);
    if (comp) keys.add(normaliseTag(comp + tag));
    if (iBarcode >= 0 && cleanCell(c[iBarcode])) keys.add(normaliseTag(cleanCell(c[iBarcode])));
    if (iImage >= 0 && cleanCell(c[iImage])) keys.add(normaliseTag(cleanCell(c[iImage])));

    const cmd = iCmd >= 0 ? cleanCell(c[iCmd]).toUpperCase() : '';
    const issuedDate = iIdate >= 0 ? cleanCell(c[iIdate]) : '';
    // Prime cmd: M = in stock, D = issued / sold (has an issue date), C = cancelled tag
    const status: ErpStockRow['status'] =
      cmd === 'C' ? 'cancelled' : cmd === 'D' || issuedDate ? 'issued' : 'stock';

    rows.push({
      tag,
      keys: [...keys].filter(Boolean),
      narration: iNarr >= 0 ? cleanCell(c[iNarr]) : '',
      gross: iGw >= 0 ? num(c[iGw]) : 0,
      net: iNw >= 0 ? num(c[iNw]) : 0,
      pieces: iPcs >= 0 ? num(c[iPcs]) || 1 : 1,
      purity: iPurity >= 0 ? cleanCell(c[iPurity]) : '',
      code: iSc >= 0 ? cleanCell(c[iSc]) : '',
      status,
      cmd,
      receivedDate: iRdate >= 0 ? cleanCell(c[iRdate]) : '',
      issuedDate,
    });
  }

  if (rows.length === 0) throw new Error('No tags found in the stock file.');
  return { fileName: file.name, loadedAt: new Date().toISOString(), rows };
}

export function buildStockIndex(rows: ErpStockRow[]): Map<string, ErpStockRow> {
  const index = new Map<string, ErpStockRow>();
  // Exact IC+ser_no keys win over the alternative keys
  for (const r of rows) index.set(r.keys[0], r);
  for (const r of rows) for (const k of r.keys.slice(1)) if (!index.has(k)) index.set(k, r);
  return index;
}

export interface MatchedScan {
  row: ErpStockRow;
  scans: ScannedItem[];
}

export interface StockComparison {
  inStockTotal: number;
  matched: MatchedScan[];                 // in stock and scanned
  pending: ErpStockRow[];                 // in stock, not scanned yet
  notInList: ScannedItem[][];             // scanned, tag not in the ERP file at all (grouped by tag)
  issued: MatchedScan[];                  // scanned, but ERP says sold/issued
  cancelled: MatchedScan[];               // scanned, but ERP says tag cancelled
  duplicates: { tag: string; scans: ScannedItem[] }[]; // same tag scanned more than once
  weightMismatch: { row: ErpStockRow; scan: ScannedItem; diff: number }[];
}

export function compareWithStock(rows: ErpStockRow[], items: ScannedItem[]): StockComparison {
  const index = buildStockIndex(rows);

  const byTag = new Map<string, ScannedItem[]>();
  for (const item of items) {
    const k = normaliseTag(item.tag_number);
    const list = byTag.get(k);
    if (list) list.push(item);
    else byTag.set(k, [item]);
  }

  const scannedRows = new Map<ErpStockRow, ScannedItem[]>();
  const notInList: ScannedItem[][] = [];
  const duplicates: StockComparison['duplicates'] = [];

  for (const [k, scans] of byTag) {
    if (scans.length > 1) duplicates.push({ tag: scans[0].tag_number, scans });
    const row = index.get(k);
    if (!row) {
      notInList.push(scans);
      continue;
    }
    const existing = scannedRows.get(row);
    scannedRows.set(row, existing ? existing.concat(scans) : scans);
  }

  const matched: MatchedScan[] = [];
  const issued: MatchedScan[] = [];
  const cancelled: MatchedScan[] = [];
  const weightMismatch: StockComparison['weightMismatch'] = [];
  for (const [row, scans] of scannedRows) {
    const m = { row, scans };
    if (row.status === 'stock') {
      matched.push(m);
      const diff = Number(scans[0].gross_weight) - row.gross;
      if (Math.abs(diff) >= 0.01) weightMismatch.push({ row, scan: scans[0], diff });
    } else if (row.status === 'issued') issued.push(m);
    else cancelled.push(m);
  }

  const inStock = rows.filter((r) => r.status === 'stock');
  const pending = inStock.filter((r) => !scannedRows.has(r));

  return {
    inStockTotal: inStock.length,
    matched,
    pending,
    notInList,
    issued,
    cancelled,
    duplicates,
    weightMismatch,
  };
}

/** What to warn about the moment a tag is scanned. */
export function checkScanAgainstStock(
  index: Map<string, ErpStockRow>,
  tag: string
): { level: 'ok' | 'warn'; message?: string } {
  const row = index.get(normaliseTag(tag));
  if (!row) return { level: 'warn', message: `${tag} is NOT in the ERP stock list` };
  if (row.status === 'issued')
    return { level: 'warn', message: `${tag} is marked SOLD/ISSUED in ERP${row.issuedDate ? ` on ${row.issuedDate}` : ''}` };
  if (row.status === 'cancelled') return { level: 'warn', message: `${tag} is a CANCELLED tag in ERP` };
  return { level: 'ok' };
}

export function exportComparisonCsv(c: StockComparison, sessionName: string) {
  const esc = (v: string | number) => {
    const s = String(v ?? '');
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const out: (string | number)[][] = [
    ['Section', 'Tag', 'Narration', 'ERP Gross (g)', 'ERP Net (g)', 'Scanned Gross (g)', 'Times Scanned', 'Note'],
  ];
  for (const r of c.pending) out.push(['Pending - not scanned', r.tag, r.narration, r.gross, r.net, '', 0, '']);
  for (const s of c.notInList)
    out.push(['Scanned - not in ERP list', s[0].tag_number, '', '', '', s[0].gross_weight, s.length, '']);
  for (const m of c.issued)
    out.push(['Scanned - sold/issued in ERP', m.row.tag, m.row.narration, m.row.gross, m.row.net, m.scans[0].gross_weight, m.scans.length, m.row.issuedDate]);
  for (const m of c.cancelled)
    out.push(['Scanned - cancelled in ERP', m.row.tag, m.row.narration, m.row.gross, m.row.net, m.scans[0].gross_weight, m.scans.length, '']);
  for (const d of c.duplicates)
    out.push(['Duplicate scan', d.tag, '', '', '', d.scans[0].gross_weight, d.scans.length, '']);
  for (const w of c.weightMismatch)
    out.push(['Weight mismatch', w.row.tag, w.row.narration, w.row.gross, w.row.net, w.scan.gross_weight, 1, `diff ${w.diff.toFixed(2)} g`]);
  for (const m of c.matched)
    out.push(['Matched', m.row.tag, m.row.narration, m.row.gross, m.row.net, m.scans[0].gross_weight, m.scans.length, '']);

  const csv = out.map((r) => r.map(esc).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${sessionName.replace(/\s+/g, '_')}_stock_check_${new Date().toISOString().split('T')[0]}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
