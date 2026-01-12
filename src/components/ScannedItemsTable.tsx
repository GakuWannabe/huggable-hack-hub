import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Trash2 } from 'lucide-react';
import type { ScannedItem } from '@/hooks/useScannedItems';

interface ScannedItemsTableProps {
  items: ScannedItem[];
  duplicateTagNumber: string | null;
  onDelete: (itemId: string) => void;
}

export function ScannedItemsTable({ items, duplicateTagNumber, onDelete }: ScannedItemsTableProps) {
  if (items.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        <p className="text-lg">No items scanned yet</p>
        <p className="text-sm">Start scanning QR codes to see them here</p>
      </div>
    );
  }

  return (
    <div className="border rounded-lg overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/50">
            <TableHead className="font-semibold">Tag Number</TableHead>
            <TableHead className="font-semibold text-right">Gross Weight (g)</TableHead>
            <TableHead className="font-semibold text-right">Net Weight (g)</TableHead>
            <TableHead className="font-semibold text-right">Pieces</TableHead>
            <TableHead className="font-semibold text-right">Time</TableHead>
            <TableHead className="w-12"></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((item, index) => {
            const isDuplicate = item.tag_number === duplicateTagNumber;
            return (
              <TableRow 
                key={item.id} 
                className={`${isDuplicate ? 'bg-yellow-500/20 animate-pulse' : index === 0 ? 'bg-green-500/10' : ''}`}
              >
                <TableCell className="font-mono font-medium">{item.tag_number}</TableCell>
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
  );
}
