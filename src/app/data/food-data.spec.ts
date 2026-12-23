import { CATEGORY_IDS } from '../core/models';
import { FOOD_DATA } from './food-data';

describe('food data', () => {
  it('has unique ids', () => {
    const ids = FOOD_DATA.map((p) => p.id);
    expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([]);
  });

  for (const p of FOOD_DATA) {
    it(`${p.category} / ${p.name} is valid`, () => {
      expect(p.id.trim()).not.toBe('');
      expect(p.name.trim()).not.toBe('');
      expect(CATEGORY_IDS).toContain(p.category);
      expect(p.portion).toBeGreaterThan(0);
      expect(Number(p.portion.toFixed(1))).toBe(p.portion);
      expect(p.calories ?? 0).toBeGreaterThanOrEqual(0);
      expect(p.proteinGrams ?? 0).toBeGreaterThanOrEqual(0);
    });
  }
});
