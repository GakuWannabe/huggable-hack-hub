import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Plus, Package } from 'lucide-react';
import { useCountingSessions, useCreateSession, useDeleteSession } from '@/hooks/useCountingSessions';
import { CreateSessionDialog } from '@/components/CreateSessionDialog';
import { SessionCard } from '@/components/SessionCard';
import { useToast } from '@/hooks/use-toast';

export default function Dashboard() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [showCreateDialog, setShowCreateDialog] = useState(false);

  const { data: sessions, isLoading } = useCountingSessions();
  const createSession = useCreateSession();
  const deleteSession = useDeleteSession();

  const handleCreateSession = async (name: string) => {
    try {
      const session = await createSession.mutateAsync(name);
      setShowCreateDialog(false);
      navigate(`/session/${session.id}`);
      toast({
        title: 'Session Created',
        description: `Started counting session: ${name}`,
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to create session',
        variant: 'destructive',
      });
    }
  };

  const handleDeleteSession = async (sessionId: string, sessionName: string) => {
    if (window.confirm(`Are you sure you want to delete "${sessionName}"? This cannot be undone.`)) {
      try {
        await deleteSession.mutateAsync(sessionId);
        toast({
          title: 'Session Deleted',
          description: `Deleted session: ${sessionName}`,
        });
      } catch (error) {
        toast({
          title: 'Error',
          description: 'Failed to delete session',
          variant: 'destructive',
        });
      }
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-primary/10">
                <Package className="h-8 w-8 text-primary" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-foreground">Jewellery Inventory</h1>
                <p className="text-muted-foreground">QR Code Counting System</p>
              </div>
            </div>
            <Button onClick={() => setShowCreateDialog(true)} size="lg">
              <Plus className="h-5 w-5 mr-2" />
              New Session
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        {isLoading ? (
          <div className="text-center py-12 text-muted-foreground">Loading sessions...</div>
        ) : sessions && sessions.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {sessions.map((session) => (
              <SessionCard
                key={session.id}
                session={session}
                onOpen={() => navigate(`/session/${session.id}`)}
                onDelete={() => handleDeleteSession(session.id, session.name)}
              />
            ))}
          </div>
        ) : (
          <div className="text-center py-16">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-muted mb-4">
              <Package className="h-8 w-8 text-muted-foreground" />
            </div>
            <h2 className="text-xl font-semibold text-foreground mb-2">No Counting Sessions</h2>
            <p className="text-muted-foreground mb-6">
              Create your first session to start counting inventory
            </p>
            <Button onClick={() => setShowCreateDialog(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Create First Session
            </Button>
          </div>
        )}
      </main>

      <CreateSessionDialog
        open={showCreateDialog}
        onOpenChange={setShowCreateDialog}
        onSubmit={handleCreateSession}
        isLoading={createSession.isPending}
      />
    </div>
  );
}
