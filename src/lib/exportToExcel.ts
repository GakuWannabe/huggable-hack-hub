import type { ScannedItem } from '@/hooks/useScannedItems';

export function exportToExcel(items: ScannedItem[], sessionName: string) {
  // Create CSV content
  const headers = ['Tag Number', 'Gross Weight (g)', 'Net Weight (g)', 'Pieces', 'Scanned At'];
  
  const rows = items.map(item => [
    item.tag_number,
    item.gross_weight.toString(),
    item.net_weight.toString(),
    item.pieces.toString(),
    new Date(item.scanned_at).toLocaleString(),
  ]);

  // Add summary row
  const totalGross = items.reduce((sum, item) => sum + Number(item.gross_weight), 0);
  const totalNet = items.reduce((sum, item) => sum + Number(item.net_weight), 0);
  const totalPieces = items.reduce((sum, item) => sum + item.pieces, 0);
  
  rows.push([]); // Empty row
  rows.push(['TOTAL', totalGross.toFixed(2), totalNet.toFixed(2), totalPieces.toString(), '']);

  const csvContent = [
    headers.join(','),
    ...rows.map(row => row.join(',')),
  ].join('\n');

  // Create and download file
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  
  link.setAttribute('href', url);
  link.setAttribute('download', `${sessionName.replace(/\s+/g, '_')}_inventory_${new Date().toISOString().split('T')[0]}.csv`);
  link.style.visibility = 'hidden';
  
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
