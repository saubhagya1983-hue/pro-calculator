import React, { useCallback, useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Delete,
  History,
  Moon,
  Percent,
  Sun,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CalcButton } from './components/CalcButton';
import { HistoryPanel } from './components/HistoryPanel';
import { LcdDisplay } from './components/LcdDisplay';
import { TaxRateModal } from './components/TaxRateModal';
import { useCalculator } from './hooks/useCalculator';

export function App() {
  const calc = useCalculator();
  const [historyOpen, setHistoryOpen] = useState(false);
  const [taxModalOpen, setTaxModalOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [pressedKey, setPressedKey] = useState<string | null>(null);

  const flashKey = useCallback((id: string) => {
    setPressedKey(id);
    setTimeout(() => {
      setPressedKey((prev) => (prev === id ? null : prev));
    }, 110);
  }, []);

  const handleCopyResult = useCallback(async () => {
    const rawVal = calc.state.error ? 'Error' : calc.state.currentInput;
    try {
      await navigator.clipboard.writeText(rawVal);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard API unavailable
    }
  }, [calc.state.currentInput, calc.state.error]);

  // Global physical keyboard support
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Do not intercept typing inside modal inputs
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return;
      }
      if (taxModalOpen) return;

      // Copy result with Ctrl+C / Cmd+C (unless text is manually selected)
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'c') {
        const selection = window.getSelection()?.toString();
        if (!selection) {
          e.preventDefault();
          handleCopyResult();
        }
        return;
      }

      if (e.ctrlKey || e.metaKey || e.altKey) return;

      const key = e.key;

      if (/^[0-9]$/.test(key)) {
        e.preventDefault();
        flashKey(key);
        calc.inputDigit(key as '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9');
        return;
      }

      if (key === '.') {
        e.preventDefault();
        flashKey('.');
        calc.inputDecimal();
        return;
      }

      if (key === '+') {
        e.preventDefault();
        flashKey('+');
        calc.inputOperator('+');
        return;
      }

      if (key === '-') {
        e.preventDefault();
        flashKey('−');
        calc.inputOperator('−');
        return;
      }

      if (key === '*') {
        e.preventDefault();
        flashKey('×');
        calc.inputOperator('×');
        return;
      }

      if (key === '/') {
        e.preventDefault();
        flashKey('÷');
        calc.inputOperator('÷');
        return;
      }

      if (key === '%') {
        e.preventDefault();
        flashKey('%');
        calc.applyPercent();
        return;
      }

      if (key === 'Enter' || key === '=') {
        e.preventDefault();
        flashKey('=');
        calc.evaluateEquals();
        return;
      }

      if (key === 'Escape') {
        e.preventDefault();
        flashKey('AC');
        calc.allClear();
        return;
      }

      if (key === 'Backspace') {
        e.preventDefault();
        flashKey('BS');
        calc.inputBackspace();
        return;
      }

      if (key === 'Delete') {
        e.preventDefault();
        flashKey('C');
        calc.clearEntry();
        return;
      }

      if (key.toLowerCase() === 'r' || key.toLowerCase() === 's') {
        e.preventDefault();
        flashKey('√');
        calc.applySqrt();
        return;
      }

      if (key.toLowerCase() === 'n') {
        e.preventDefault();
        flashKey('+/−');
        calc.toggleSign();
        return;
      }

      if (calc.isRecheckActive && (key === 'ArrowLeft' || key === 'ArrowUp')) {
        e.preventDefault();
        calc.stepRecheck(-1);
        return;
      }

      if (calc.isRecheckActive && (key === 'ArrowRight' || key === 'ArrowDown')) {
        e.preventDefault();
        calc.stepRecheck(1);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [calc, flashKey, handleCopyResult, taxModalOpen]);

  return (
    <div className="min-h-dvh w-full overflow-x-hidden bg-[#0e1014] text-zinc-100 flex flex-col items-center justify-center px-2.5 py-3 sm:px-6 sm:py-6">
      {/* Subtle studio ambient radial highlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_50%_20%,rgba(255,255,255,0.045),transparent_65%)]"
      />

      <main className="relative z-10 w-full max-w-5xl flex flex-col items-center justify-center gap-3">
        {/* Compact Utility Toolbar above Calculator */}
        <div className="w-full max-w-[460px] flex items-center justify-between gap-2 px-1">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleCopyResult}
              aria-label="Copy result to clipboard"
              className="flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl bg-white/[0.06] hover:bg-white/[0.11] border border-white/10 text-xs font-medium text-zinc-200 transition-colors whitespace-nowrap shrink-0"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-emerald-300">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-zinc-300" />
                  <span>Copy</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setTaxModalOpen(true)}
              aria-label={`Configure tax rate, currently ${calc.taxRate}%`}
              className="flex items-center gap-1 px-3 py-2 min-h-[40px] rounded-xl bg-white/[0.06] hover:bg-white/[0.11] border border-white/10 text-xs font-medium text-zinc-200 transition-colors whitespace-nowrap shrink-0"
            >
              <Percent className="w-3.5 h-3.5 text-amber-400" />
              <span>Tax {calc.taxRate}%</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() =>
                calc.setLcdTheme((t) => (t === 'light' ? 'dark' : 'light'))
              }
              aria-label={
                calc.lcdTheme === 'light'
                  ? 'Switch to dark LCD display'
                  : 'Switch to light LCD display'
              }
              title={
                calc.lcdTheme === 'light' ? 'Dark LCD Display' : 'Light LCD Display'
              }
              className="flex items-center justify-center w-10 h-10 rounded-xl bg-white/[0.06] hover:bg-white/[0.11] border border-white/10 text-zinc-200 transition-colors shrink-0"
            >
              {calc.lcdTheme === 'light' ? (
                <Moon className="w-4 h-4" />
              ) : (
                <Sun className="w-4 h-4 text-amber-300" />
              )}
            </button>

            <button
              type="button"
              onClick={() => calc.setSoundEnabled((s) => !s)}
              aria-label={calc.soundEnabled ? 'Mute key sound' : 'Enable key sound'}
              title={calc.soundEnabled ? 'Sound On' : 'Sound Off'}
              className="flex items-center justify-center w-10 h-10 rounded-xl bg-white/[0.06] hover:bg-white/[0.11] border border-white/10 text-zinc-200 transition-colors shrink-0"
            >
              {calc.soundEnabled ? (
                <Volume2 className="w-4 h-4" />
              ) : (
                <VolumeX className="w-4 h-4 text-zinc-500" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setHistoryOpen((o) => !o)}
              aria-label="Toggle calculation history"
              aria-expanded={historyOpen}
              className={`flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl border text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                historyOpen
                  ? 'bg-amber-500/20 border-amber-400/50 text-amber-200'
                  : 'bg-white/[0.06] hover:bg-white/[0.11] border-white/10 text-zinc-200'
              }`}
            >
              <History className="w-3.5 h-3.5" />
              <span>History</span>
              {calc.history.length > 0 && (
                <span className="font-mono-tabular opacity-75">
                  ({calc.history.length})
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Centered Calculator Chassis + Optional Desktop History Side Panel */}
        <div className="w-full flex items-stretch justify-center gap-6">
          {/* Matte Black Physical Calculator Chassis */}
          <section
            aria-label="PRO CALCULATOR Desktop Calculator"
            className="chassis-surface w-full max-w-[460px] rounded-[22px] sm:rounded-[26px] p-3.5 sm:p-5 border border-white/[0.11] shadow-[0_28px_60px_-15px_rgba(0,0,0,0.85),0_4px_12px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.14)]"
          >
            {/* Top Bezel: Brand Name & Solar Panel */}
            <header className="flex items-center justify-between gap-3 mb-2.5 sm:mb-3 px-0.5">
              <div className="flex flex-col">
                <h1 className="text-base sm:text-lg font-bold tracking-[0.14em] text-zinc-100 leading-none">
                  PRO CALCULATOR
                </h1>
              </div>

              <div className="flex items-center gap-2.5 shrink-0">
                <div
                  aria-hidden="true"
                  className="solar-panel w-20 sm:w-24 h-6 sm:h-7 rounded-[4px] border border-white/10 shadow-[inset_0_2px_4px_rgba(0,0,0,0.8)]"
                />
                <div className="text-right leading-none select-none">
                  <span className="block text-sm sm:text-base font-lcd font-bold text-zinc-200">
                    14
                  </span>
                  <span className="block text-[7px] sm:text-[8px] tracking-[0.16em] text-zinc-400">
                    DIGITS
                  </span>
                </div>
              </div>
            </header>

            {/* Large LCD Screen */}
            <LcdDisplay
              displayText={calc.displayText}
              subDisplayText={calc.subDisplayText}
              hasMemory={calc.hasMemory}
              hasGrandTotal={calc.hasGrandTotal}
              hasError={Boolean(calc.state.error)}
              isRecheckActive={calc.isRecheckActive}
              isRecheckVerified={calc.isRecheckVerified}
              taxRate={calc.taxRate}
              lcdTheme={calc.lcdTheme}
              grouping={calc.grouping}
              onStepRecheck={calc.stepRecheck}
            />

            {/* Recessed Keypad Well */}
            <div className="mt-3 sm:mt-4 rounded-xl sm:rounded-2xl bg-[#101114] p-2 sm:p-3 border border-white/[0.06] shadow-[inset_0_2px_8px_rgba(0,0,0,0.75)]">
              <div className="grid grid-cols-6 gap-1.5 sm:gap-2.5">
                {/* Row 1: Utility / Recheck / Tax / Markup / Grand Total */}
                <CalcButton
                  label="DISP"
                  ariaLabel="Cycle number display grouping"
                  variant="silver"
                  compact
                  onClick={calc.cycleDisplayGrouping}
                />
                <CalcButton
                  label="RECHECK"
                  ariaLabel="Recheck calculation steps"
                  variant="amber"
                  compact
                  onClick={calc.triggerRecheck}
                />
                <CalcButton
                  label="TAX+"
                  ariaLabel={`Add ${calc.taxRate}% tax`}
                  variant="silver"
                  compact
                  onClick={() => calc.applyTax('plus')}
                />
                <CalcButton
                  label="TAX−"
                  ariaLabel={`Subtract ${calc.taxRate}% tax`}
                  variant="silver"
                  compact
                  onClick={() => calc.applyTax('minus')}
                />
                <CalcButton
                  label="MU"
                  ariaLabel="Mark Up calculation"
                  variant="operator"
                  compact
                  onClick={calc.applyMarkup}
                />
                <CalcButton
                  label="GT"
                  ariaLabel="Grand Total recall or clear"
                  variant="operator"
                  compact
                  onClick={calc.pressGrandTotal}
                />

                {/* Row 2: Sign / Memory Controls / Tax Rate */}
                <CalcButton
                  label="+/−"
                  ariaLabel="Toggle positive or negative sign"
                  variant="operator"
                  compact
                  isPressed={pressedKey === '+/−'}
                  onClick={calc.toggleSign}
                />
                <CalcButton
                  label="MC"
                  ariaLabel="Memory Clear"
                  variant="silver"
                  compact
                  onClick={calc.memoryClear}
                />
                <CalcButton
                  label="MR"
                  ariaLabel="Memory Recall"
                  variant="silver"
                  compact
                  onClick={calc.memoryRecall}
                />
                <CalcButton
                  label="M−"
                  ariaLabel="Memory Subtract"
                  variant="silver"
                  compact
                  onClick={calc.memorySubtract}
                />
                <CalcButton
                  label="M+"
                  ariaLabel="Memory Add"
                  variant="silver"
                  compact
                  onClick={calc.memoryAdd}
                />
                <CalcButton
                  label="RATE"
                  ariaLabel="Set tax rate percentage"
                  variant="silver"
                  compact
                  onClick={() => setTaxModalOpen(true)}
                />

                {/* Row 3: AC, 7, 8, 9, %, √ */}
                <CalcButton
                  label="AC"
                  ariaLabel="All Clear"
                  variant="operator"
                  isPressed={pressedKey === 'AC'}
                  onClick={calc.allClear}
                />
                <CalcButton
                  label="7"
                  ariaLabel="7"
                  variant="number"
                  isPressed={pressedKey === '7'}
                  onClick={() => calc.inputDigit('7')}
                />
                <CalcButton
                  label="8"
                  ariaLabel="8"
                  variant="number"
                  isPressed={pressedKey === '8'}
                  onClick={() => calc.inputDigit('8')}
                />
                <CalcButton
                  label="9"
                  ariaLabel="9"
                  variant="number"
                  isPressed={pressedKey === '9'}
                  onClick={() => calc.inputDigit('9')}
                />
                <CalcButton
                  label="%"
                  ariaLabel="Percentage"
                  variant="operator"
                  isPressed={pressedKey === '%'}
                  onClick={calc.applyPercent}
                />
                <CalcButton
                  label="√"
                  ariaLabel="Square root"
                  variant="operator"
                  isPressed={pressedKey === '√'}
                  onClick={calc.applySqrt}
                />

                {/* Row 4: Backspace, 4, 5, 6, ×, ÷ */}
                <CalcButton
                  label={<Delete className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />}
                  ariaLabel="Backspace"
                  variant="operator"
                  isPressed={pressedKey === 'BS'}
                  onClick={calc.inputBackspace}
                />
                <CalcButton
                  label="4"
                  ariaLabel="4"
                  variant="number"
                  isPressed={pressedKey === '4'}
                  onClick={() => calc.inputDigit('4')}
                />
                <CalcButton
                  label="5"
                  ariaLabel="5"
                  variant="number"
                  isPressed={pressedKey === '5'}
                  onClick={() => calc.inputDigit('5')}
                />
                <CalcButton
                  label="6"
                  ariaLabel="6"
                  variant="number"
                  isPressed={pressedKey === '6'}
                  onClick={() => calc.inputDigit('6')}
                />
                <CalcButton
                  label="×"
                  ariaLabel="Multiply"
                  variant="operator"
                  className="text-xl sm:text-2xl"
                  isPressed={pressedKey === '×'}
                  onClick={() => calc.inputOperator('×')}
                />
                <CalcButton
                  label="÷"
                  ariaLabel="Divide"
                  variant="operator"
                  className="text-xl sm:text-2xl"
                  isPressed={pressedKey === '÷'}
                  onClick={() => calc.inputOperator('÷')}
                />

                {/* Row 5: C, 1, 2, 3, + (tall row-span-2), − */}
                <CalcButton
                  label="C"
                  ariaLabel="Clear Entry"
                  variant="clear"
                  isPressed={pressedKey === 'C'}
                  onClick={calc.clearEntry}
                />
                <CalcButton
                  label="1"
                  ariaLabel="1"
                  variant="number"
                  isPressed={pressedKey === '1'}
                  onClick={() => calc.inputDigit('1')}
                />
                <CalcButton
                  label="2"
                  ariaLabel="2"
                  variant="number"
                  isPressed={pressedKey === '2'}
                  onClick={() => calc.inputDigit('2')}
                />
                <CalcButton
                  label="3"
                  ariaLabel="3"
                  variant="number"
                  isPressed={pressedKey === '3'}
                  onClick={() => calc.inputDigit('3')}
                />
                <CalcButton
                  label="+"
                  ariaLabel="Add"
                  variant="operator"
                  className="row-span-2 text-2xl sm:text-[26px]"
                  isPressed={pressedKey === '+'}
                  onClick={() => calc.inputOperator('+')}
                />
                <CalcButton
                  label="−"
                  ariaLabel="Subtract"
                  variant="operator"
                  className="text-xl sm:text-2xl"
                  isPressed={pressedKey === '−'}
                  onClick={() => calc.inputOperator('−')}
                />

                {/* Row 6: 0, 00, 000, ., (+ spans here), = */}
                <CalcButton
                  label="0"
                  ariaLabel="0"
                  variant="number"
                  isPressed={pressedKey === '0'}
                  onClick={() => calc.inputDigit('0')}
                />
                <CalcButton
                  label="00"
                  ariaLabel="Double zero"
                  variant="number"
                  className="text-sm sm:text-base"
                  onClick={() => calc.inputDigit('00')}
                />
                <CalcButton
                  label="000"
                  ariaLabel="Triple zero"
                  variant="number"
                  className="text-xs sm:text-sm"
                  onClick={() => calc.inputDigit('000')}
                />
                <CalcButton
                  label="."
                  ariaLabel="Decimal point"
                  variant="number"
                  className="text-xl sm:text-2xl"
                  isPressed={pressedKey === '.'}
                  onClick={calc.inputDecimal}
                />
                <CalcButton
                  label="="
                  ariaLabel="Equals"
                  variant="equals"
                  className="text-xl sm:text-2xl"
                  isPressed={pressedKey === '='}
                  onClick={calc.evaluateEquals}
                />
              </div>
            </div>

            {/* Bottom Chassis Footer Label */}
            <footer className="mt-3 pt-0.5 text-center select-none">
              <p className="text-[11px] sm:text-xs font-medium tracking-[0.14em] text-zinc-400">
                Professional Desktop Calculator
              </p>
            </footer>
          </section>

          {/* Desktop Side History Panel */}
          {historyOpen && (
            <aside className="hidden lg:block w-[320px] max-h-[650px] shrink-0">
              <HistoryPanel
                history={calc.history}
                grouping={calc.grouping}
                onRecall={calc.recallFromHistory}
                onClear={calc.clearHistory}
                onClose={() => setHistoryOpen(false)}
              />
            </aside>
          )}
        </div>
      </main>

      {/* Mobile / Tablet Bottom Sheet History Drawer */}
      {historyOpen && (
        <div
          className="lg:hidden fixed inset-0 z-40 bg-black/60 backdrop-blur-sm flex items-end"
          onClick={() => setHistoryOpen(false)}
        >
          <div
            className="w-full h-[70dvh] max-h-[540px]"
            onClick={(e) => e.stopPropagation()}
          >
            <HistoryPanel
              history={calc.history}
              grouping={calc.grouping}
              onRecall={(val) => {
                calc.recallFromHistory(val);
                setHistoryOpen(false);
              }}
              onClear={calc.clearHistory}
              onClose={() => setHistoryOpen(false)}
            />
          </div>
        </div>
      )}

      {/* Configurable Tax Rate Dialog */}
      {taxModalOpen && (
        <TaxRateModal
          currentRate={calc.taxRate}
          onSave={calc.setTaxRate}
          onClose={() => setTaxModalOpen(false)}
        />
      )}
    </div>
  );
}

export default App;
