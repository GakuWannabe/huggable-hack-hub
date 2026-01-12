import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

interface DuplicateDialogProps {
  open: boolean;
  tagNumber: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function DuplicateDialog({ open, tagNumber, onConfirm, onCancel }: DuplicateDialogProps) {
  return (
    <AlertDialog open={open}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="text-amber-600">Duplicate Tag Detected!</AlertDialogTitle>
          <AlertDialogDescription>
            The tag <span className="font-mono font-bold text-foreground">{tagNumber}</span> has already been scanned in this session.
            <br /><br />
            Do you want to add it anyway?
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel onClick={onCancel}>Skip</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm} className="bg-amber-600 hover:bg-amber-700">
            Add Anyway
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
