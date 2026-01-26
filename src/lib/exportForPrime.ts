import type { ScannedItem } from '@/hooks/useScannedItems';

export function exportForPrime(items: ScannedItem[], sessionName: string) {
  // Format each item as the original QR code format:
  // tagNumber,purity,grossWeight,netWeight,pieces,makingCharges,chargeType,,,,vendor,,,,,,,,,
  const lines = items.map(item => {
    const parts = [
      item.tag_number,
      item.purity || '916',
      Number(item.gross_weight).toFixed(2),
      Number(item.net_weight).toFixed(2),
      item.pieces.toString(),
      Number(item.making_charges || 0).toFixed(0),
      item.charge_type || '%',
      '', '', '', // Empty fields before vendor
      item.vendor || '',
      '', '', '', '', '', '', '', '', '' // Empty trailing fields
    ];
    return parts.join(',');
  });

  const content = lines.join('\n');

  // Create and download as .txt file (notepad)
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8;' });
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);
  
  link.setAttribute('href', url);
  link.setAttribute('download', `${sessionName.replace(/\s+/g, '_')}_prime_export_${new Date().toISOString().split('T')[0]}.txt`);
  link.style.visibility = 'hidden';
  
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
