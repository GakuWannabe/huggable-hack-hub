import { useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Download, CheckCircle, FileText, Play } from 'lucide-react';
import { useCountingSessions, useCompleteSession, useReopenSession } from '@/hooks/useCountingSessions';
import { useScannedItems, useAddScannedItem, useDeleteScannedItem } from '@/hooks/useScannedItems';
import { ScannerInput } from '@/components/ScannerInput';
import { SummaryStats } from '@/components/SummaryStats';
import { ScannedItemsTable } from '@/components/ScannedItemsTable';
import { DuplicateDialog } from '@/components/DuplicateDialog';
import { ErpComparison } from '@/components/ErpComparison';
import { DeletedTagsSheet } from '@/components/DeletedTagsSheet';
import { useErpStock } from '@/hooks/useErpStock';
import { checkScanAgainstStock } from '@/lib/erpStock';
import { exportToExcel } from '@/lib/exportToExcel';
import { exportForPrime } from '@/lib/exportForPrime';
import { useToast } from '@/hooks/use-toast';
import type { ParsedQRData } from '@/lib/parseQRCode';

export default function CountingSession() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [duplicateData, setDuplicateData] = useState<ParsedQRData | null>(null);
  const [highlightedTag, setHighlightedTag] = useState<string | null>(null);

  const { data: sessions } = useCountingSessions();
  const session = sessions?.find((s) => s.id === sessionId);

  const { data: items = [] } = useScannedItems(sessionId || '');
  const addItem = useAddScannedItem();
  const deleteItem = useDeleteScannedItem();
  const completeSession = useCompleteSession();
  const reopenSession = useReopenSession();
  const { stock, index: stockIndex, setStock } = useErpStock(sessionId || '');

  const handleScan = useCallback((data: ParsedQRData | null) => {
    if (!data || !sessionId) {
      toast({
        title: 'Invalid QR Code',
        description: 'Could not parse the scanned data. Please try again.',
        variant: 'destructive',
      });
      return;
    }

    // Check for duplicates
    const isDuplicate = items.some((item) => item.tag_number === data.tagNumber);
    
    if (isDuplicate) {
      setDuplicateData(data);
      setHighlightedTag(data.tagNumber);
      return;
    }

    addItemToSession(data);
  }, [items, sessionId, stockIndex]);

  const addItemToSession = async (data: ParsedQRData) => {
    if (!sessionId) return;

    try {
      await addItem.mutateAsync({
        session_id: sessionId,
        tag_number: data.tagNumber,
        gross_weight: data.grossWeight,
        net_weight: data.netWeight,
        pieces: data.pieces,
        purity: data.purity,
        making_charges: data.makingCharges,
        charge_type: data.chargeType,
        vendor: data.vendor,
      });

      const check = stockIndex ? checkScanAgainstStock(stockIndex, data.tagNumber) : { level: 'ok' as const };
      if (check.level === 'warn') {
        playWarningBeep();
        toast({
          title: '⚠ Check this piece',
          description: `${check.message}. It was added; remove it if it doesn't belong here.`,
          variant: 'destructive',
        });
      } else {
        toast({
          title: 'Item Scanned',
          description: `Added ${data.tagNumber} (${data.pieces} pc${data.pieces > 1 ? 's' : ''})`,
        });
      }

      setHighlightedTag(null);
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to add item',
        variant: 'destructive',
      });
    }
  };

  const handleDuplicateConfirm = () => {
    if (duplicateData) {
      addItemToSession(duplicateData);
      setDuplicateData(null);
    }
  };

  const handleDuplicateCancel = () => {
    setDuplicateData(null);
    setHighlightedTag(null);
  };

  const handleDeleteItem = async (itemId: string) => {
    if (!sessionId) return;
    
    try {
      await deleteItem.mutateAsync({ itemId, sessionId });
      toast({
        title: 'Moved to Deleted tags',
        description: 'You can restore it from "Deleted tags" at the top.',
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to remove item',
        variant: 'destructive',
      });
    }
  };

  const handleDeleteMany = async (itemIds: string[]) => {
    if (!sessionId) return;
    let failed = 0;
    for (const itemId of itemIds) {
      try {
        await deleteItem.mutateAsync({ itemId, sessionId });
      } catch {
        failed++;
      }
    }
    toast({
      title: failed ? 'Some items could not be removed' : 'Moved to Deleted tags',
      description: `${itemIds.length - failed} removed${failed ? `, ${failed} failed` : ''}. Restore them from "Deleted tags".`,
      variant: failed ? 'destructive' : 'default',
    });
  };

  const handleExport = () => {
    if (items.length === 0) {
      toast({
        title: 'No Items',
        description: 'There are no items to export',
        variant: 'destructive',
      });
      return;
    }
    exportToExcel(items, session?.name || 'inventory');
    toast({
      title: 'Export Complete',
      description: 'The inventory data has been downloaded as CSV',
    });
  };

  const handleExportForPrime = () => {
    if (items.length === 0) {
      toast({
        title: 'No Items',
        description: 'There are no items to export',
        variant: 'destructive',
      });
      return;
    }
    exportForPrime(items, session?.name || 'inventory');
    toast({
      title: 'Prime Export Complete',
      description: 'The tag data has been downloaded as a text file',
    });
  };

  const handleComplete = async () => {
    if (!sessionId) return;
    
    if (window.confirm('Mark this session as completed? You can still view it later.')) {
      try {
        await completeSession.mutateAsync(sessionId);
        toast({
          title: 'Session Completed',
          description: 'The counting session has been marked as complete',
        });
      } catch (error) {
        toast({
          title: 'Error',
          description: 'Failed to complete session',
          variant: 'destructive',
        });
      }
    }
  };

  const handleReopen = async () => {
    if (!sessionId) return;
    
    if (window.confirm('Reopen this session to continue scanning?')) {
      try {
        await reopenSession.mutateAsync(sessionId);
        toast({
          title: 'Session Reopened',
          description: 'You can now continue scanning items',
        });
      } catch (error) {
        toast({
          title: 'Error',
          description: 'Failed to reopen session',
          variant: 'destructive',
        });
      }
    }
  };

  if (!session) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-muted-foreground">Session not found</p>
      </div>
    );
  }

  const isCompleted = session.status === 'completed';

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card sticky top-0 z-10">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button variant="ghost" size="icon" onClick={() => navigate('/')}>
                <ArrowLeft className="h-5 w-5" />
              </Button>
              <div>
                <h1 className="text-xl font-bold text-foreground">{session.name}</h1>
                <p className="text-sm text-muted-foreground">
                  {isCompleted ? 'Completed' : 'Active'} • {items.length} items scanned
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-end gap-2">
              <DeletedTagsSheet sessionId={session.id} activeItems={items} />
              <Button variant="outline" onClick={handleExportForPrime}>
                <FileText className="h-4 w-4 mr-2" />
                Export for Prime
              </Button>
              <Button variant="outline" onClick={handleExport}>
                <Download className="h-4 w-4 mr-2" />
                Export CSV
              </Button>
              {isCompleted ? (
                <Button variant="default" onClick={handleReopen}>
                  <Play className="h-4 w-4 mr-2" />
                  Continue Session
                </Button>
              ) : (
                <Button variant="secondary" onClick={handleComplete}>
                  <CheckCircle className="h-4 w-4 mr-2" />
                  Complete
                </Button>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-6 space-y-6">
        {!isCompleted && (
          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground">Scanner Input</label>
            <ScannerInput onScan={handleScan} disabled={addItem.isPending} />
          </div>
        )}

        <SummaryStats items={items} />

        <ErpComparison
          sessionName={session.name}
          items={items}
          stock={stock}
          onStockChange={setStock}
          onDeleteItems={handleDeleteMany}
        />

        <div className="space-y-2">
          <h2 className="text-lg font-semibold text-foreground">Scanned Items</h2>
          <ScannedItemsTable
            items={items}
            duplicateTagNumber={highlightedTag}
            onDelete={handleDeleteItem}
            stockIndex={stockIndex}
            onScan={isCompleted ? undefined : handleScan}
          />
        </div>
      </main>

      <DuplicateDialog
        open={!!duplicateData}
        tagNumber={duplicateData?.tagNumber || ''}
        onConfirm={handleDuplicateConfirm}
        onCancel={handleDuplicateCancel}
      />
    </div>
  );
}

function playWarningBeep() {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.value = 880;
    gain.gain.value = 0.15;
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.35);
    osc.onended = () => ctx.close();
  } catch {
    // no audio available
  }
}
