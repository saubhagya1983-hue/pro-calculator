import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';

interface TaxRateModalProps {
  currentRate: number;
  onSave: (rate: number) => void;
  onClose: () => void;
}

const PRESETS = [5, 8, 10, 12, 18, 20];

export const TaxRateModal: React.FC<TaxRateModalProps> = ({
  currentRate,
  onSave,
  onClose,
}) => {
  const [inputVal, setInputVal] = useState(String(currentRate));
  const [error, setError] = useState('');

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handleEsc, true);
    return () => window.removeEventListener('keydown', handleEsc, true);
  }, [onClose]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseFloat(inputVal);
    if (Number.isNaN(parsed) || parsed < 0 || parsed > 100) {
      setError('Enter a rate between 0 and 100');
      return;
    }
    onSave(parsed);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="tax-rate-title"
        className="w-full max-w-xs rounded-2xl bg-[#1b1d22] border border-white/12 p-5 shadow-2xl text-zinc-100"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-3">
          <h2 id="tax-rate-title" className="text-sm font-semibold text-white">
            Configure Tax Rate
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close tax rate dialog"
            className="flex items-center justify-center w-9 h-9 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="tax-rate-input"
              className="block text-xs text-zinc-400 mb-1.5"
            >
              Tax Percentage (%)
            </label>
            <div className="relative">
              <input
                id="tax-rate-input"
                type="number"
                step="any"
                min="0"
                max="100"
                autoFocus
                value={inputVal}
                onChange={(e) => {
                  setInputVal(e.target.value);
                  setError('');
                }}
                className="w-full rounded-xl bg-[#111216] border border-white/15 px-3.5 py-2.5 pr-9 text-base font-mono-tabular text-white focus:outline-none focus:border-amber-400"
              />
              <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-sm text-zinc-400">
                %
              </span>
            </div>
            {error && <p className="text-xs text-rose-400 mt-1.5">{error}</p>}
          </div>

          <div>
            <span className="block text-xs text-zinc-400 mb-1.5">Quick Presets</span>
            <div className="grid grid-cols-3 gap-1.5">
              {PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    onSave(preset);
                    onClose();
                  }}
                  className={`py-2 rounded-lg text-xs font-medium border transition-colors min-h-[40px] ${
                    currentRate === preset
                      ? 'bg-amber-500/20 border-amber-400/60 text-amber-300'
                      : 'bg-white/[0.04] border-white/10 text-zinc-300 hover:bg-white/[0.1]'
                  }`}
                >
                  {preset}%
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 min-h-[40px] rounded-xl text-xs font-medium text-zinc-300 hover:bg-white/10 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 min-h-[40px] rounded-xl text-xs font-semibold bg-[#d8a448] text-[#171209] hover:brightness-105 transition-all"
            >
              Apply Rate
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
