import { useCallback, useEffect, useState } from 'react';
import {
  addDec,
  applyBinaryOp,
  countSignificantInputDigits,
  divDec,
  evaluateTokensWithPrecedence,
  formatDisplayNumber,
  GroupingMode,
  isZeroDec,
  MAX_DIGITS,
  mulDec,
  negateDec,
  normalizeResultString,
  Operator,
  sqrtDec,
  subDec,
} from '../utils/decimalMath';
import { KeyTone, playKeySound } from '../utils/sound';

export interface HistoryEntry {
  id: string;
  expression: string;
  result: string;
  tag?: 'CALC' | 'TAX+' | 'TAX−' | 'MU' | 'GT' | '√';
  timestamp: number;
}

export interface RecheckStep {
  index: number;
  label: string;
  value: string;
}

export type LcdTheme = 'light' | 'dark';

interface CalcState {
  currentInput: string;
  numbers: string[];
  operators: Operator[];
  expressionLine: string;
  isNewEntry: boolean;
  justEvaluated: boolean;
  pendingSqrt: boolean;
  lastBinaryOp: Operator | null;
  lastBinaryOperand: string | null;
  error: string | null;
  memory: string;
  grandTotal: string;
  gtJustPressed: boolean;
  steps: RecheckStep[];
  recheckIndex: number | null;
  statusBanner: string | null;
}

const STORAGE_KEYS = {
  HISTORY: 'pro_calc_history_v1',
  TAX_RATE: 'pro_calc_tax_rate_v1',
  SOUND: 'pro_calc_sound_v1',
  LCD_THEME: 'pro_calc_lcd_theme_v1',
  GROUPING: 'pro_calc_grouping_v1',
};

const INITIAL_CALC_STATE: CalcState = {
  currentInput: '0',
  numbers: [],
  operators: [],
  expressionLine: '',
  isNewEntry: true,
  justEvaluated: false,
  pendingSqrt: false,
  lastBinaryOp: null,
  lastBinaryOperand: null,
  error: null,
  memory: '0',
  grandTotal: '0',
  gtJustPressed: false,
  steps: [],
  recheckIndex: null,
  statusBanner: null,
};

