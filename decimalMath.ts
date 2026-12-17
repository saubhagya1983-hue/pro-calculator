export type Operator = '+' | '−' | '×' | '÷';
export type GroupingMode = 'standard' | 'indian' | 'none';

export const MAX_DIGITS = 14;

/**
 * Exact BigInt-backed decimal representation: value = coeff * 10^(-scale)
 */
interface BigDec {
  coeff: bigint;
  scale: number;
}

function parseBigDec(raw: string): BigDec {
  const cleaned = raw.trim();
  if (!cleaned || cleaned === '-' || cleaned === '.') {
    return { coeff: 0n, scale: 0 };
  }

  // Handle scientific notation if ever passed
  if (/[eE]/.test(cleaned)) {
    const [mantissa, expStr] = cleaned.split(/[eE]/);
    const exp = parseInt(expStr, 10);
    const base = parseBigDec(mantissa);
    if (exp >= 0) {
      if (exp <= base.scale) {
        return { coeff: base.coeff, scale: base.scale - exp };
      }
      return { coeff: base.coeff * 10n ** BigInt(exp - base.scale), scale: 0 };
    }
    return { coeff: base.coeff, scale: base.scale + Math.abs(exp) };
  }

  const neg = cleaned.startsWith('-');
  const unsigned = neg ? cleaned.slice(1) : cleaned;
  const parts = unsigned.split('.');
  const intPart = (parts[0] || '0').replace(/^0+(?=\d)/, '');
  const fracPart = parts[1] || '';
  const scale = fracPart.length;
  const digits = (intPart + fracPart) || '0';
  let coeff = BigInt(digits);
  if (neg && coeff !== 0n) coeff = -coeff;
  return { coeff, scale };
}

function trimBigDec(d: BigDec): BigDec {
  if (d.coeff === 0n) return { coeff: 0n, scale: 0 };
  let coeff = d.coeff;
  let scale = d.scale;
  while (scale > 0 && coeff % 10n === 0n) {
    coeff /= 10n;
    scale -= 1;
  }
  return { coeff, scale };
}

function bigDecToString(d: BigDec): string {
  const trimmed = trimBigDec(d);
  if (trimmed.coeff === 0n) return '0';
  const neg = trimmed.coeff < 0n;
  const absStr = (neg ? -trimmed.coeff : trimmed.coeff).toString();
  if (trimmed.scale === 0) {
    return (neg ? '-' : '') + absStr;
  }
  if (absStr.length <= trimmed.scale) {
    const padded = '0'.repeat(trimmed.scale - absStr.length) + absStr;
    return (neg ? '-' : '') + '0.' + padded;
  }
  const splitIdx = absStr.length - trimmed.scale;
  return (neg ? '-' : '') + absStr.slice(0, splitIdx) + '.' + absStr.slice(splitIdx);
}

function alignScales(a: BigDec, b: BigDec): { ac: bigint; bc: bigint; scale: number } {
  const scale = Math.max(a.scale, b.scale);
  const ac = a.coeff * 10n ** BigInt(scale - a.scale);
  const bc = b.coeff * 10n ** BigInt(scale - b.scale);
  return { ac, bc, scale };
}

/**
 * Round a BigDec result cleanly to fit up to `maxDigits` significant digits
 * without floating-point representation drift.
 */
function roundToMaxSignificant(d: BigDec, maxDigits = MAX_DIGITS): BigDec {
  const trimmed = trimBigDec(d);
  if (trimmed.coeff === 0n) return { coeff: 0n, scale: 0 };

  const neg = trimmed.coeff < 0n;
  const absCoeff = neg ? -trimmed.coeff : trimmed.coeff;
  const str = absCoeff.toString();

  // Count integer digits vs total digits
  const intDigits = str.length - trimmed.scale;
  if (intDigits > maxDigits) {
    // Exceeds 14 integer digits; handle overflow in caller or scientific notation
    return trimmed;
  }

  // Allow up to maxDigits total significant digits, capping fractional digits so total digits <= maxDigits
  const allowedTotalDigits = maxDigits;
  if (str.length <= allowedTotalDigits) {
    return trimmed;
  }

  const drop = str.length - allowedTotalDigits;
  const divisor = 10n ** BigInt(drop);
  const quotient = absCoeff / divisor;
  const remainder = absCoeff % divisor;
  const half = divisor / 2n;
  const roundedAbs = remainder >= half ? quotient + 1n : quotient;
  const newScale = Math.max(0, trimmed.scale - drop);
  return trimBigDec({ coeff: neg ? -roundedAbs : roundedAbs, scale: newScale });
}

