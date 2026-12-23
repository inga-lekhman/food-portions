import { describeDate, isIsoDate, shiftDate, toIsoDate } from './dates';

describe('dates', () => {
  it('uses the local calendar day, also right after midnight', () => {
    expect(toIsoDate(new Date(2026, 11, 23, 0, 5))).toBe('2026-12-23');
    expect(toIsoDate(new Date(2026, 11, 23, 23, 55))).toBe('2026-12-23');
  });
  it('steps over months, years and clock changes', () => {
    expect(shiftDate('2027-01-01', -1)).toBe('2026-12-31');
    expect(shiftDate('2026-03-29', 1)).toBe('2026-03-30');
    expect(shiftDate('2026-10-25', -1)).toBe('2026-10-24');
  });
  it('rejects impossible dates', () => {
    expect(isIsoDate('2026-02-30')).toBe(false);
    expect(isIsoDate('2026-2-3')).toBe(false);
    expect(isIsoDate('2028-02-29')).toBe(true);
  });
  it('names today and yesterday', () => {
    expect(describeDate('2026-12-23', '2026-12-23')).toBe('Сьогодні, 23 грудня');
    expect(describeDate('2026-12-22', '2026-12-23')).toBe('Вчора, 22 грудня');
  });
});
