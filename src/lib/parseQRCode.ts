export interface ParsedQRData {
  tagNumber: string;
  purity: string;
  grossWeight: number;
  netWeight: number;
  pieces: number;
  makingCharges: number;
  chargeType: string;
  vendor: string;
}

export function parseQRCode(rawData: string): ParsedQRData | null {
  if (!rawData || typeof rawData !== 'string') {
    return null;
  }

  // Split by comma
  const parts = rawData.split(',');
  
  if (parts.length < 11) {
    return null;
  }

  const tagNumber = parts[0]?.trim();
  const purity = parts[1]?.trim();
  const grossWeight = parseFloat(parts[2]?.trim());
  const netWeight = parseFloat(parts[3]?.trim());
  const pieces = parseInt(parts[4]?.trim(), 10);
  const makingCharges = parseFloat(parts[5]?.trim());
  const chargeType = parts[6]?.trim() || '';
  
  // Vendor is at index 10 (after several empty fields)
  const vendor = parts[10]?.trim() || '';

  // Validate required fields
  if (!tagNumber || isNaN(grossWeight) || isNaN(netWeight) || isNaN(pieces)) {
    return null;
  }

  return {
    tagNumber,
    purity: purity || '',
    grossWeight,
    netWeight,
    pieces: pieces || 1,
    makingCharges: isNaN(makingCharges) ? 0 : makingCharges,
    chargeType,
    vendor,
  };
}