function loadSaved<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function useCalculator() {
  const [state, setState] = useState<CalcState>(INITIAL_CALC_STATE);
  const [history, setHistory] = useState<HistoryEntry[]>(() =>
    loadSaved<HistoryEntry[]>(STORAGE_KEYS.HISTORY, [])
  );
  const [taxRate, setTaxRateState] = useState<number>(() =>
    loadSaved<number>(STORAGE_KEYS.TAX_RATE, 10)
  );
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() =>
    loadSaved<boolean>(STORAGE_KEYS.SOUND, true)
  );
  const [lcdTheme, setLcdTheme] = useState<LcdTheme>(() =>
    loadSaved<LcdTheme>(STORAGE_KEYS.LCD_THEME, 'light')
  );
  const [grouping, setGrouping] = useState<GroupingMode>(() =>
    loadSaved<GroupingMode>(STORAGE_KEYS.GROUPING, 'standard')
  );

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(history));
    } catch {
      // ignore storage quota errors
    }
  }, [history]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.TAX_RATE, JSON.stringify(taxRate));
    } catch {}
  }, [taxRate]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.SOUND, JSON.stringify(soundEnabled));
    } catch {}
  }, [soundEnabled]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.LCD_THEME, JSON.stringify(lcdTheme));
    } catch {}
  }, [lcdTheme]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.GROUPING, JSON.stringify(grouping));
    } catch {}
  }, [grouping]);

  const buzz = useCallback(
    (tone: KeyTone = 'digit') => {
      if (soundEnabled) {
        playKeySound(tone);
      }
    },
    [soundEnabled]
  );

  const pushHistory = useCallback(
    (expression: string, result: string, tag: HistoryEntry['tag'] = 'CALC') => {
      const entry: HistoryEntry = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        expression,
        result,
        tag,
        timestamp: Date.now(),
      };
      setHistory((prev) => [entry, ...prev].slice(0, 100));
    },
    []
  );

  const setTaxRate = useCallback((nextRate: number) => {
    if (!Number.isFinite(nextRate)) return;
    const clamped = Math.max(0, Math.min(100, Math.round(nextRate * 1000) / 1000));
    setTaxRateState(clamped);
    setState((s) => ({
      ...s,
      statusBanner: `TAX RATE SET: ${clamped}%`,
    }));
  }, []);

  const formatExprPreview = useCallback(
    (nums: string[], ops: Operator[], grp: GroupingMode) => {
      let out = '';
      for (let i = 0; i < nums.length; i += 1) {
        out += formatDisplayNumber(nums[i], grp);
        if (ops[i]) {
          out += ` ${ops[i]} `;
        }
      }
      return out;
    },
    []
  );

  const buildStepsFromExpr = (nums: string[], ops: Operator[], finalResult: string): RecheckStep[] => {
    const steps: RecheckStep[] = [];
    nums.forEach((n, idx) => {
      const prefix = idx === 0 ? '' : `${ops[idx - 1]} `;
      steps.push({
        index: idx + 1,
        label: `${prefix}${formatDisplayNumber(n, grouping)}`,
        value: n,
      });
    });
    steps.push({
      index: nums.length + 1,
      label: `= ${formatDisplayNumber(finalResult, grouping)}`,
      value: finalResult,
    });
    return steps;
  };

  const inputDigit = useCallback(
    (token: '0' | '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '00' | '000') => {
      buzz('digit');
      setState((prev) => {
        // Exit error or recheck cleanly
        if (prev.error || prev.recheckIndex !== null) {
          const startVal = token === '00' || token === '000' ? '0' : token;
          return {
            ...INITIAL_CALC_STATE,
            memory: prev.memory,
            grandTotal: prev.error ? prev.grandTotal : prev.grandTotal,
            currentInput: startVal,
            isNewEntry: false,
          };
        }

        if (prev.justEvaluated && !prev.pendingSqrt) {
          const startVal = token === '00' || token === '000' ? '0' : token;
          return {
            ...prev,
            currentInput: startVal,
            numbers: [],
            operators: [],
            expressionLine: '',
            isNewEntry: false,
            justEvaluated: false,
            gtJustPressed: false,
            statusBanner: null,
          };
        }

        let next = prev.currentInput;
        if (prev.isNewEntry || next === '0') {
          if (token === '0' || token === '00' || token === '000') {
            next = '0';
          } else {
            next = token;
          }
        } else {
          const currentDigits = countSignificantInputDigits(next);
          const remaining = MAX_DIGITS - currentDigits;
          if (remaining <= 0) return prev;
          const appendStr = token.slice(0, remaining);
          next = next + appendStr;
        }

        return {
          ...prev,
          currentInput: next,
          isNewEntry: false,
          gtJustPressed: false,
          statusBanner: null,
        };
      });
    },
    [buzz]
  );

  const inputDecimal = useCallback(() => {
    buzz('digit');
    setState((prev) => {
      if (prev.error || prev.recheckIndex !== null) {
        return {
          ...INITIAL_CALC_STATE,
          memory: prev.memory,
          grandTotal: prev.grandTotal,
          currentInput: '0.',
          isNewEntry: false,
        };
      }

      if (prev.justEvaluated && !prev.pendingSqrt) {
        return {
          ...prev,
          currentInput: '0.',
          numbers: [],
          operators: [],
          expressionLine: '',
          isNewEntry: false,
          justEvaluated: false,
          gtJustPressed: false,
          statusBanner: null,
        };
      }

      if (prev.isNewEntry) {
        return {
          ...prev,
          currentInput: '0.',
          isNewEntry: false,
          gtJustPressed: false,
          statusBanner: null,
        };
      }

      if (prev.currentInput.includes('.')) return prev;
      return {
        ...prev,
        currentInput: prev.currentInput + '.',
        isNewEntry: false,
        statusBanner: null,
      };
    });
  }, [buzz]);

  const inputBackspace = useCallback(() => {
    buzz('action');
    setState((prev) => {
      if (prev.error) {
        return { ...prev, error: null, currentInput: '0', isNewEntry: true };
      }
      if (prev.recheckIndex !== null) {
        return { ...prev, recheckIndex: null };
      }
      if (prev.justEvaluated || prev.isNewEntry) {
        return prev;
      }
      const next = prev.currentInput.slice(0, -1);
      if (!next || next === '-') {
        return { ...prev, currentInput: '0', isNewEntry: true };
      }
      return { ...prev, currentInput: next };
    });
  }, [buzz]);

  const clearEntry = useCallback(() => {
    buzz('clear');
    setState((prev) => ({
      ...prev,
      currentInput: '0',
      isNewEntry: true,
      pendingSqrt: false,
      error: null,
      recheckIndex: null,
      gtJustPressed: false,
      statusBanner: null,
    }));
  }, [buzz]);

  const allClear = useCallback(() => {
    buzz('clear');
    setState((prev) => ({
      ...INITIAL_CALC_STATE,
      memory: prev.memory,
    }));
  }, [buzz]);

  const toggleSign = useCallback(() => {
    buzz('action');
    setState((prev) => {
      if (prev.error) return prev;
      const negated = negateDec(prev.currentInput);
      return {
        ...prev,
        currentInput: negated,
        isNewEntry: prev.justEvaluated ? false : prev.isNewEntry,
        gtJustPressed: false,
        statusBanner: null,
      };
    });
  }, [buzz]);

  const inputOperator = useCallback(
    (op: Operator) => {
      setState((prev) => {
        if (prev.error) {
          buzz('error');
          return prev;
        }
        buzz('action');

        // Resolve prefix √ if active before applying operator
        let activeVal = prev.currentInput;
        if (prev.pendingSqrt) {
          const sq = sqrtDec(activeVal);
          if (sq.error) {
            buzz('error');
            return { ...prev, error: sq.error, pendingSqrt: false };
          }
          activeVal = sq.value;
        }

        // If user just pressed another operator without entering a new number, swap operator
        if (prev.isNewEntry && !prev.justEvaluated && prev.operators.length > 0 && !prev.pendingSqrt) {
          const nextOps = [...prev.operators];
          nextOps[nextOps.length - 1] = op;
          return {
            ...prev,
            operators: nextOps,
            expressionLine: formatExprPreview(prev.numbers, nextOps, grouping),
            gtJustPressed: false,
            recheckIndex: null,
            statusBanner: null,
          };
        }

        // Continuous calculation after =
        const baseNums = prev.justEvaluated ? [activeVal] : [...prev.numbers, activeVal];
        const baseOps = prev.justEvaluated ? [op] : [...prev.operators, op];

        // Show intermediate evaluated preview if precedence allows (all prev ops >= current precedence)
        let previewDisplay = activeVal;
        if (!prev.justEvaluated && baseNums.length >= 2) {
          if (op === '+' || op === '−') {
            const evalRes = evaluateTokensWithPrecedence(baseNums, baseOps.slice(0, -1));
            if (evalRes.error) {
              buzz('error');
              return { ...prev, error: evalRes.error };
            }
            previewDisplay = evalRes.value;
          } else {
            // × or ÷: evaluate contiguous trailing × / ÷ chain if any
            const prevOp = baseOps[baseOps.length - 2];
            if (prevOp === '×' || prevOp === '÷') {
              const tailRes = applyBinaryOp(
                baseNums[baseNums.length - 2],
                prevOp,
                baseNums[baseNums.length - 1]
              );
              if (tailRes.error) {
                buzz('error');
                return { ...prev, error: tailRes.error };
              }
              previewDisplay = tailRes.value;
            }
          }
        }

        return {
          ...prev,
          currentInput: previewDisplay,
          numbers: baseNums,
          operators: baseOps,
          expressionLine: formatExprPreview(baseNums, baseOps, grouping),
          isNewEntry: true,
          justEvaluated: false,
          pendingSqrt: false,
          gtJustPressed: false,
          recheckIndex: null,
          statusBanner: null,
        };
      });
    },
    [buzz, formatExprPreview, grouping]
  );

  const evaluateEquals = useCallback(() => {
    setState((prev) => {
      if (prev.error) {
        buzz('error');
        return prev;
      }

      // Resolve prefix √
      if (prev.pendingSqrt) {
        const sq = sqrtDec(prev.currentInput);
        if (sq.error) {
          buzz('error');
          return { ...prev, error: sq.error, pendingSqrt: false };
        }
        const exprText =
          prev.numbers.length > 0
            ? `${formatExprPreview(prev.numbers, prev.operators, grouping)}√(${formatDisplayNumber(prev.currentInput, grouping)})`
            : `√(${formatDisplayNumber(prev.currentInput, grouping)})`;

        if (prev.numbers.length === 0) {
          buzz('equals');
          pushHistory(exprText, sq.value, '√');
          const nextGT = addDec(prev.grandTotal, sq.value);
          return {
            ...prev,
            currentInput: sq.value,
            expressionLine: `${exprText} =`,
            isNewEntry: true,
            justEvaluated: true,
            pendingSqrt: false,
            grandTotal: nextGT,
            steps: [
              { index: 1, label: exprText, value: prev.currentInput },
              { index: 2, label: `= ${formatDisplayNumber(sq.value, grouping)}`, value: sq.value },
            ],
            recheckIndex: null,
            statusBanner: null,
          };
        }

        const allNums = [...prev.numbers, sq.value];
        const res = evaluateTokensWithPrecedence(allNums, prev.operators);
        if (res.error) {
          buzz('error');
          return { ...prev, error: res.error, pendingSqrt: false };
        }
        buzz('equals');
        pushHistory(exprText, res.value, 'CALC');
        const nextGT = addDec(prev.grandTotal, res.value);
        return {
          ...prev,
          currentInput: res.value,
          numbers: [],
          operators: [],
          expressionLine: `${exprText} =`,
          isNewEntry: true,
          justEvaluated: true,
          pendingSqrt: false,
          lastBinaryOp: prev.operators[prev.operators.length - 1] ?? null,
          lastBinaryOperand: sq.value,
          grandTotal: nextGT,
          steps: buildStepsFromExpr(allNums, prev.operators, res.value),
          recheckIndex: null,
          statusBanner: null,
        };
      }

      // Repeated equals: repeat last binary op & operand
      if (prev.justEvaluated && prev.numbers.length === 0) {
        if (!prev.lastBinaryOp || prev.lastBinaryOperand === null) {
          buzz('equals');
          return prev;
        }
        const res = applyBinaryOp(prev.currentInput, prev.lastBinaryOp, prev.lastBinaryOperand);
        if (res.error) {
          buzz('error');
          return { ...prev, error: res.error };
        }
        buzz('equals');
        const exprText = `${formatDisplayNumber(prev.currentInput, grouping)} ${prev.lastBinaryOp} ${formatDisplayNumber(prev.lastBinaryOperand, grouping)}`;
        pushHistory(exprText, res.value, 'CALC');
        const nextGT = addDec(prev.grandTotal, res.value);
        return {
          ...prev,
          currentInput: res.value,
          expressionLine: `${exprText} =`,
          isNewEntry: true,
          justEvaluated: true,
          grandTotal: nextGT,
          steps: buildStepsFromExpr(
            [prev.currentInput, prev.lastBinaryOperand],
            [prev.lastBinaryOp],
            res.value
          ),
          recheckIndex: null,
          statusBanner: null,
        };
      }

      // No pending operators -> confirm current value cleanly
      if (prev.operators.length === 0) {
        buzz('equals');
        const norm = normalizeResultString(prev.currentInput);
        return {
          ...prev,
          currentInput: norm.value,
          isNewEntry: true,
          justEvaluated: true,
          recheckIndex: null,
          statusBanner: null,
        };
      }

      const allNums = [...prev.numbers, prev.currentInput];
      const res = evaluateTokensWithPrecedence(allNums, prev.operators);
      if (res.error) {
        buzz('error');
        return { ...prev, error: res.error };
      }

      buzz('equals');
      const exprText = formatExprPreview(allNums, prev.operators, grouping);
      pushHistory(exprText, res.value, 'CALC');
      const nextGT = addDec(prev.grandTotal, res.value);

      return {
        ...prev,
        currentInput: res.value,
        numbers: [],
        operators: [],
        expressionLine: `${exprText} =`,
        isNewEntry: true,
        justEvaluated: true,
        lastBinaryOp: prev.operators[prev.operators.length - 1],
        lastBinaryOperand: prev.currentInput,
        grandTotal: nextGT,
        gtJustPressed: false,
        steps: buildStepsFromExpr(allNums, prev.operators, res.value),
        recheckIndex: null,
        statusBanner: null,
      };
    });
  }, [buzz, formatExprPreview, grouping, pushHistory]);

  const applyPercent = useCallback(() => {
    setState((prev) => {
      if (prev.error) {
        buzz('error');
        return prev;
      }

      // No pending operator -> divide by 100 (e.g. 15% -> 0.15)
      if (prev.operators.length === 0 || prev.justEvaluated) {
        const res = divDec(prev.currentInput, '100');
        if (res.error) {
          buzz('error');
          return { ...prev, error: res.error };
        }
        buzz('action');
        return {
          ...prev,
          currentInput: res.value,
          expressionLine: `${formatDisplayNumber(prev.currentInput, grouping)}% =`,
          isNewEntry: true,
          justEvaluated: false,
          statusBanner: null,
        };
      }

      const lastOp = prev.operators[prev.operators.length - 1];
      const baseNum = prev.numbers[prev.numbers.length - 1];
      const pctVal = prev.currentInput;
      const ratioRes = divDec(pctVal, '100');
      if (ratioRes.error) {
        buzz('error');
        return { ...prev, error: ratioRes.error };
      }

      if (lastOp === '×' || lastOp === '÷') {
        const stepVal =
          lastOp === '×'
            ? normalizeResultString(mulDec(baseNum, ratioRes.value))
            : divDec(baseNum, ratioRes.value);
        if (stepVal.error) {
          buzz('error');
          return { ...prev, error: stepVal.error };
        }

        const prefixNums = prev.numbers.slice(0, -1);
        const prefixOps = prev.operators.slice(0, -1);
        const finalRes = evaluateTokensWithPrecedence([...prefixNums, stepVal.value], prefixOps);
        if (finalRes.error) {
          buzz('error');
          return { ...prev, error: finalRes.error };
        }

        buzz('equals');
        const exprText = `${formatExprPreview(prev.numbers, prev.operators, grouping)}${formatDisplayNumber(pctVal, grouping)}%`;
        pushHistory(exprText, finalRes.value, 'CALC');
        const nextGT = addDec(prev.grandTotal, finalRes.value);

        return {
          ...prev,
          currentInput: finalRes.value,
          numbers: [],
          operators: [],
          expressionLine: `${exprText} =`,
          isNewEntry: true,
          justEvaluated: true,
          lastBinaryOp: null,
          lastBinaryOperand: null,
          grandTotal: nextGT,
          steps: [
            { index: 1, label: formatDisplayNumber(baseNum, grouping), value: baseNum },
            { index: 2, label: `${lastOp} ${formatDisplayNumber(pctVal, grouping)}%`, value: pctVal },
            { index: 3, label: `= ${formatDisplayNumber(finalRes.value, grouping)}`, value: finalRes.value },
          ],
          recheckIndex: null,
          statusBanner: null,
        };
      }

      // + or − : base ± (base * pct / 100)
      const pctAmount = normalizeResultString(mulDec(baseNum, ratioRes.value));
      if (pctAmount.error) {
        buzz('error');
        return { ...prev, error: pctAmount.error };
      }

      const prefixNums = [...prev.numbers, pctAmount.value];
      const finalRes = evaluateTokensWithPrecedence(prefixNums, prev.operators);
      if (finalRes.error) {
        buzz('error');
        return { ...prev, error: finalRes.error };
      }

      buzz('equals');
      const exprText = `${formatExprPreview(prev.numbers, prev.operators, grouping)}${formatDisplayNumber(pctVal, grouping)}%`;
      pushHistory(exprText, finalRes.value, 'CALC');
      const nextGT = addDec(prev.grandTotal, finalRes.value);

      return {
        ...prev,
        currentInput: finalRes.value,
        numbers: [],
        operators: [],
        expressionLine: `${exprText} =`,
        isNewEntry: true,
        justEvaluated: true,
        lastBinaryOp: null,
        lastBinaryOperand: null,
        grandTotal: nextGT,
        steps: [
          { index: 1, label: formatDisplayNumber(baseNum, grouping), value: baseNum },
          {
            index: 2,
            label: `${lastOp} ${formatDisplayNumber(pctVal, grouping)}% (${formatDisplayNumber(pctAmount.value, grouping)})`,
            value: pctAmount.value,
          },
          { index: 3, label: `= ${formatDisplayNumber(finalRes.value, grouping)}`, value: finalRes.value },
        ],
        recheckIndex: null,
        statusBanner: null,
      };
    });
  }, [buzz, formatExprPreview, grouping, pushHistory]);

  const applySqrt = useCallback(() => {
    setState((prev) => {
      if (prev.error) {
        buzz('error');
        return prev;
      }

      // If user hasn't started typing digits yet (fresh 0 or right after an operator),
      // enter prefix √ mode so "√ 144 =" and "10 + √ 144 =" work just as well as "144 √"!
      if (
        prev.isNewEntry &&
        (isZeroDec(prev.currentInput) || prev.operators.length > 0) &&
        !prev.justEvaluated &&
        !prev.pendingSqrt
      ) {
        buzz('action');
        return {
          ...prev,
          currentInput: '0',
          pendingSqrt: true,
          expressionLine: `${formatExprPreview(prev.numbers, prev.operators, grouping)}√(`,
          recheckIndex: null,
          statusBanner: null,
        };
      }

      const sq = sqrtDec(prev.currentInput);
      if (sq.error) {
        buzz('error');
        return { ...prev, error: sq.error, pendingSqrt: false };
      }

      buzz('equals');
      const exprText = `√(${formatDisplayNumber(prev.currentInput, grouping)})`;

      if (prev.numbers.length === 0 || prev.justEvaluated) {
        pushHistory(exprText, sq.value, '√');
        const nextGT = addDec(prev.grandTotal, sq.value);
        return {
          ...prev,
          currentInput: sq.value,
          numbers: [],
          operators: [],
          expressionLine: `${exprText} =`,
          isNewEntry: true,
          justEvaluated: true,
          pendingSqrt: false,
          grandTotal: nextGT,
          steps: [
            { index: 1, label: exprText, value: prev.currentInput },
            { index: 2, label: `= ${formatDisplayNumber(sq.value, grouping)}`, value: sq.value },
          ],
          recheckIndex: null,
          statusBanner: null,
        };
      }

      // Inside an ongoing expression (e.g., 10 + 144 √ -> replaces 144 with 12)
      return {
        ...prev,
        currentInput: sq.value,
        isNewEntry: false,
        pendingSqrt: false,
        expressionLine: `${formatExprPreview(prev.numbers, prev.operators, grouping)}${exprText}`,
        recheckIndex: null,
        statusBanner: null,
      };
    });
  }, [buzz, formatExprPreview, grouping, pushHistory]);

  const applyTax = useCallback(
    (mode: 'plus' | 'minus') => {
      setState((prev) => {
        if (prev.error) {
          buzz('error');
          return prev;
        }

        const rateStr = String(taxRate);
        const multiplier = addDec('1', divDec(rateStr, '100').value);
        let targetBase = prev.currentInput;

        // If mid-expression, evaluate it first cleanly
        if (prev.operators.length > 0 && !prev.justEvaluated) {
          const evalRes = evaluateTokensWithPrecedence(
            [...prev.numbers, prev.currentInput],
            prev.operators
          );
          if (evalRes.error) {
            buzz('error');
            return { ...prev, error: evalRes.error };
          }
          targetBase = evalRes.value;
        }

        const res =
          mode === 'plus'
            ? normalizeResultString(mulDec(targetBase, multiplier))
            : divDec(targetBase, multiplier);

        if (res.error) {
          buzz('error');
          return { ...prev, error: res.error };
        }

        buzz('equals');
        const taxDelta =
          mode === 'plus' ? subDec(res.value, targetBase) : subDec(targetBase, res.value);
        const sign = mode === 'plus' ? '+' : '−';
        const tag = mode === 'plus' ? 'TAX+' : 'TAX−';
        const exprText = `${tag} (${taxRate}%) on ${formatDisplayNumber(targetBase, grouping)}`;
        pushHistory(exprText, res.value, tag);

        return {
          ...prev,
          currentInput: res.value,
          numbers: [],
          operators: [],
          expressionLine: `${tag} ${taxRate}% (${sign}${formatDisplayNumber(taxDelta, grouping)})`,
          isNewEntry: true,
          justEvaluated: true,
          pendingSqrt: false,
          grandTotal: addDec(prev.grandTotal, res.value),
          steps: [
            { index: 1, label: formatDisplayNumber(targetBase, grouping), value: targetBase },
            {
              index: 2,
              label: `${tag} ${taxRate}% (${sign}${formatDisplayNumber(taxDelta, grouping)})`,
              value: taxDelta,
            },
            { index: 3, label: `= ${formatDisplayNumber(res.value, grouping)}`, value: res.value },
          ],
          recheckIndex: null,
          statusBanner: null,
        };
      });
    },
    [buzz, grouping, pushHistory, taxRate]
  );

  const applyMarkup = useCallback(() => {
    setState((prev) => {
      if (prev.error) {
        buzz('error');
        return prev;
      }

      // Casio MU modes:
      // 1) A ÷ B MU => Gross Margin Pricing: A / (1 - B/100)
      // 2) A × B MU or A + B MU => Cost Markup: A * (1 + B/100)
      // 3) A − B MU => Markup % diff: ((A - B) / B) * 100
      // 4) Standalone A MU => applies configured rate as Cost Markup: A * (1 + taxRate/100)
      if (prev.operators.length > 0 && !prev.justEvaluated) {
        const lastOp = prev.operators[prev.operators.length - 1];
        const a = prev.numbers[prev.numbers.length - 1];
        const b = prev.currentInput;
        const bRatio = divDec(b, '100').value;

        let res: { value: string; error?: string };
        let desc = '';

        if (lastOp === '÷') {
          const denom = subDec('1', bRatio);
          if (isZeroDec(denom)) {
            buzz('error');
            return { ...prev, error: 'Markup margin cannot be 100%' };
          }
          res = divDec(a, denom);
          desc = `MU ${formatDisplayNumber(a, grouping)} ÷ (1 − ${formatDisplayNumber(b, grouping)}%)`;
        } else if (lastOp === '−') {
          if (isZeroDec(b)) {
            buzz('error');
            return { ...prev, error: 'Cannot divide by zero' };
          }
          const diff = subDec(a, b);
          const ratio = divDec(diff, b);
          if (ratio.error) {
            buzz('error');
            return { ...prev, error: ratio.error };
          }
          res = normalizeResultString(mulDec(ratio.value, '100'));
          desc = `MU% (${formatDisplayNumber(a, grouping)} − ${formatDisplayNumber(b, grouping)}) ÷ ${formatDisplayNumber(b, grouping)}`;
        } else {
          // × or +
          const factor = addDec('1', bRatio);
          res = normalizeResultString(mulDec(a, factor));
          desc = `MU ${formatDisplayNumber(a, grouping)} + ${formatDisplayNumber(b, grouping)}%`;
        }

        if (res.error) {
          buzz('error');
          return { ...prev, error: res.error };
        }

        buzz('equals');
        pushHistory(desc, res.value, 'MU');
        return {
          ...prev,
          currentInput: res.value,
          numbers: [],
          operators: [],
          expressionLine: `${desc} =`,
          isNewEntry: true,
          justEvaluated: true,
          pendingSqrt: false,
          grandTotal: addDec(prev.grandTotal, res.value),
          steps: [
            { index: 1, label: formatDisplayNumber(a, grouping), value: a },
            { index: 2, label: `MU ${formatDisplayNumber(b, grouping)}%`, value: b },
            { index: 3, label: `= ${formatDisplayNumber(res.value, grouping)}`, value: res.value },
          ],
          recheckIndex: null,
          statusBanner: null,
        };
      }

      // Standalone MU uses configured rate
      const factor = addDec('1', divDec(String(taxRate), '100').value);
      const res = normalizeResultString(mulDec(prev.currentInput, factor));
      if (res.error) {
        buzz('error');
        return { ...prev, error: res.error };
      }

      buzz('equals');
      const desc = `MU (${taxRate}%) on ${formatDisplayNumber(prev.currentInput, grouping)}`;
      pushHistory(desc, res.value, 'MU');
      return {
        ...prev,
        currentInput: res.value,
        numbers: [],
        operators: [],
        expressionLine: `${desc} =`,
        isNewEntry: true,
        justEvaluated: true,
        pendingSqrt: false,
        grandTotal: addDec(prev.grandTotal, res.value),
        recheckIndex: null,
        statusBanner: null,
      };
    });
  }, [buzz, grouping, pushHistory, taxRate]);

  const memoryAdd = useCallback(() => {
    setState((prev) => {
      if (prev.error) {
        buzz('error');
        return prev;
      }
      let val = prev.currentInput;
      if (prev.operators.length > 0 && !prev.justEvaluated) {
        const evalRes = evaluateTokensWithPrecedence([...prev.numbers, prev.currentInput], prev.operators);
        if (evalRes.error) {
          buzz('error');
          return { ...prev, error: evalRes.error };
        }
        val = evalRes.value;
      }
      buzz('action');
      const nextMem = normalizeResultString(addDec(prev.memory, val)).value;
      return {
        ...prev,
        currentInput: val,
        numbers: [],
        operators: [],
        memory: nextMem,
        isNewEntry: true,
        justEvaluated: true,
        statusBanner: `M+ (${formatDisplayNumber(nextMem, grouping)})`,
      };
    });
  }, [buzz, grouping]);

  const memorySubtract = useCallback(() => {
    setState((prev) => {
      if (prev.error) {
        buzz('error');
        return prev;
      }
      let val = prev.currentInput;
      if (prev.operators.length > 0 && !prev.justEvaluated) {
        const evalRes = evaluateTokensWithPrecedence([...prev.numbers, prev.currentInput], prev.operators);
        if (evalRes.error) {
          buzz('error');
          return { ...prev, error: evalRes.error };
        }
        val = evalRes.value;
      }
      buzz('action');
      const nextMem = normalizeResultString(subDec(prev.memory, val)).value;
      return {
        ...prev,
        currentInput: val,
        numbers: [],
        operators: [],
        memory: nextMem,
        isNewEntry: true,
        justEvaluated: true,
        statusBanner: `M− (${formatDisplayNumber(nextMem, grouping)})`,
      };
    });
  }, [buzz, grouping]);

  const memoryRecall = useCallback(() => {
    buzz('action');
    setState((prev) => ({
      ...prev,
      error: null,
      currentInput: prev.memory,
      isNewEntry: false,
      justEvaluated: false,
      recheckIndex: null,
      statusBanner: 'MR RECALLED',
    }));
  }, [buzz]);

  const memoryClear = useCallback(() => {
    buzz('clear');
    setState((prev) => ({
      ...prev,
      memory: '0',
      statusBanner: 'MEMORY CLEARED',
    }));
  }, [buzz]);

  const pressGrandTotal = useCallback(() => {
    buzz('action');
    setState((prev) => {
      if (prev.error) return prev;
      if (prev.gtJustPressed) {
        return {
          ...prev,
          grandTotal: '0',
          gtJustPressed: false,
          statusBanner: 'GT CLEARED',
        };
      }
      if (!isZeroDec(prev.grandTotal)) {
        pushHistory('Grand Total Recall', prev.grandTotal, 'GT');
      }
      return {
        ...prev,
        currentInput: prev.grandTotal,
        numbers: [],
        operators: [],
        expressionLine: 'GT (Press GT again to clear)',
        isNewEntry: true,
        justEvaluated: true,
        gtJustPressed: true,
        recheckIndex: null,
        statusBanner: null,
      };
    });
  }, [buzz, pushHistory]);

  const cycleDisplayGrouping = useCallback(() => {
    buzz('action');
    setGrouping((prev) => {
      const next: GroupingMode =
        prev === 'standard' ? 'indian' : prev === 'indian' ? 'none' : 'standard';
      const label =
        next === 'standard'
          ? 'DISP: 1,234,567'
          : next === 'indian'
            ? 'DISP: 12,34,567'
            : 'DISP: 1234567';
      setState((s) => ({ ...s, statusBanner: label }));
      return next;
    });
  }, [buzz]);

  const triggerRecheck = useCallback(() => {
    buzz('action');
    setState((prev) => {
      if (prev.steps.length === 0) {
        return { ...prev, statusBanner: 'NO STEPS TO RECHECK' };
      }
      const nextIdx =
        prev.recheckIndex === null
          ? 0
          : (prev.recheckIndex + 1) % prev.steps.length;
      const step = prev.steps[nextIdx];
      return {
        ...prev,
        recheckIndex: nextIdx,
        currentInput: step.value,
        expressionLine: `STEP ${String(step.index).padStart(2, '0')}/${String(prev.steps.length).padStart(2, '0')}: ${step.label}`,
        statusBanner: null,
      };
    });
  }, [buzz]);

  const stepRecheck = useCallback(
    (delta: -1 | 1) => {
      buzz('action');
      setState((prev) => {
        if (prev.steps.length === 0 || prev.recheckIndex === null) return prev;
        const len = prev.steps.length;
        const nextIdx = (prev.recheckIndex + delta + len) % len;
        const step = prev.steps[nextIdx];
        return {
          ...prev,
          recheckIndex: nextIdx,
          currentInput: step.value,
          expressionLine: `STEP ${String(step.index).padStart(2, '0')}/${String(len).padStart(2, '0')}: ${step.label}`,
          statusBanner: null,
        };
      });
    },
    [buzz]
  );

  const recallFromHistory = useCallback(
    (value: string) => {
      buzz('action');
      setState((prev) => ({
        ...prev,
        error: null,
        currentInput: value,
        isNewEntry: false,
        justEvaluated: false,
        recheckIndex: null,
        statusBanner: 'RECALLED FROM HISTORY',
      }));
    },
    [buzz]
  );

  const clearHistory = useCallback(() => {
    buzz('clear');
    setHistory([]);
  }, [buzz]);

  const displayText = state.error
    ? 'Error'
    : formatDisplayNumber(state.currentInput, grouping);

  const subDisplayText = state.error
    ? state.error
    : state.statusBanner
      ? state.statusBanner
      : state.expressionLine;

  return {
    state,
    displayText,
    subDisplayText,
    hasMemory: !isZeroDec(state.memory),
    hasGrandTotal: !isZeroDec(state.grandTotal),
    isRecheckActive: state.recheckIndex !== null,
    isRecheckVerified:
      state.recheckIndex !== null && state.recheckIndex === state.steps.length - 1,
    history,
    taxRate,
    setTaxRate,
    soundEnabled,
    setSoundEnabled,
    lcdTheme,
    setLcdTheme,
    grouping,
    inputDigit,
    inputDecimal,
    inputBackspace,
    clearEntry,
    allClear,
    toggleSign,
    inputOperator,
    evaluateEquals,
    applyPercent,
    applySqrt,
    applyTax,
    applyMarkup,
    memoryAdd,
    memorySubtract,
    memoryRecall,
    memoryClear,
    pressGrandTotal,
    cycleDisplayGrouping,
    triggerRecheck,
    stepRecheck,
    recallFromHistory,
    clearHistory,
  };
}
