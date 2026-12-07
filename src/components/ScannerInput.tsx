import { useState, useRef, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { parseQRCode } from '@/lib/parseQRCode';
import { Scan } from 'lucide-react';

interface ScannerInputProps {
  onScan: (data: ReturnType<typeof parseQRCode>) => void;
  disabled?: boolean;
}

function isEditable(el: Element | null): boolean {
  if (!el) return false;
  const tag = el.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (el as HTMLElement).isContentEditable;
}

function dialogOpen(): boolean {
  return !!document.querySelector('[role="dialog"], [role="alertdialog"]');
}

/**
 * Scanner box that stays ready for the QR gun without fighting the user:
 * - it only takes focus back when nothing else is focused, and never scrolls the page to do so
 *   (the old version jumped back to the top every 100 ms, so rows lower down could not be deleted);
 * - if focus is on a button or the page (e.g. right after clicking Delete) and the scanner starts
 *   typing, the keystrokes are redirected into this box, so no scan is lost;
 * - it leaves other inputs (search, file picker) and open dialogs alone.
 */
export function ScannerInput({ onScan, disabled }: ScannerInputProps) {
  const [value, setValue] = useState('');
  const [isActive, setIsActive] = useState(false);
  const [hasFocus, setHasFocus] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (disabled) return;
    const focusScanner = () => inputRef.current?.focus({ preventScroll: true });

    focusScanner();

    // Reclaim focus only when it is sitting on the page itself.
    const interval = setInterval(() => {
      const active = document.activeElement;
      const idle = !active || active === document.body || active === document.documentElement;
      const selecting = (window.getSelection()?.toString() ?? '') !== '';
      if (idle && !dialogOpen() && !selecting) focusScanner();
    }, 500);

    // Redirect scanner keystrokes that land on buttons / the page.
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.altKey || e.metaKey) return;
      const active = document.activeElement;
      if (active === inputRef.current || isEditable(active) || dialogOpen()) return;
      if (e.key.length === 1) focusScanner(); // the character then goes into the scanner box
    };
    window.addEventListener('keydown', onKeyDown, true);

    return () => {
      clearInterval(interval);
      window.removeEventListener('keydown', onKeyDown, true);
    };
  }, [disabled]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && value.trim()) {
      e.preventDefault();
      const parsed = parseQRCode(value.trim());
      onScan(parsed);
      setValue('');
      setIsActive(true);
      setTimeout(() => setIsActive(false), 300);
    }
  };

  return (
    <div className="relative">
      <div className={`absolute left-3 top-1/2 -translate-y-1/2 transition-all duration-300 ${isActive ? 'text-primary scale-110' : 'text-muted-foreground'}`}>
        <Scan className="h-5 w-5" />
      </div>
      <Input
        ref={inputRef}
        type="text"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={handleKeyDown}
        onFocus={() => setHasFocus(true)}
        onBlur={() => setHasFocus(false)}
        placeholder="Scan QR code here... (scanner will auto-submit on Enter)"
        className={`pl-10 pr-28 h-14 text-lg font-mono transition-all duration-300 ${isActive ? 'ring-2 ring-primary ring-offset-2' : ''}`}
        disabled={disabled}
        autoComplete="off"
      />
      <span
        className={`absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium ${hasFocus ? 'text-green-600' : 'text-amber-600'}`}
      >
        {hasFocus ? '● Ready' : '● Paused'}
      </span>
      {isActive && (
        <div className="absolute inset-0 bg-primary/10 rounded-md animate-pulse pointer-events-none" />
      )}
    </div>
  );
}