export function normalizeResultString(raw: string): { value: string; error?: string } {
  if (!raw || raw === 'NaN' || raw === 'Infinity' || raw === '-Infinity') {
    return { value: '0', error: 'Invalid calculation' };
  }

  const dec = trimBigDec(parseBigDec(raw));
  if (dec.coeff === 0n) return { value: '0' };

  const neg = dec.coeff < 0n;
  const absStr = (neg ? -dec.coeff : dec.coeff).toString();
  const intDigits = absStr.length - dec.scale;

  // If integer part is huge (> 14 digits), format compactly in scientific notation or overflow error if extreme
  if (intDigits > MAX_DIGITS) {
    if (intDigits > 99) {
      return { value: '0', error: 'Overflow: number too large' };
    }
    const lead = absStr[0];
    const frac = absStr.slice(1, 9).replace(/0+$/, '');
    const exp = intDigits - 1;
    return { value: `${neg ? '-' : ''}${lead}${frac ? '.' + frac : ''}e+${exp}` };
  }

  const rounded = roundToMaxSignificant(dec, MAX_DIGITS);
  return { value: bigDecToString(rounded) };
}

export function addDec(aStr: string, bStr: string): string {
  const a = parseBigDec(aStr);
  const b = parseBigDec(bStr);
  const { ac, bc, scale } = alignScales(a, b);
  return bigDecToString(roundToMaxSignificant({ coeff: ac + bc, scale }));
}

export function subDec(aStr: string, bStr: string): string {
  const a = parseBigDec(aStr);
  const b = parseBigDec(bStr);
  const { ac, bc, scale } = alignScales(a, b);
  return bigDecToString(roundToMaxSignificant({ coeff: ac - bc, scale }));
}

export function mulDec(aStr: string, bStr: string): string {
  const a = parseBigDec(aStr);
  const b = parseBigDec(bStr);
  return bigDecToString(
    roundToMaxSignificant({ coeff: a.coeff * b.coeff, scale: a.scale + b.scale })
  );
}

export function divDec(aStr: string, bStr: string): { value: string; error?: string } {
  const a = parseBigDec(aStr);
  const b = parseBigDec(bStr);
  if (b.coeff === 0n) {
    return { value: '0', error: 'Cannot divide by zero' };
  }

  const extraPrecision = 20;
  const neg = (a.coeff < 0n) !== (b.coeff < 0n);
  const absA = a.coeff < 0n ? -a.coeff : a.coeff;
  const absB = b.coeff < 0n ? -b.coeff : b.coeff;

  // Compute (absA * 10^(b.scale - a.scale + extraPrecision)) / absB
  const shift = b.scale - a.scale + extraPrecision;
  let scaledNum = absA;
  let resultScale = extraPrecision;
  if (shift >= 0) {
    scaledNum = absA * 10n ** BigInt(shift);
  } else {
    resultScale = extraPrecision + Math.abs(shift);
  }

  const q = scaledNum / absB;
  const rem = scaledNum % absB;
  const roundedQ = rem * 2n >= absB ? q + 1n : q;
  const finalDec: BigDec = { coeff: neg ? -roundedQ : roundedQ, scale: resultScale };
  return normalizeResultString(bigDecToString(finalDec));
}

