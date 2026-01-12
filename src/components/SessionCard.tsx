import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Play, CheckCircle, Trash2, Calendar } from 'lucide-react';
import type { CountingSession } from '@/hooks/useCountingSessions';

interface SessionCardProps {
  session: CountingSession;
  onOpen: () => void;
  onDelete: () => void;
}

export function SessionCard({ session, onOpen, onDelete }: SessionCardProps) {
  const isActive = session.status === 'active';

  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between">
          <CardTitle className="text-lg">{session.name}</CardTitle>
          <Badge variant={isActive ? 'default' : 'secondary'}>
            {isActive ? 'Active' : 'Completed'}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="pb-2">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Calendar className="h-4 w-4" />
          <span>{new Date(session.created_at).toLocaleDateString()}</span>
        </div>
        {session.completed_at && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground mt-1">
            <CheckCircle className="h-4 w-4 text-green-500" />
            <span>Completed {new Date(session.completed_at).toLocaleDateString()}</span>
          </div>
        )}
      </CardContent>
      <CardFooter className="gap-2">
        <Button onClick={onOpen} variant={isActive ? 'default' : 'outline'} className="flex-1">
          <Play className="h-4 w-4 mr-2" />
          {isActive ? 'Continue' : 'View'}
        </Button>
        <Button variant="ghost" size="icon" onClick={onDelete} className="text-destructive hover:text-destructive hover:bg-destructive/10">
          <Trash2 className="h-4 w-4" />
        </Button>
      </CardFooter>
    </Card>
  );
}
