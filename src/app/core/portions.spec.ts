import { DayRecord, Product } from './models';
import { categoryUsage, maxAmount, nutrientTotal, remainingAmount, setAmount } from './portions';

const product = (id: string, portion: number, proteinGrams?: number): Product => ({
  id,
  category: 'А',
  name: id,
  portion,
  ...(proteinGrams === undefined ? {} : { proteinGrams }),
});

const p60 = product('p60', 60);
const p150 = product('p150', 150);
const p100 = product('p100', 100);
const category = [p60, p150, p100];
const remaining = (r: DayRecord) => category.map((p) => remainingAmount(p, category, r));

describe('portion rules', () => {
  it('30 g of a 60 g portion uses 50% and halves every alternative', () => {
    const day = setAmount(p60, category, {}, 30);
    expect(categoryUsage(category, day).percent).toBe(50);
    expect(remaining(day)).toEqual([30, 75, 50]);
  });

  it('a second alternative reduces every remaining amount again', () => {
    let day = setAmount(p60, category, {}, 30);
    day = setAmount(p150, category, day, 37.5);
    expect(categoryUsage(category, day).percent).toBe(75);
    expect(remaining(day)).toEqual([15, 37.5, 25]);
  });

  it('never exceeds the shared allowance', () => {
    let day = setAmount(p60, category, {}, 30);
    day = setAmount(p150, category, day, 150);
    expect(day).toEqual({ p60: 30, p150: 75 });
    day = setAmount(p100, category, day, 100);
    expect(day).toEqual({ p60: 30, p150: 75 });
    expect(categoryUsage(category, day)).toEqual({ used: 1, percent: 100, isFull: true });
  });

  it('lowering one product frees the allowance for the others', () => {
    let day = setAmount(p60, category, {}, 60);
    expect(remaining(day)).toEqual([0, 0, 0]);
    day = setAmount(p60, category, day, 15);
    expect(remaining(day)).toEqual([45, 112.5, 75]);
    expect(maxAmount(p60, category, day)).toBe(60);
  });

  it('removes the entry at zero and does not change the original record', () => {
    const before: DayRecord = { p60: 30 };
    expect(setAmount(p60, category, before, 0)).toEqual({});
    expect(before).toEqual({ p60: 30 });
  });

  it('ignores negative and non-numeric amounts', () => {
    expect(setAmount(p60, category, {}, -5)).toEqual({});
    expect(setAmount(p60, category, {}, Number.NaN)).toEqual({});
  });

  it('adds up without rounding drift: ten tenths are exactly one portion', () => {
    const ten = Array.from({ length: 10 }, (_, i) => product(`t${i}`, 3));
    const day = ten.reduce<DayRecord>((d, p) => setAmount(p, ten, d, 0.3), {});
    expect(Object.keys(day)).toHaveLength(10);
    expect(categoryUsage(ten, day)).toEqual({ used: 1, percent: 100, isFull: true });
  });

  it('three exact thirds fill the portion', () => {
    const thirds = [product('x', 30), product('y', 90), product('z', 150)];
    let day = setAmount(thirds[0], thirds, {}, 10);
    day = setAmount(thirds[1], thirds, day, 30);
    expect(remainingAmount(thirds[2], thirds, day)).toBe(50);
    day = setAmount(thirds[2], thirds, day, 50);
    expect(categoryUsage(thirds, day).isFull).toBe(true);
  });

  it('holds for thousands of random edits', () => {
    const items = [product('a', 7), product('b', 62.5), product('c', 133), product('d', 210)];
    let day: DayRecord = {};
    let seed = 42;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 5000; i++) {
      const p = items[Math.floor(random() * items.length)];
      day = setAmount(p, items, day, random() * p.portion * 1.3);
      // Independent check in whole numbers: common denominator of all portions.
      const denominator = items.reduce((m, x) => m * BigInt(x.portion * 10), 1n);
      const total = items.reduce(
        (s, x) =>
          s + (BigInt(Math.round((day[x.id] ?? 0) * 10)) * denominator) / BigInt(x.portion * 10),
        0n,
      );
      expect(total <= denominator).toBe(true);
    }
  });

  it('shows 0% only when empty and closes the category when under 1% is left', () => {
    const items = [product('a', 1000), product('b', 1000)];
    expect(categoryUsage(items, { a: 1 }).percent).toBe(1);
    expect(categoryUsage(items, { a: 990 }).percent).toBe(99);
    expect(categoryUsage(items, { a: 990 }).isFull).toBe(false);
    expect(categoryUsage(items, { a: 991 })).toEqual({ used: 1, percent: 100, isFull: true });
    expect(categoryUsage([], {})).toEqual({ used: 0, percent: 0, isFull: false });
  });

  it('stays at 100% when a portion was later reduced below a saved amount', () => {
    const day = { p60: 80 };
    expect(categoryUsage(category, day).used).toBe(1);
    expect(remaining(day)).toEqual([0, 0, 0]);
  });

  it('scales nutrients by the amount eaten and flags missing values', () => {
    const items = [product('a', 150, 30), product('b', 100)];
    expect(nutrientTotal(items, { a: 75 }, 'proteinGrams')).toEqual({
      amount: 15,
      isPartial: false,
    });
    expect(nutrientTotal(items, { a: 75, b: 10 }, 'proteinGrams').isPartial).toBe(true);
  });

  it('counts pieces in halves within the shared allowance', () => {
    const eggs: Product = { ...product('eggs', 5), unit: 'шт' };
    const items = [eggs, p100];
    const day = setAmount(p100, items, {}, 45);
    expect(maxAmount(eggs, items, day)).toBe(2.5); // 55% of 5 is 2.75
    expect(setAmount(eggs, items, day, 2.2)).toEqual({ p100: 45, eggs: 2 });
  });
});