export function sqrtDec(aStr: string): { value: string; error?: string } {
  const a = parseBigDec(aStr);
  if (a.coeff < 0n) {
    return { value: '0', error: 'Invalid input: negative square root' };
  }
  if (a.coeff === 0n) {
    return { value: '0' };
  }

  // Scale so that total precision after sqrt is 18 fractional digits:
  // sqrt(coeff * 10^-scale) = sqrt(coeff * 10^(2*P - scale)) * 10^-P
  const P = 18;
  let targetScale = 2 * P - a.scale;
  let n = a.coeff;
  if (targetScale < 0) {
    // Ensure even scale adjustment
    const extra = Math.ceil(Math.abs(targetScale) / 2);
    const adjP = P + extra;
    n = a.coeff * 10n ** BigInt(2 * adjP - a.scale);
    const root = bigIntSqrt(n);
    return normalizeResultString(bigDecToString({ coeff: root, scale: adjP }));
  }

  n = a.coeff * 10n ** BigInt(targetScale);
  const root = bigIntSqrt(n);
  return normalizeResultString(bigDecToString({ coeff: root, scale: P }));
}

function bigIntSqrt(n: bigint): bigint {
  if (n < 0n) throw new Error('Negative sqrt');
  if (n < 2n) return n;
  // Newton's method
  let x = 1n << BigInt((n.toString(2).length + 1) >> 1);
  while (true) {
    const y = (x + n / x) >> 1n;
    if (y >= x) return x;
    x = y;
  }
}

export function negateDec(aStr: string): string {
  const a = trimBigDec(parseBigDec(aStr));
  if (a.coeff === 0n) return '0';
  if (aStr.startsWith('-')) return aStr.slice(1);
  return '-' + aStr;
}

export function isZeroDec(aStr: string): boolean {
  return parseBigDec(aStr).coeff === 0n;
}

export function applyBinaryOp(
  a: string,
  op: Operator,
  b: string
): { value: string; error?: string } {
  switch (op) {
    case '+':
      return normalizeResultString(addDec(a, b));
    case '−':
      return normalizeResultString(subDec(a, b));
    case '×':
      return normalizeResultString(mulDec(a, b));
    case '÷':
      return divDec(a, b);
  }
}

/**
 * Evaluate a flat infix token array [num0, op0, num1, op1, ..., numN]
 * respecting standard operator precedence (× and ÷ before + and −).
 */
export function evaluateTokensWithPrecedence(
  numbers: string[],
  operators: Operator[]
): { value: string; error?: string } {
  if (numbers.length === 0) return { value: '0' };
  if (numbers.length === 1) return normalizeResultString(numbers[0]);

  const nums = [...numbers];
  const ops = [...operators];

  // Pass 1: × and ÷ left-to-right
  let i = 0;
  while (i < ops.length) {
    if (ops[i] === '×' || ops[i] === '÷') {
      const res = applyBinaryOp(nums[i], ops[i], nums[i + 1]);
      if (res.error) return res;
      nums.splice(i, 2, res.value);
      ops.splice(i, 1);
    } else {
      i += 1;
    }
  }

  // Pass 2: + and − left-to-right
  let acc = nums[0];
  for (let j = 0; j < ops.length; j += 1) {
    const res = applyBinaryOp(acc, ops[j], nums[j + 1]);
    if (res.error) return res;
    acc = res.value;
  }

  return normalizeResultString(acc);
}

/**
 * Format a numeric string with thousands separators while preserving
 * active typing states like "12." or "12.00".
 */
export function formatDisplayNumber(raw: string, grouping: GroupingMode = 'standard'): string {
  if (!raw) return '0';
  if (raw.includes('e') || raw.includes('E')) return raw;

  const neg = raw.startsWith('-');
  const unsigned = neg ? raw.slice(1) : raw;
  const hasDot = unsigned.includes('.');
  const [intPartRaw, fracPart = ''] = unsigned.split('.');
  const intPart = intPartRaw || '0';

  let formattedInt = intPart;
  if (grouping === 'standard') {
    formattedInt = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  } else if (grouping === 'indian') {
    if (intPart.length > 3) {
      const lastThree = intPart.slice(-3);
      const rest = intPart.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
      formattedInt = `${rest},${lastThree}`;
    }
  }

  const sign = neg ? '-' : '';
  return hasDot ? `${sign}${formattedInt}.${fracPart}` : `${sign}${formattedInt}`;
}

export function countSignificantInputDigits(raw: string): number {
  return raw.replace(/[^0-9]/g, '').length;
}
