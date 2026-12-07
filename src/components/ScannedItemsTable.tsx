import { useMemo, useState } from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Search, Trash2, X } from 'lucide-react';
import type { ScannedItem } from '@/hooks/useScannedItems';
import { normaliseTag, type ErpStockRow } from '@/lib/erpStock';
import { parseQRCode } from '@/lib/parseQRCode';

interface ScannedItemsTableProps {
  items: ScannedItem[];
  duplicateTagNumber: string | null;
  onDelete: (itemId: string) => void;
  stockIndex?: Map<string, ErpStockRow> | null;
  /** If the QR gun fires while the search box has focus, the scan is passed on here instead of being lost. */
  onScan?: (data: ReturnType<typeof parseQRCode>) => void;
}

function ErpBadge({ row }: { row: ErpStockRow | undefined }) {
  if (!row) return <Badge variant="destructive">Not in ERP</Badge>;
  if (row.status === 'issued') return <Badge variant="destructive">Sold/Issued</Badge>;
  if (row.status === 'cancelled') return <Badge variant="destructive">Cancelled</Badge>;
  return <Badge className="bg-green-600 hover:bg-green-600">In stock</Badge>;
}

export function ScannedItemsTable({ items, duplicateTagNumber, onDelete, stockIndex, onScan }: ScannedItemsTableProps) {
  const [query, setQuery] = useState('');

  const counts = useMemo(() => {
    const m = new Map<string, number>();
    for (const i of items) {
      const k = normaliseTag(i.tag_number);
      m.set(k, (m.get(k) ?? 0) + 1);
    }
    return m;
  }, [items]);

  const serials = useMemo(() => {
    const m = new Map<string, number>();
    items.forEach((i, idx) => m.set(i.id, items.length - idx));
    return m;
  }, [items]);

  const q = normaliseTag(query);
  const visible = q ? items.filter((i) => normaliseTag(i.tag_number).includes(q)) : items;

  const handleSearchKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      setQuery('');
      (e.target as HTMLInputElement).blur();
    }
    // QR data always contains commas: that's a scan, not a search
    if (e.key === 'Enter' && query.includes(',') && onScan) {
      e.preventDefault();
      onScan(parseQRCode(query.trim()));
      setQuery('');
      (e.target as HTMLInputElement).blur();
    }
  };

  if (items.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        <p className="text-lg">No items scanned yet</p>
        <p className="text-sm">Start scanning QR codes to see them here</p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleSearchKey}
          placeholder="Find a tag to check or delete…"
          className="pl-9 pr-9"
          autoComplete="off"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
            aria-label="Clear search"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>
      {q && (
        <p className="text-sm text-muted-foreground">
          {visible.length} of {items.length} items match. Press Esc to go back to scanning.
        </p>
      )}

      <div className="border rounded-lg overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50">
              <TableHead className="w-12 text-right">#</TableHead>
              <TableHead className="font-semibold">Tag Number</TableHead>
              {stockIndex && <TableHead className="font-semibold">ERP</TableHead>}
              <TableHead className="font-semibold text-right">Gross Weight (g)</TableHead>
              <TableHead className="font-semibold text-right">Net Weight (g)</TableHead>
              <TableHead className="font-semibold text-right">Pieces</TableHead>
              <TableHead className="font-semibold text-right">Time</TableHead>
              <TableHead className="w-12"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {visible.map((item) => {
              const key = normaliseTag(item.tag_number);
              const isHighlighted = item.tag_number === duplicateTagNumber;
              const isRepeat = (counts.get(key) ?? 0) > 1;
              const serial = serials.get(item.id);
              return (
                <TableRow
                  key={item.id}
                  className={`${isHighlighted ? 'bg-yellow-500/20 animate-pulse' : isRepeat ? 'bg-amber-500/10' : item === items[0] ? 'bg-green-500/10' : ''}`}
                >
                  <TableCell className="text-right text-muted-foreground text-sm">{serial}</TableCell>
                  <TableCell className="font-mono font-medium">
                    {item.tag_number}
                    {isRepeat && <Badge variant="outline" className="ml-2 border-amber-500 text-amber-700">×{counts.get(key)}</Badge>}
                  </TableCell>
                  {stockIndex && (
                    <TableCell>
                      <ErpBadge row={stockIndex.get(key)} />
                    </TableCell>
                  )}
                  <TableCell className="text-right">{Number(item.gross_weight).toFixed(2)}</TableCell>
                  <TableCell className="text-right">{Number(item.net_weight).toFixed(2)}</TableCell>
                  <TableCell className="text-right">{item.pieces}</TableCell>
                  <TableCell className="text-right text-muted-foreground text-sm">
                    {new Date(item.scanned_at).toLocaleTimeString()}
                  </TableCell>
                  <TableCell>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => onDelete(item.id)}
                      className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                      aria-label={`Delete ${item.tag_number}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
