import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { ArrowLeft, RotateCcw, Trash2 } from 'lucide-react';
import {
  useDeletedSessions,
  usePermanentlyDeleteSessions,
  useRestoreSession,
} from '@/hooks/useCountingSessions';
import { useToast } from '@/hooks/use-toast';
import { RECYCLE_BIN_DAYS, daysLeftLabel, daysLeftTone } from '@/lib/recycleBin';

export default function RecycleBin() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { data: sessions = [], isLoading } = useDeletedSessions();
  const restore = useRestoreSession();
  const purge = usePermanentlyDeleteSessions();

  const handleRestore = async (id: string, name: string) => {
    try {
      await restore.mutateAsync(id);
      toast({ title: 'Session Restored', description: `"${name}" is back on the dashboard with all its tags.` });
    } catch {
      toast({ title: 'Error', description: 'Failed to restore session', variant: 'destructive' });
    }
  };

  const handlePurge = async (ids: string[], label: string) => {
    if (!window.confirm(`Permanently delete ${label}? This removes the session and all its scanned tags and CANNOT be undone.`)) return;
    try {
      await purge.mutateAsync(ids);
      toast({ title: 'Permanently Deleted', description: `${ids.length} session${ids.length > 1 ? 's' : ''} removed for good.` });
    } catch {
      toast({ title: 'Error', description: 'Failed to delete permanently', variant: 'destructive' });
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 py-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" onClick={() => navigate('/')} aria-label="Back to dashboard">
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <h1 className="text-2xl font-bold text-foreground">Recycle Bin</h1>
              <p className="text-muted-foreground">
                Deleted sessions are kept for {RECYCLE_BIN_DAYS} days, then removed permanently.
              </p>
            </div>
          </div>
          {sessions.length > 0 && (
            <Button
              variant="destructive"
              disabled={purge.isPending}
              onClick={() => handlePurge(sessions.map((s) => s.id), `all ${sessions.length} sessions in the Recycle Bin`)}
            >
              <Trash2 className="h-4 w-4 mr-2" />
              Empty Recycle Bin
            </Button>
          )}
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        {isLoading ? (
          <div className="text-center py-12 text-muted-foreground">Loading…</div>
        ) : sessions.length === 0 ? (
          <div className="text-center py-16">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-muted mb-4">
              <Trash2 className="h-8 w-8 text-muted-foreground" />
            </div>
            <h2 className="text-xl font-semibold text-foreground mb-2">Recycle Bin is empty</h2>
            <p className="text-muted-foreground">Sessions you delete will appear here for {RECYCLE_BIN_DAYS} days.</p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {sessions.map((s) => (
              <Card key={s.id}>
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-foreground">{s.name}</p>
                      <p className="text-sm text-muted-foreground">
                        Created {new Date(s.created_at).toLocaleDateString()} · {s.status === 'completed' ? 'Completed' : 'Active'}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        Deleted {new Date(s.deleted_at!).toLocaleString()}
                      </p>
                    </div>
                    <Badge className={daysLeftTone(s.deleted_at!)}>{daysLeftLabel(s.deleted_at!)}</Badge>
                  </div>
                  <div className="flex gap-2">
                    <Button className="flex-1" variant="outline" disabled={restore.isPending} onClick={() => handleRestore(s.id, s.name)}>
                      <RotateCcw className="h-4 w-4 mr-2" />
                      Restore
                    </Button>
                    <Button
                      variant="ghost"
                      className="text-destructive hover:text-destructive hover:bg-destructive/10"
                      disabled={purge.isPending}
                      onClick={() => handlePurge([s.id], `"${s.name}"`)}
                    >
                      <Trash2 className="h-4 w-4 mr-2" />
                      Delete forever
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
