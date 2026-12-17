import React from 'react';

export type KeyVariant = 'number' | 'operator' | 'silver' | 'clear' | 'amber' | 'equals';

interface CalcButtonProps {
  label: React.ReactNode;
  ariaLabel: string;
  onClick: () => void;
  variant?: KeyVariant;
  className?: string;
  isPressed?: boolean;
  compact?: boolean;
  subLabel?: string;
}

const VARIANT_CLASSES: Record<KeyVariant, string> = {
  number:
    'bg-gradient-to-b from-[#343840] to-[#272a31] text-[#f5f6f8] border border-white/[0.08] shadow-[0_3px_0_#131519,0_4px_6px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.14)] hover:brightness-110 active:shadow-[0_1px_0_#131519,inset_0_1px_0_rgba(255,255,255,0.1)]',
  operator:
    'bg-gradient-to-b from-[#23262c] to-[#16181c] text-white border border-white/[0.07] shadow-[0_3px_0_#090a0c,0_4px_6px_rgba(0,0,0,0.5),inset_0_1px_0_rgba(255,255,255,0.11)] hover:brightness-115 active:shadow-[0_1px_0_#090a0c,inset_0_1px_0_rgba(255,255,255,0.08)]',
  silver:
    'bg-gradient-to-b from-[#5b616d] to-[#474c56] text-white border border-white/[0.12] shadow-[0_3px_0_#272a30,0_4px_6px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.22)] hover:brightness-110 active:shadow-[0_1px_0_#272a30,inset_0_1px_0_rgba(255,255,255,0.12)]',
  clear:
    'bg-gradient-to-b from-[#a73d36] to-[#872e28] text-white border border-white/[0.12] shadow-[0_3px_0_#4d1814,0_4px_6px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.2)] hover:brightness-110 active:shadow-[0_1px_0_#4d1814,inset_0_1px_0_rgba(255,255,255,0.1)]',
  amber:
    'bg-gradient-to-b from-[#d8a448] to-[#bc872e] text-[#171209] border border-white/20 shadow-[0_3px_0_#6f4e16,0_4px_6px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.35)] hover:brightness-105 active:shadow-[0_1px_0_#6f4e16,inset_0_1px_0_rgba(255,255,255,0.2)]',
  equals:
    'bg-gradient-to-b from-[#364b63] to-[#263648] text-white border border-white/[0.12] shadow-[0_3px_0_#131c26,0_4px_6px_rgba(0,0,0,0.5),inset_0_1px_0_rgba(255,255,255,0.2)] hover:brightness-110 active:shadow-[0_1px_0_#131c26,inset_0_1px_0_rgba(255,255,255,0.12)]',
};

export const CalcButton: React.FC<CalcButtonProps> = ({
  label,
  ariaLabel,
  onClick,
  variant = 'number',
  className = '',
  isPressed = false,
  compact = false,
  subLabel,
}) => {
  return (
    <button
      type="button"
      aria-label={ariaLabel}
      data-pressed={isPressed ? 'true' : 'false'}
      onClick={onClick}
      className={`keycap relative flex flex-col items-center justify-center rounded-lg sm:rounded-[10px] font-semibold leading-none whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 focus-visible:ring-offset-1 focus-visible:ring-offset-[#141519] ${
        compact ? 'min-h-[42px] sm:min-h-[46px] text-[11px] sm:text-xs tracking-tight' : 'min-h-[48px] sm:min-h-[56px] text-base sm:text-lg'
      } ${VARIANT_CLASSES[variant]} ${className}`}
    >
      <span>{label}</span>
      {subLabel && (
        <span className="text-[8px] sm:text-[9px] font-medium opacity-70 mt-0.5 tracking-wider">
          {subLabel}
        </span>
      )}
    </button>
  );
};
