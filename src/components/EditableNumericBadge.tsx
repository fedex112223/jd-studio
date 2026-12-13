import React, { useEffect, useState } from 'react';
import { Minus, Plus } from 'lucide-react';

export function brushSizeToSliderPos(size: number, maxSize: number = 1500, exponent: number = 2.4): number {
  const clamped = Math.max(1, Math.min(maxSize, size));
  if (maxSize <= 1) return 0;
  const normalized = (clamped - 1) / (maxSize - 1);
  return Math.round(Math.pow(normalized, 1 / exponent) * 1000);
}

export function sliderPosToBrushSize(pos: number, maxSize: number = 1500, exponent: number = 2.4): number {
  const clamped = Math.max(0, Math.min(1000, pos));
  const t = clamped / 1000;
  return Math.max(1, Math.min(maxSize, Math.round(1 + Math.pow(t, exponent) * (maxSize - 1))));
}

interface EditableNumericBadgeProps {
  value: number;
  min: number;
  max?: number;
  suffix?: string;
  onChange: (next: number) => void;
  ariaLabel: string;
  compact?: boolean;
  showSteppers?: boolean;
  tabIndex?: number;
  onInteractStart?: () => void;
  onInteractEnd?: () => void;
}

export const EditableNumericBadge: React.FC<EditableNumericBadgeProps> = ({
  value,
  min,
  max,
  suffix = '',
  onChange,
  ariaLabel,
  compact = false,
  showSteppers = false,
  tabIndex,
  onInteractStart,
  onInteractEnd,
}) => {
  const clampVal = (n: number) => {
    const floored = Math.max(min, n);
    return max !== undefined ? Math.min(max, floored) : floored;
  };

  const roundedValue = clampVal(Math.round(value));
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(String(roundedValue));

  useEffect(() => {
    if (!isEditing) {
      setDraft(String(roundedValue));
    }
  }, [roundedValue, isEditing]);

  const commitDraft = (raw: string) => {
    const cleaned = raw.replace(/[^0-9]/g, '');
    if (!cleaned) {
      setDraft(String(roundedValue));
      return;
    }
    const parsed = parseInt(cleaned, 10);
    if (!Number.isFinite(parsed)) {
      setDraft(String(roundedValue));
      return;
    }
    const clamped = clampVal(parsed);
    setDraft(String(clamped));
    if (clamped !== roundedValue) {
      onChange(clamped);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/[^0-9]/g, '');
    setDraft(raw);
    if (!raw) return;
    const parsed = parseInt(raw, 10);
    if (Number.isFinite(parsed) && parsed >= min && (max === undefined || parsed <= max)) {
      onChange(parsed);
    }
  };

  const stepBy = (delta: number) => {
    const next = clampVal(roundedValue + delta);
    setDraft(String(next));
    onChange(next);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    e.stopPropagation();
    if (e.key === 'Enter') {
      commitDraft(draft);
      setIsEditing(false);
      e.currentTarget.blur();
    } else if (e.key === 'Escape') {
      setDraft(String(roundedValue));
      setIsEditing(false);
      e.currentTarget.blur();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      stepBy(e.shiftKey ? 10 : 1);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      stepBy(e.shiftKey ? -10 : -1);
    }
  };

  const rangeHint = max !== undefined ? `${min}–${max}${suffix}` : `${min}+${suffix} (sin límite)`;

  if (compact) {
    return (
      <div
        onPointerDown={(e) => e.stopPropagation()}
        onWheel={(e) => e.stopPropagation()}
        className="inline-flex items-center justify-center bg-neutral-950/90 border border-white/15 focus-within:border-amber-400 rounded-lg px-1 py-0.5 max-w-[74px] transition-colors"
      >
        <input
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          aria-label={ariaLabel}
          tabIndex={tabIndex}
          value={isEditing ? draft : String(roundedValue)}
          onFocus={(e) => {
            setIsEditing(true);
            setDraft(String(roundedValue));
            onInteractStart?.();
            e.currentTarget.select();
          }}
          onBlur={() => {
            commitDraft(draft);
            setIsEditing(false);
            onInteractEnd?.();
          }}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          title={`Editar ${ariaLabel} (${rangeHint})`}
          className="w-10 bg-transparent text-center text-[10px] font-mono tabular-nums text-white outline-none selection:bg-amber-400 selection:text-neutral-950"
        />
        {suffix && (
          <span className="text-[9px] font-mono text-neutral-400 select-none pointer-events-none">
            {suffix}
          </span>
        )}
      </div>
    );
  }

  return (
    <div
      onPointerDown={(e) => e.stopPropagation()}
      className="inline-flex items-center gap-1"
    >
      {showSteppers && (
        <button
          type="button"
          tabIndex={tabIndex}
          onClick={(e) => stepBy(e.shiftKey ? -10 : -1)}
          disabled={roundedValue <= min}
          className="w-6 h-6 rounded-lg bg-neutral-800 hover:bg-neutral-700 disabled:opacity-35 border border-neutral-700 text-neutral-200 flex items-center justify-center transition-colors"
          title={`Disminuir (${ariaLabel})`}
          aria-label={`Disminuir ${ariaLabel}`}
        >
          <Minus className="w-3 h-3" />
        </button>
      )}
      <div className="inline-flex items-center bg-neutral-950 border border-neutral-700 focus-within:border-amber-400 rounded-lg px-1.5 py-0.5 transition-colors">
        <input
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          aria-label={ariaLabel}
          tabIndex={tabIndex}
          value={isEditing ? draft : String(roundedValue)}
          onFocus={(e) => {
            setIsEditing(true);
            setDraft(String(roundedValue));
            onInteractStart?.();
            e.currentTarget.select();
          }}
          onBlur={() => {
            commitDraft(draft);
            setIsEditing(false);
            onInteractEnd?.();
          }}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          title={`Escribe un número (${rangeHint})`}
          className={`${max === undefined ? 'w-14' : 'w-11'} bg-transparent text-right text-xs font-mono tabular-nums text-white outline-none selection:bg-amber-400 selection:text-neutral-950`}
        />
        {suffix && (
          <span className="text-[11px] font-mono text-neutral-400 ml-0.5 select-none pointer-events-none">
            {suffix}
          </span>
        )}
      </div>
      {showSteppers && (
        <button
          type="button"
          tabIndex={tabIndex}
          onClick={(e) => stepBy(e.shiftKey ? 10 : 1)}
          disabled={max !== undefined && roundedValue >= max}
          className="w-6 h-6 rounded-lg bg-neutral-800 hover:bg-neutral-700 disabled:opacity-35 border border-neutral-700 text-neutral-200 flex items-center justify-center transition-colors"
          title={`Aumentar (${ariaLabel})`}
          aria-label={`Aumentar ${ariaLabel}`}
        >
          <Plus className="w-3 h-3" />
        </button>
      )}
    </div>
  );
};
