import React from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { sanitizeDigits } from '../utils/validation';

interface Password8InputProps {
  value: string;
  onChange: (value: string) => void;
  showPassword: boolean;
  onToggleShow: () => void;
  onComplete?: () => void;
  onFocusScroll?: (el: HTMLElement) => void;
  inputRef?: React.RefObject<HTMLInputElement | null>;
  error?: string;
  disabled?: boolean;
}

export function Password8Input({
  value,
  onChange,
  showPassword,
  onToggleShow,
  onComplete,
  onFocusScroll,
  inputRef,
  error,
  disabled = false,
}: Password8InputProps) {
  return (
    <div className="scroll-mt-6">
      <div className="mb-2 flex items-center justify-between">
        <label
          htmlFor="senha-8-digitos"
          className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8E8E93]"
        >
          Senha de 8 dígitos
        </label>
        <span className="font-mono text-[11px] tabular-nums text-[#6E6E73]">
          {value.length}/8
        </span>
      </div>

      <div className="relative">
        <input
          ref={inputRef}
          id="senha-8-digitos"
          type={showPassword ? 'text' : 'password'}
          inputMode="numeric"
          pattern="[0-9]*"
          enterKeyHint="next"
          autoComplete="new-password"
          maxLength={8}
          disabled={disabled}
          value={value}
          onFocus={(e) => onFocusScroll?.(e.currentTarget)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              onComplete?.();
            }
          }}
          onChange={(e) => {
            const next = sanitizeDigits(e.target.value, 8);
            onChange(next);
            if (next.length === 8 && value.length < 8) {
              onComplete?.();
            }
          }}
          placeholder="••••••••"
          className={`h-[56px] w-full rounded-[4px] border bg-[#0D0D10] pl-4 pr-14 font-mono text-base tracking-[0.26em] tabular-nums text-white placeholder:tracking-[0.26em] placeholder:text-[#3A3A40] transition-colors duration-150 focus:outline-none ${
            error
              ? 'border-[#F87171]/80 focus:border-[#F87171]'
              : 'border-[#27272B] focus:border-white'
          }`}
        />

        <button
          type="button"
          onClick={onToggleShow}
          disabled={disabled}
          aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
          className="absolute right-1.5 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-[4px] text-[#8E8E93] transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white disabled:opacity-40"
        >
          {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>

      <div className="mt-2 grid grid-cols-8 gap-1.5" aria-hidden="true">
        {Array.from({ length: 8 }, (_, idx) => (
          <div
            key={idx}
            className={`h-[2px] rounded-full transition-colors duration-150 ${
              idx < value.length ? 'bg-white' : 'bg-[#1E1E22]'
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
