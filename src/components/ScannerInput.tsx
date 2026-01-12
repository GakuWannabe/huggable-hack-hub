import { useState, useRef, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { parseQRCode } from '@/lib/parseQRCode';
import { Scan } from 'lucide-react';

interface ScannerInputProps {
  onScan: (data: ReturnType<typeof parseQRCode>) => void;
  disabled?: boolean;
}

export function ScannerInput({ onScan, disabled }: ScannerInputProps) {
  const [value, setValue] = useState('');
  const [isActive, setIsActive] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // Auto-focus on mount
    inputRef.current?.focus();
    
    // Aggressively maintain focus - keep checking and refocusing
    const focusInterval = setInterval(() => {
      if (!disabled && inputRef.current && document.activeElement !== inputRef.current) {
        inputRef.current.focus();
      }
    }, 100);
    
    return () => clearInterval(focusInterval);
  }, [disabled]);

  const handleBlur = () => {
    // Immediately refocus when blur happens (unless disabled)
    if (!disabled) {
      setTimeout(() => inputRef.current?.focus(), 10);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && value.trim()) {
      e.preventDefault();
      const parsed = parseQRCode(value.trim());
      onScan(parsed);
      setValue('');
      setIsActive(true);
      setTimeout(() => {
        setIsActive(false);
        // Refocus input after scan animation
        inputRef.current?.focus();
      }, 300);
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
        onBlur={handleBlur}
        placeholder="Scan QR code here... (scanner will auto-submit on Enter)"
        className={`pl-10 h-14 text-lg font-mono transition-all duration-300 ${isActive ? 'ring-2 ring-primary ring-offset-2' : ''}`}
        disabled={disabled}
        autoFocus
      />
      {isActive && (
        <div className="absolute inset-0 bg-primary/10 rounded-md animate-pulse pointer-events-none" />
      )}
    </div>
  );
}
