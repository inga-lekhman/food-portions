/**
 * Exact rational numbers. Adding portion shares as floating point drifts
 * (1/3 + 1/3 + 1/3 may not equal 1), so shares are kept as integer ratios.
 */
export interface Fraction {
  readonly n: bigint;
  readonly d: bigint;
}

export const ZERO: Fraction = { n: 0n, d: 1n };
export const ONE: Fraction = { n: 1n, d: 1n };

function gcd(a: bigint, b: bigint): bigint {
  while (b !== 0n) [a, b] = [b, a % b];
  return a < 0n ? -a : a;
}

export function fraction(n: number | bigint, d: number | bigint): Fraction {
  const num = BigInt(n);
  const den = BigInt(d);
  if (den <= 0n) throw new RangeError('Denominator must be positive');
  const g = gcd(num, den) || 1n;
  return { n: num / g, d: den / g };
}

export const add = (a: Fraction, b: Fraction): Fraction =>
  fraction(a.n * b.d + b.n * a.d, a.d * b.d);

export const subtract = (a: Fraction, b: Fraction): Fraction =>
  fraction(a.n * b.d - b.n * a.d, a.d * b.d);

/** floor(f × integer), for non-negative f. */
export const floorTimes = (f: Fraction, integer: number): number =>
  Number((f.n * BigInt(integer)) / f.d);

export const toNumber = (f: Fraction): number => Number(f.n) / Number(f.d);
