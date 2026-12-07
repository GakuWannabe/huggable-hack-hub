import { useCallback, useEffect, useMemo, useState } from 'react';
import { buildStockIndex, type ErpStockFile } from '@/lib/erpStock';

const keyFor = (sessionId: string) => `erp-stock:${sessionId}`;

/** Keeps the uploaded ERP stock list for a session on this PC, so it survives a page reload. */
export function useErpStock(sessionId: string) {
  const [stock, setStockState] = useState<ErpStockFile | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(keyFor(sessionId));
      setStockState(raw ? (JSON.parse(raw) as ErpStockFile) : null);
    } catch {
      setStockState(null);
    }
  }, [sessionId]);

  const setStock = useCallback(
    (file: ErpStockFile | null) => {
      setStockState(file);
      try {
        if (file) localStorage.setItem(keyFor(sessionId), JSON.stringify(file));
        else localStorage.removeItem(keyFor(sessionId));
      } catch {
        // storage full or blocked: keep it in memory for this visit only
      }
    },
    [sessionId]
  );

  const index = useMemo(() => (stock ? buildStockIndex(stock.rows) : null), [stock]);

  return { stock, index, setStock };
}
