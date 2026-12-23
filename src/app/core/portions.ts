import { add, floorTimes, Fraction, fraction, ONE, subtract, toNumber, ZERO } from './fraction';
import { DayRecord, Product } from './models';

/**
 * Portion rules. All products in one category share a single allowance of 100%:
 *   used share of a product = grams eaten / full portion
 *   category used           = sum of the shares
 *   remaining grams         = full portion × (1 − category used)
 *
 * Grams are handled as whole tenths, so 0.1 g is the finest amount.
 * `products` is always the full product list of ONE category.
 */
export const toTenths = (grams: number): number => Math.round(grams * 10);
const toGrams = (tenths: number): number => tenths / 10;

export function usedShare(
  products: readonly Product[],
  record: DayRecord,
  exceptId?: string,
): Fraction {
  return products.reduce((sum, p) => {
    const eaten = p.id === exceptId ? 0 : toTenths(record[p.id] ?? 0);
    return eaten > 0 ? add(sum, fraction(eaten, toTenths(p.portionGrams))) : sum;
  }, ZERO);
}

function availableTenths(product: Product, used: Fraction): number {
  const free = subtract(ONE, used);
  return free.n <= 0n ? 0 : floorTimes(free, toTenths(product.portionGrams));
}

/** Grams of `product` that can still be added on top of everything logged. */
export const remainingGrams = (
  product: Product,
  products: readonly Product[],
  record: DayRecord,
): number => toGrams(availableTenths(product, usedShare(products, record)));

/** Highest total for `product`, given what its alternatives already use. */
export const maxGrams = (
  product: Product,
  products: readonly Product[],
  record: DayRecord,
): number => toGrams(availableTenths(product, usedShare(products, record, product.id)));

/** Returns a new record with the amount clamped to 0…maxGrams. */
export function setAmount(
  product: Product,
  products: readonly Product[],
  record: DayRecord,
  grams: number,
): DayRecord {
  const wanted = Number.isFinite(grams) ? Math.max(0, toTenths(grams)) : 0;
  const tenths = Math.min(wanted, toTenths(maxGrams(product, products, record)));
  const { [product.id]: _previous, ...rest } = record;
  return tenths > 0 ? { ...rest, [product.id]: toGrams(tenths) } : rest;
}

/** Slider and +/− increment: finer for small portions such as oil or nuts. */
export const stepGrams = (product: Product): number => (product.portionGrams <= 20 ? 0.5 : 1);

export interface CategoryUsage {
  /** Used share as a number from 0 to 1, for display only. */
  readonly used: number;
  /** Whole percent. 0 and 100 appear only when exactly empty or full. */
  readonly percent: number;
  /** Nothing more can be added, not even 0.1 g of any alternative. */
  readonly isFull: boolean;
}

export function categoryUsage(products: readonly Product[], record: DayRecord): CategoryUsage {
  const share = usedShare(products, record);
  const isFull = products.length > 0 && products.every((p) => availableTenths(p, share) === 0);
  const used = isFull ? 1 : toNumber(share);
  const percent = used === 0 ? 0 : isFull ? 100 : Math.min(99, Math.max(1, Math.round(used * 100)));
  return { used, percent, isFull };
}

export interface ProteinTotal {
  readonly grams: number;
  /** Some eaten products have no protein value, so the total is a minimum. */
  readonly isPartial: boolean;
  readonly hasData: boolean;
}

export function proteinTotal(products: readonly Product[], record: DayRecord): ProteinTotal {
  const eaten = products.filter((p) => (record[p.id] ?? 0) > 0);
  const known = eaten.filter((p) => p.proteinGrams !== undefined);
  return {
    grams: known.reduce((s, p) => s + (record[p.id] * p.proteinGrams!) / p.portionGrams, 0),
    isPartial: known.length < eaten.length,
    hasData: products.some((p) => p.proteinGrams !== undefined),
  };
}
