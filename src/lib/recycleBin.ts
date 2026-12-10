export const RECYCLE_BIN_DAYS = 60;

/** Whole days left before a deleted row is permanently removed (0 = goes on the next clean-up). */
export function daysLeft(deletedAt: string): number {
  const expires = new Date(deletedAt).getTime() + RECYCLE_BIN_DAYS * 24 * 60 * 60 * 1000;
  return Math.max(0, Math.ceil((expires - Date.now()) / (24 * 60 * 60 * 1000)));
}

export function daysLeftLabel(deletedAt: string): string {
  const d = daysLeft(deletedAt);
  if (d === 0) return 'Deleting today';
  return `${d} day${d === 1 ? '' : 's'} left`;
}

export function daysLeftTone(deletedAt: string): string {
  return `whitespace-nowrap ${daysLeftColor(deletedAt)}`;
}

function daysLeftColor(deletedAt: string): string {
  const d = daysLeft(deletedAt);
  if (d <= 7) return 'bg-destructive text-destructive-foreground hover:bg-destructive';
  if (d <= 20) return 'bg-amber-500 text-white hover:bg-amber-500';
  return 'bg-muted text-foreground hover:bg-muted';
}
