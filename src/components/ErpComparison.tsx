import { useMemo, useRef, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Download, FileSpreadsheet, RefreshCw, Trash2, Upload, X } from 'lucide-react';
import type { ScannedItem } from '@/hooks/useScannedItems';
import {
  compareWithStock,
  exportComparisonCsv,
  parseErpStockFile,
  type ErpStockFile,
} from '@/lib/erpStock';
import { useToast } from '@/hooks/use-toast';

interface ErpComparisonProps {
  sessionName: string;
  items: ScannedItem[];
  stock: ErpStockFile | null;
  onStockChange: (stock: ErpStockFile | null) => void;
  onDeleteItems: (itemIds: string[]) => Promise<void>;
}

const fmt = (n: number) => n.toFixed(2);

export function ErpComparison({ sessionName, items, stock, onStockChange, onDeleteItems }: ErpComparisonProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const [busy, setBusy] = useState(false);

  const result = useMemo(() => (stock ? compareWithStock(stock.rows, items) : null), [stock, items]);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const parsed = await parseErpStockFile(file);
      onStockChange(parsed);
      const inStock = parsed.rows.filter((r) => r.status === 'stock').length;
      toast({
        title: 'ERP stock loaded',
        description: `${parsed.rows.length} tags in file, ${inStock} currently in stock.`,
      });
    } catch (err) {
      toast({
        title: 'Could not read stock file',
        description: err instanceof Error ? err.message : String(err),
        variant: 'destructive',
      });
    }
  };

  const remove = async (ids: string[], label: string) => {
    if (!window.confirm(`Remove ${ids.length} scan${ids.length > 1 ? 's' : ''} of ${label} from this session?`)) return;
    setBusy(true);
    try {
      await onDeleteItems(ids);
    } finally {
      setBusy(false);
    }
  };

  const fileInput = (
    <input ref={fileRef} type="file" accept=".xls,.txt,.tsv,.csv" className="hidden" onChange={handleFile} />
  );

  if (!stock || !result) {
    return (
      <Card>
        <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
          <div className="flex items-center gap-3">
            <FileSpreadsheet className="h-6 w-6 text-primary" />
            <div>
              <p className="font-medium text-foreground">Check against ERP stock</p>
              <p className="text-sm text-muted-foreground">
                Upload the stock list exported from Prime to see what's still pending and what was scanned by mistake.
              </p>
            </div>
          </div>
          <Button variant="outline" onClick={() => fileRef.current?.click()}>
            <Upload className="h-4 w-4 mr-2" />
            Upload ERP stock (.xls)
          </Button>
          {fileInput}
        </CardContent>
      </Card>
    );
  }

  const wrongCount = result.notInList.length + result.issued.length + result.cancelled.length;
  const pendingGross = result.pending.reduce((s, r) => s + r.gross, 0);
  const pendingPcs = result.pending.reduce((s, r) => s + r.pieces, 0);
  const extraScans = result.duplicates.reduce((s, d) => s + d.scans.length - 1, 0);

  const tiles = [
    { label: 'In ERP stock', value: result.inStockTotal, tone: 'text-foreground' },
    { label: 'Scanned & matched', value: result.matched.length, tone: 'text-green-600' },
    { label: 'Pending (not scanned)', value: result.pending.length, tone: result.pending.length ? 'text-amber-600' : 'text-green-600' },
    { label: 'Scanned by mistake', value: wrongCount, tone: wrongCount ? 'text-destructive' : 'text-green-600' },
    { label: 'Duplicate scans', value: result.duplicates.length, tone: result.duplicates.length ? 'text-destructive' : 'text-green-600' },
    { label: 'Weight mismatch', value: result.weightMismatch.length, tone: result.weightMismatch.length ? 'text-amber-600' : 'text-green-600' },
  ];

  const empty = (text: string) => <p className="py-6 text-center text-sm text-muted-foreground">{text}</p>;

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <CardTitle className="text-lg">ERP stock check</CardTitle>
            <p className="text-sm text-muted-foreground">
              {stock.fileName} · loaded {new Date(stock.loadedAt).toLocaleString()} · updates live as you scan
            </p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => exportComparisonCsv(result, sessionName)}>
              <Download className="h-4 w-4 mr-2" />
              Export report
            </Button>
            <Button variant="outline" size="sm" onClick={() => fileRef.current?.click()}>
              <RefreshCw className="h-4 w-4 mr-2" />
              Replace file
            </Button>
            <Button variant="ghost" size="icon" className="h-9 w-9" onClick={() => onStockChange(null)} aria-label="Remove stock file">
              <X className="h-4 w-4" />
            </Button>
            {fileInput}
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          {tiles.map((t) => (
            <div key={t.label} className="rounded-lg border p-3">
              <p className="text-xs text-muted-foreground">{t.label}</p>
              <p className={`text-2xl font-bold ${t.tone}`}>{t.value}</p>
            </div>
          ))}
        </div>

        <Tabs defaultValue="pending">
          <TabsList className="flex-wrap h-auto">
            <TabsTrigger value="pending">Pending ({result.pending.length})</TabsTrigger>
            <TabsTrigger value="mistake">Scanned by mistake ({wrongCount})</TabsTrigger>
            <TabsTrigger value="dupes">Duplicates ({result.duplicates.length})</TabsTrigger>
            <TabsTrigger value="weight">Weight mismatch ({result.weightMismatch.length})</TabsTrigger>
          </TabsList>

          <TabsContent value="pending">
            {result.pending.length === 0 ? (
              empty('Every tag in ERP stock has been scanned. 🎉')
            ) : (
              <>
                <p className="text-sm text-muted-foreground mb-2">
                  In stock as per ERP but not scanned yet: {result.pending.length} tags · {pendingPcs} pcs · {fmt(pendingGross)} g gross
                </p>
                <div className="border rounded-lg max-h-[28rem] overflow-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-muted/50">
                        <TableHead>Tag</TableHead>
                        <TableHead>Narration</TableHead>
                        <TableHead>Code</TableHead>
                        <TableHead className="text-right">Gross (g)</TableHead>
                        <TableHead className="text-right">Net (g)</TableHead>
                        <TableHead className="text-right">Pcs</TableHead>
                        <TableHead>Received</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {result.pending.map((r) => (
                        <TableRow key={r.tag}>
                          <TableCell className="font-mono font-medium">{r.tag}</TableCell>
                          <TableCell>{r.narration}</TableCell>
                          <TableCell className="text-muted-foreground">{r.code}</TableCell>
                          <TableCell className="text-right">{fmt(r.gross)}</TableCell>
                          <TableCell className="text-right">{r.net.toFixed(3)}</TableCell>
                          <TableCell className="text-right">{r.pieces}</TableCell>
                          <TableCell className="text-muted-foreground text-sm">{r.receivedDate}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </>
            )}
          </TabsContent>

          <TabsContent value="mistake">
            {wrongCount === 0 ? (
              empty('No wrong scans. Every scanned tag is in ERP stock.')
            ) : (
              <div className="border rounded-lg max-h-[28rem] overflow-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/50">
                      <TableHead>Tag</TableHead>
                      <TableHead>Problem</TableHead>
                      <TableHead>Narration</TableHead>
                      <TableHead className="text-right">Scanned gross (g)</TableHead>
                      <TableHead className="w-24"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {result.notInList.map((scans) => (
                      <TableRow key={scans[0].id}>
                        <TableCell className="font-mono font-medium">{scans[0].tag_number}</TableCell>
                        <TableCell className="text-destructive">Not in this ERP stock list</TableCell>
                        <TableCell />
                        <TableCell className="text-right">{fmt(Number(scans[0].gross_weight))}</TableCell>
                        <TableCell>
                          <Button size="sm" variant="ghost" className="text-destructive" disabled={busy}
                            onClick={() => remove(scans.map((s) => s.id), scans[0].tag_number)}>
                            <Trash2 className="h-4 w-4 mr-1" />Remove
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                    {[...result.issued, ...result.cancelled].map(({ row, scans }) => (
                      <TableRow key={scans[0].id}>
                        <TableCell className="font-mono font-medium">{scans[0].tag_number}</TableCell>
                        <TableCell className="text-destructive">
                          {row.status === 'issued' ? `Sold/issued in ERP${row.issuedDate ? ` on ${row.issuedDate}` : ''}` : 'Cancelled tag in ERP'}
                        </TableCell>
                        <TableCell>{row.narration}</TableCell>
                        <TableCell className="text-right">{fmt(Number(scans[0].gross_weight))}</TableCell>
                        <TableCell>
                          <Button size="sm" variant="ghost" className="text-destructive" disabled={busy}
                            onClick={() => remove(scans.map((s) => s.id), scans[0].tag_number)}>
                            <Trash2 className="h-4 w-4 mr-1" />Remove
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </TabsContent>

          <TabsContent value="dupes">
            {result.duplicates.length === 0 ? (
              empty('No tag was scanned twice.')
            ) : (
              <>
                <div className="flex items-center justify-between mb-2">
                  <p className="text-sm text-muted-foreground">
                    {result.duplicates.length} tags scanned more than once ({extraScans} extra scans counted in the totals).
                  </p>
                  <Button size="sm" variant="outline" disabled={busy}
                    onClick={() => remove(result.duplicates.flatMap((d) => sortOldestFirst(d.scans).slice(1).map((s) => s.id)), 'all duplicate tags (keeping the first scan of each)')}>
                    Remove all extra scans
                  </Button>
                </div>
                <div className="border rounded-lg max-h-[28rem] overflow-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-muted/50">
                        <TableHead>Tag</TableHead>
                        <TableHead className="text-right">Times scanned</TableHead>
                        <TableHead>Scan times</TableHead>
                        <TableHead className="w-32"></TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {result.duplicates.map((d) => {
                        const sorted = sortOldestFirst(d.scans);
                        return (
                          <TableRow key={d.tag}>
                            <TableCell className="font-mono font-medium">{d.tag}</TableCell>
                            <TableCell className="text-right">{d.scans.length}</TableCell>
                            <TableCell className="text-sm text-muted-foreground">
                              {sorted.map((s) => new Date(s.scanned_at).toLocaleTimeString()).join(', ')}
                            </TableCell>
                            <TableCell>
                              <Button size="sm" variant="ghost" className="text-destructive" disabled={busy}
                                onClick={() => remove(sorted.slice(1).map((s) => s.id), `${d.tag} (keeping the first scan)`)}>
                                Remove extra
                              </Button>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              </>
            )}
          </TabsContent>

          <TabsContent value="weight">
            {result.weightMismatch.length === 0 ? (
              empty('Every matched tag has the same gross weight as ERP.')
            ) : (
              <div className="border rounded-lg max-h-[28rem] overflow-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/50">
                      <TableHead>Tag</TableHead>
                      <TableHead>Narration</TableHead>
                      <TableHead className="text-right">ERP gross (g)</TableHead>
                      <TableHead className="text-right">QR gross (g)</TableHead>
                      <TableHead className="text-right">Difference (g)</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {result.weightMismatch.map((w) => (
                      <TableRow key={w.row.tag}>
                        <TableCell className="font-mono font-medium">{w.row.tag}</TableCell>
                        <TableCell>{w.row.narration}</TableCell>
                        <TableCell className="text-right">{fmt(w.row.gross)}</TableCell>
                        <TableCell className="text-right">{fmt(Number(w.scan.gross_weight))}</TableCell>
                        <TableCell className={`text-right font-medium ${w.diff < 0 ? 'text-destructive' : 'text-amber-600'}`}>
                          {w.diff > 0 ? '+' : ''}{fmt(w.diff)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}

function sortOldestFirst(scans: ScannedItem[]) {
  return [...scans].sort((a, b) => a.scanned_at.localeCompare(b.scanned_at));
}
