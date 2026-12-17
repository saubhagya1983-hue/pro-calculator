import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { LcdTheme } from '../hooks/useCalculator';
import { GroupingMode } from '../utils/decimalMath';

interface LcdDisplayProps {
  displayText: string;
  subDisplayText: string;
  hasMemory: boolean;
  hasGrandTotal: boolean;
  hasError: boolean;
  isRecheckActive: boolean;
  isRecheckVerified: boolean;
  taxRate: number;
  lcdTheme: LcdTheme;
  grouping: GroupingMode;
  onStepRecheck: (delta: -1 | 1) => void;
}

function getDigitSizeClass(text: string): string {
  const len = text.length;
  if (len <= 9) return 'text-[2.25rem] sm:text-[2.75rem]';
  if (len <= 12) return 'text-[1.85rem] sm:text-[2.25rem]';
  if (len <= 15) return 'text-[1.5rem] sm:text-[1.85rem]';
  return 'text-[1.25rem] sm:text-[1.55rem]';
}

export const LcdDisplay: React.FC<LcdDisplayProps> = ({
  displayText,
  subDisplayText,
  hasMemory,
  hasGrandTotal,
  hasError,
  isRecheckActive,
  isRecheckVerified,
  taxRate,
  lcdTheme,
  grouping,
  onStepRecheck,
}) => {
  const isLight = lcdTheme === 'light';
  const groupingLabel =
    grouping === 'standard' ? '3-DIG' : grouping === 'indian' ? 'IND' : 'RAW';

  return (
    <div className="rounded-xl bg-[#0d0e11] p-1.5 sm:p-2 shadow-[inset_0_2px_6px_rgba(0,0,0,0.9),0_1px_0_rgba(255,255,255,0.08)]">
      <div
        className={`relative rounded-lg px-3 py-2.5 sm:px-4 sm:py-3 transition-colors duration-200 shadow-[inset_0_3px_10px_rgba(0,0,0,0.38)] border ${
          isLight
            ? 'lcd-light border-[#94a38a]/70'
            : 'lcd-dark border-[#2b3b30]/80'
        }`}
        aria-live="polite"
      >
        {/* Top Annunciator Strip */}
        <div className="flex items-center justify-between gap-2 text-[10px] sm:text-[11px] font-semibold tracking-wider leading-none mb-1.5 select-none">
          <div className="flex items-center gap-2">
            <span
              className={`px-1 py-0.5 rounded-[3px] transition-opacity ${
                hasMemory
                  ? isLight
                    ? 'bg-[#131814] text-[#c7d3be]'
                    : 'bg-[#d8ecd0] text-[#131b16]'
                  : 'opacity-20'
              }`}
            >
              M
            </span>
            <span
              className={`px-1 py-0.5 rounded-[3px] transition-opacity ${
                hasGrandTotal
                  ? isLight
                    ? 'bg-[#131814] text-[#c7d3be]'
                    : 'bg-[#d8ecd0] text-[#131b16]'
                  : 'opacity-20'
              }`}
            >
              GT
            </span>
            <span
              className={`px-1 py-0.5 rounded-[3px] transition-opacity ${
                hasError
                  ? 'bg-[#991b1b] text-white'
                  : 'opacity-20'
              }`}
            >
              E
            </span>
            <span
              className={`px-1 py-0.5 rounded-[3px] transition-opacity ${
                isRecheckActive
                  ? isLight
                    ? 'bg-[#131814] text-[#c7d3be]'
                    : 'bg-[#d8ecd0] text-[#131b16]'
                  : 'opacity-20'
              }`}
            >
              RECHECK
            </span>
            {isRecheckVerified && (
              <span
                className={`px-1 py-0.5 rounded-[3px] font-bold ${
                  isLight ? 'bg-[#131814] text-[#c7d3be]' : 'bg-[#d8ecd0] text-[#131b16]'
                }`}
              >
                OK
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {isRecheckActive && (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => onStepRecheck(-1)}
                  aria-label="Previous calculation step"
                  className={`flex items-center justify-center w-6 h-5 rounded border ${
                    isLight
                      ? 'border-[#131814]/35 hover:bg-[#131814]/10 text-[#131814]'
                      : 'border-[#d8ecd0]/35 hover:bg-[#d8ecd0]/10 text-[#d8ecd0]'
                  }`}
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onStepRecheck(1)}
                  aria-label="Next calculation step"
                  className={`flex items-center justify-center w-6 h-5 rounded border ${
                    isLight
                      ? 'border-[#131814]/35 hover:bg-[#131814]/10 text-[#131814]'
                      : 'border-[#d8ecd0]/35 hover:bg-[#d8ecd0]/10 text-[#d8ecd0]'
                  }`}
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
            <span className="opacity-70 font-mono-tabular">TAX {taxRate}%</span>
            <span className="opacity-55 font-mono-tabular">{groupingLabel}</span>
          </div>
        </div>

        {/* Secondary Expression / Operation Line */}
        <div
          className={`h-5 flex items-center justify-end overflow-hidden text-right text-xs sm:text-[13px] font-mono-tabular leading-tight mb-0.5 ${
            hasError
              ? isLight
                ? 'text-[#7f1d1d] font-semibold'
                : 'text-[#fca5a5] font-semibold'
              : isLight
                ? 'text-[#2b362b]/85'
                : 'text-[#a8c5a0]/85'
          }`}
          title={subDisplayText}
        >
          <span className="truncate max-w-full">{subDisplayText || '\u00A0'}</span>
        </div>

        {/* Main 14-Digit LCD Numeric Readout */}
        <div className="relative h-12 sm:h-14 flex items-center justify-end overflow-hidden">
          {/* Subtle ghost segment matrix backdrop */}
          <span
            aria-hidden="true"
            className={`font-lcd font-bold tracking-tight select-none pointer-events-none absolute right-0 ${getDigitSizeClass(
              displayText
            )} ${isLight ? 'text-[#131814]/[0.045]' : 'text-[#d8ecd0]/[0.05]'}`}
          >
            88888888888888
          </span>
          <span
            data-testid="lcd-main-display"
            className={`font-lcd font-bold tracking-tight leading-none select-text whitespace-nowrap transition-all duration-100 ${getDigitSizeClass(
              displayText
            )} ${
              hasError
                ? isLight
                  ? 'text-[#7f1d1d]'
                  : 'text-[#fca5a5]'
                : isLight
                  ? 'text-[#111612]'
                  : 'text-[#e3f2dd]'
            }`}
          >
            {displayText}
          </span>
        </div>
      </div>
    </div>
  );
};
