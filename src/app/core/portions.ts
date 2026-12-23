import { add, floorTimes, Fraction, fraction, ONE, subtract, toNumber, ZERO } from './fraction';
import { DayRecord, Product } from './models';

/**
 * Portion rules. All products in one category share a single allowance of 100%:
 *   used share of a product = grams eaten / full portion
 *   category used           = sum of the shares
 *   remaining grams         = full portion × (1 − category used)
 *
 * Amounts are handled as whole tenths, so 0.1 g is the finest amount.
 * Products counted in pieces use halves.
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
    return eaten > 0 ? add(sum, fraction(eaten, toTenths(p.portion))) : sum;
  }, ZERO);
}

/** Smallest amount that can be logged, in tenths. */
const quantum = (product: Product): number => (product.unit ? 5 : 1);

function availableTenths(product: Product, used: Fraction): number {
  const free = subtract(ONE, used);
  if (free.n <= 0n) return 0;
  const tenths = floorTimes(free, toTenths(product.portion));
  return tenths - (tenths % quantum(product));
}

/** Grams of `product` that can still be added on top of everything logged. */
export const remainingAmount = (
  product: Product,
  products: readonly Product[],
  record: DayRecord,
): number => toGrams(availableTenths(product, usedShare(products, record)));

/** Highest total for `product`, given what its alternatives already use. */
export const maxAmount = (
  product: Product,
  products: readonly Product[],
  record: DayRecord,
): number => toGrams(availableTenths(product, usedShare(products, record, product.id)));

/** Returns a new record with the amount clamped to 0…maxAmount. */
export function setAmount(
  product: Product,
  products: readonly Product[],
  record: DayRecord,
  grams: number,
): DayRecord {
  const q = quantum(product);
  const wanted = Number.isFinite(grams) ? Math.max(0, Math.round(toTenths(grams) / q) * q) : 0;
  const tenths = Math.min(wanted, toTenths(maxAmount(product, products, record)));
  const { [product.id]: _previous, ...rest } = record;
  return tenths > 0 ? { ...rest, [product.id]: toGrams(tenths) } : rest;
}

/** Slider and +/− increment: finer for small portions such as oil or nuts. */
export const stepFor = (product: Product): number =>
  !product.unit && product.portion <= 20 ? 0.5 : 1;

export interface CategoryUsage {
  /** Used share as a number from 0 to 1, for display only. */
  readonly used: number;
  /** Whole percent. 0 appears only when nothing is eaten. */
  readonly percent: number;
  /**
   * Less than 1% is left. Amounts stop at 0.1 g (or half a piece), so the last
   * crumb of a portion often cannot be logged. The limit itself stays exact.
   */
  readonly isFull: boolean;
}

export function categoryUsage(products: readonly Product[], record: DayRecord): CategoryUsage {
  const share = usedShare(products, record);
  const isFull = share.n * 100n > share.d * 99n;
  const used = isFull ? 1 : toNumber(share);
  const percent = used === 0 ? 0 : isFull ? 100 : Math.min(99, Math.max(1, Math.round(used * 100)));
  return { used, percent, isFull };
}

export type Nutrient = 'proteinGrams' | 'calories';

export interface NutrientTotal {
  readonly amount: number;
  /** Some eaten products have no value, so the total is a minimum. */
  readonly isPartial: boolean;
}

export function nutrientTotal(
  products: readonly Product[],
  record: DayRecord,
  nutrient: Nutrient,
): NutrientTotal {
  const eaten = products.filter((p) => (record[p.id] ?? 0) > 0);
  const known = eaten.filter((p) => p[nutrient] !== undefined);
  return {
    amount: known.reduce((sum, p) => sum + (record[p.id] * p[nutrient]!) / p.portion, 0),
    isPartial: known.length < eaten.length,
  };
}
