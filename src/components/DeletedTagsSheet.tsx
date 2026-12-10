import { useMemo, useState } from 'react';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { RotateCcw, Search, Trash2 } from 'lucide-react';
import type { ScannedItem } from '@/hooks/useScannedItems';
import { useDeletedItems, usePermanentlyDeleteItems, useRestoreItems } from '@/hooks/useScannedItems';
import { useToast } from '@/hooks/use-toast';
import { normaliseTag } from '@/lib/erpStock';
import { RECYCLE_BIN_DAYS, daysLeftLabel, daysLeftTone } from '@/lib/recycleBin';

interface DeletedTagsSheetProps {
  sessionId: string;
  activeItems: ScannedItem[];
}

/** Per-session recycle bin for scanned tags that were deleted by mistake. */
export function DeletedTagsSheet({ sessionId, activeItems }: DeletedTagsSheetProps) {
  const { toast } = useToast();
  const [query, setQuery] = useState('');
  const { data: deleted = [] } = useDeletedItems(sessionId);
  const restore = useRestoreItems();
  const purge = usePermanentlyDeleteItems();
  const busy = restore.isPending || purge.isPending;

  const activeTags = useMemo(() => new Set(activeItems.map((i) => normaliseTag(i.tag_number))), [activeItems]);
  const q = normaliseTag(query);
  const visible = q ? deleted.filter((i) => normaliseTag(i.tag_number).includes(q)) : deleted;

  const handleRestore = async (items: ScannedItem[]) => {
    try {
      await restore.mutateAsync({ itemIds: items.map((i) => i.id), sessionId });
      const nowDuplicate = items.filter((i) => activeTags.has(normaliseTag(i.tag_number)));
      toast({
        title: 'Tags Restored',
        description:
          `${items.length} tag${items.length > 1 ? 's' : ''} back in the session.` +
          (nowDuplicate.length
            ? ` ${nowDuplicate.length} of them ${nowDuplicate.length > 1 ? 'were' : 'was'} scanned again already, so check the duplicates.`
            : ''),
      });
    } catch {
      toast({ title: 'Error', description: 'Failed to restore tags', variant: 'destructive' });
    }
  };

  const handlePurge = async (items: ScannedItem[], label: string) => {
    if (!window.confirm(`Permanently delete ${label}? This CANNOT be undone.`)) return;
    try {
      await purge.mutateAsync({ itemIds: items.map((i) => i.id), sessionId });
      toast({ title: 'Permanently Deleted', description: `${items.length} tag${items.length > 1 ? 's' : ''} removed for good.` });
    } catch {
      toast({ title: 'Error', description: 'Failed to delete permanently', variant: 'destructive' });
    }
  };

  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="outline">
          <Trash2 className="h-4 w-4 mr-2" />
          Deleted tags{deleted.length ? ` (${deleted.length})` : ''}
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="w-full sm:max-w-2xl flex flex-col">
        <SheetHeader>
          <SheetTitle>Deleted tags in this session</SheetTitle>
          <SheetDescription>
            Restore a tag deleted by mistake. Deleted tags are kept for {RECYCLE_BIN_DAYS} days. Scanning is paused while this panel is open.
          </SheetDescription>
        </SheetHeader>

        {deleted.length === 0 ? (
          <p className="py-12 text-center text-muted-foreground">No deleted tags in this session.</p>
        ) : (
          <div className="flex-1 flex flex-col gap-3 min-h-0 mt-4">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 min-w-[12rem]">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Find a deleted tag…" className="pl-9" autoComplete="off" />
              </div>
              <Button size="sm" variant="outline" disabled={busy || visible.length === 0} onClick={() => handleRestore(visible)}>
                <RotateCcw className="h-4 w-4 mr-1" />
                Restore {q ? 'shown' : 'all'} ({visible.length})
              </Button>
              <Button size="sm" variant="destructive" disabled={busy || visible.length === 0}
                onClick={() => handlePurge(visible, `${visible.length} deleted tag${visible.length > 1 ? 's' : ''}`)}>
                <Trash2 className="h-4 w-4 mr-1" />
                Delete {q ? 'shown' : 'all'} forever
              </Button>
            </div>

            <div className="border rounded-lg overflow-auto flex-1">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50">
                    <TableHead>Tag</TableHead>
                    <TableHead className="text-right">Gross (g)</TableHead>
                    <TableHead>Deleted</TableHead>
                    <TableHead>Expires</TableHead>
                    <TableHead className="w-40"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {visible.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell className="font-mono font-medium">
                        {item.tag_number}
                        {activeTags.has(normaliseTag(item.tag_number)) && (
                          <Badge variant="outline" className="ml-2 whitespace-nowrap border-amber-500 text-amber-700">scanned again</Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right">{Number(item.gross_weight).toFixed(2)}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">{new Date(item.deleted_at!).toLocaleString()}</TableCell>
                      <TableCell>
                        <Badge className={daysLeftTone(item.deleted_at!)}>{daysLeftLabel(item.deleted_at!)}</Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          <Button size="sm" variant="ghost" disabled={busy} onClick={() => handleRestore([item])}>
                            <RotateCcw className="h-4 w-4 mr-1" />Restore
                          </Button>
                          <Button size="icon" variant="ghost" className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                            disabled={busy} aria-label={`Delete ${item.tag_number} forever`}
                            onClick={() => handlePurge([item], item.tag_number)}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
