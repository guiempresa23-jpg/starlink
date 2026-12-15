import React, { useRef } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { sanitizeDigits } from '../utils/validation';

interface PinInputProps {
  value: string;
  onChange: (value: string) => void;
  showPin: boolean;
  onToggleShow: () => void;
  onFocusScroll?: (el: HTMLElement) => void;
  firstInputRef?: React.RefObject<HTMLInputElement | null>;
  error?: string;
  disabled?: boolean;
}

export function PinInput({
  value,
  onChange,
  showPin,
  onToggleShow,
  onFocusScroll,
  firstInputRef,
  error,
  disabled = false,
}: PinInputProps) {
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const digits = Array.from({ length: 4 }, (_, index) => value[index] ?? '');

  const focusCell = (index: number) => {
    const clamped = Math.max(0, Math.min(3, index));
    if (clamped === 0 && firstInputRef?.current) {
      firstInputRef.current.focus();
      return;
    }
    inputRefs.current[clamped]?.focus();
  };

  const handleCellChange = (index: number, raw: string) => {
    const cleaned = sanitizeDigits(raw, 4);
    if (!cleaned) {
      const nextDigits = [...digits];
      nextDigits[index] = '';
      onChange(nextDigits.join(''));
      return;
    }

    if (cleaned.length > 1) {
      const merged = cleaned.slice(0, 4);
      onChange(merged);
      focusCell(Math.min(3, merged.length - 1));
      return;
    }

    const nextDigits = [...digits];
    nextDigits[index] = cleaned;
    onChange(nextDigits.join(''));
    if (index < 3) {
      focusCell(index + 1);
    }
  };

  const handleKeyDown = (index: number, event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Backspace') {
      if (digits[index]) {
        event.preventDefault();
        const nextDigits = [...digits];
        nextDigits[index] = '';
        onChange(nextDigits.join(''));
      } else if (index > 0) {
        event.preventDefault();
        const nextDigits = [...digits];
        nextDigits[index - 1] = '';
        onChange(nextDigits.join(''));
        focusCell(index - 1);
      }
    } else if (event.key === 'ArrowLeft' && index > 0) {
      event.preventDefault();
      focusCell(index - 1);
    } else if (event.key === 'ArrowRight' && index < 3) {
      event.preventDefault();
      focusCell(index + 1);
    }
  };

  const handlePaste = (event: React.ClipboardEvent<HTMLInputElement>) => {
    event.preventDefault();
    const pasted = sanitizeDigits(event.clipboardData.getData('text'), 4);
    if (pasted) {
      onChange(pasted);
      focusCell(Math.min(3, pasted.length - 1));
    }
  };

  return (
    <div className="scroll-mt-6">
      <div className="mb-2 flex items-center justify-between">
        <label
          htmlFor="pin-digit-0"
          className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8E8E93]"
        >
          Pin de 4 dígitos
        </label>
        <div className="flex items-center gap-2">
          <span className="font-mono text-[11px] tabular-nums text-[#6E6E73]">
            {value.length}/4
          </span>
          <button
            type="button"
            onClick={onToggleShow}
            disabled={disabled}
            aria-label={showPin ? 'Ocultar PIN' : 'Mostrar PIN'}
            className="flex min-h-[44px] min-w-[44px] -mr-2 items-center justify-center rounded-[4px] text-[#8E8E93] transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white disabled:opacity-40"
          >
            {showPin ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-3">
        {digits.map((digit, index) => (
          <input
            key={index}
            id={`pin-digit-${index}`}
            ref={(el) => {
              inputRefs.current[index] = el;
              if (index === 0 && firstInputRef) {
                firstInputRef.current = el;
              }
            }}
            type={showPin ? 'text' : 'password'}
            inputMode="numeric"
            pattern="[0-9]*"
            enterKeyHint={index === 3 ? 'done' : 'next'}
            autoComplete="one-time-code"
            maxLength={4}
            disabled={disabled}
            value={digit}
            onFocus={(e) => onFocusScroll?.(e.currentTarget)}
            onChange={(e) => handleCellChange(index, e.target.value)}
            onKeyDown={(e) => handleKeyDown(index, e)}
            onPaste={handlePaste}
            aria-label={`Dígito ${index + 1} do PIN`}
            placeholder="•"
            className={`h-[56px] w-full rounded-[4px] border bg-[#0D0D10] text-center font-mono text-lg font-medium tabular-nums text-white placeholder:text-[#3A3A40] transition-colors duration-150 focus:outline-none ${
              error
                ? 'border-[#F87171]/80 focus:border-[#F87171]'
                : 'border-[#27272B] focus:border-white'
            }`}
          />
        ))}
      </div>

      {error && (
        <p role="alert" className="mt-2 text-xs text-[#F87171]">
          {error}
        </p>
      )}
    </div>
  );
}
