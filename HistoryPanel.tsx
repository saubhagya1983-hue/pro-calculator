import React, { useState } from 'react';
import { Check, Copy, Trash2, X } from 'lucide-react';
import { HistoryEntry } from '../hooks/useCalculator';
import { formatDisplayNumber, GroupingMode } from '../utils/decimalMath';

interface HistoryPanelProps {
  history: HistoryEntry[];
  grouping: GroupingMode;
  onRecall: (value: string) => void;
  onClear: () => void;
  onClose: () => void;
}

export const HistoryPanel: React.FC<HistoryPanelProps> = ({
  history,
  grouping,
  onRecall,
  onClear,
  onClose,
}) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopyItem = async (e: React.MouseEvent, entry: HistoryEntry) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(entry.result);
      setCopiedId(entry.id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      // Fallback ignored
    }
  };

  return (
    <div className="flex flex-col h-full bg-[#1a1c21] text-zinc-100 rounded-t-3xl lg:rounded-2xl border border-white/10 shadow-2xl overflow-hidden">
      {/* Drag affordance on mobile */}
      <div className="lg:hidden pt-2.5 pb-1 flex justify-center">
        <div className="w-10 h-1 rounded-full bg-zinc-600" />
      </div>

      {/* Header */}
      <div className="flex items-center justify-between gap-4 px-4 py-3 border-b border-white/10">
        <div>
          <h2 className="text-sm font-semibold text-zinc-100">Calculation Tape</h2>
          <p className="text-xs text-zinc-400">
            {history.length === 0
              ? 'No calculations yet'
              : `${history.length} saved ${history.length === 1 ? 'entry' : 'entries'} · Tap to recall`}
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          {history.length > 0 && (
            <button
              type="button"
              onClick={onClear}
              aria-label="Clear calculation history"
              className="flex items-center gap-1.5 px-2.5 py-2 min-h-[40px] rounded-lg text-xs font-medium text-zinc-300 hover:text-white hover:bg-white/10 transition-colors whitespace-nowrap shrink-0"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear</span>
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close history panel"
            className="flex items-center justify-center w-10 h-10 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Entries List */}
      <div className="flex-1 overflow-y-auto divide-y divide-white/[0.06] px-2 py-1">
        {history.length === 0 ? (
          <div className="flex flex-col items-center justify-center text-center py-12 px-4">
            <p className="text-sm font-medium text-zinc-300">Tape is empty</p>
            <p className="text-xs text-zinc-500 mt-1 max-w-[220px]">
              Completed calculations, tax adjustments, and markups appear here automatically.
            </p>
          </div>
        ) : (
          history.map((entry) => {
            const formattedResult = formatDisplayNumber(entry.result, grouping);
            const isCopied = copiedId === entry.id;
            return (
              <div
                key={entry.id}
                role="button"
                tabIndex={0}
                onClick={() => onRecall(entry.result)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onRecall(entry.result);
                  }
                }}
                className="group flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl hover:bg-white/[0.06] cursor-pointer transition-colors"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 text-[11px] text-zinc-400 font-mono-tabular truncate">
                    {entry.tag && entry.tag !== 'CALC' && (
                      <span className="text-amber-400 font-semibold">{entry.tag} ·</span>
                    )}
                    <span className="truncate">{entry.expression}</span>
                  </div>
                  <div className="text-base font-lcd font-bold text-zinc-100 mt-0.5 truncate">
                    = {formattedResult}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={(e) => handleCopyItem(e, entry)}
                  aria-label={`Copy ${formattedResult}`}
                  className="flex items-center justify-center min-w-[40px] min-h-[40px] rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 transition-colors shrink-0"
                >
                  {isCopied ? (
                    <Check className="w-4 h-4 text-emerald-400" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </button>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
