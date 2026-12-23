/** Calendar dates as YYYY-MM-DD in the device's own timezone (never UTC). */
const pad = (n: number, width = 2): string => String(n).padStart(width, '0');

export const toIsoDate = (d: Date): string =>
  `${pad(d.getFullYear(), 4)}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** Noon avoids gaps on days when clocks change. */
function toLocalNoon(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d, 12);
}

export const shiftDate = (iso: string, days: number): string => {
  const d = toLocalNoon(iso);
  d.setDate(d.getDate() + days);
  return toIsoDate(d);
};

export const isIsoDate = (value: string): boolean =>
  /^\d{4}-\d{2}-\d{2}$/.test(value) && toIsoDate(toLocalNoon(value)) === value;

const dayMonth = new Intl.DateTimeFormat('uk-UA', { day: 'numeric', month: 'long' });
const weekdayDayMonth = new Intl.DateTimeFormat('uk-UA', {
  weekday: 'short',
  day: 'numeric',
  month: 'long',
});

export function describeDate(iso: string, today: string): string {
  const date = toLocalNoon(iso);
  if (iso === today) return `Сьогодні, ${dayMonth.format(date)}`;
  if (iso === shiftDate(today, -1)) return `Вчора, ${dayMonth.format(date)}`;
  const label = weekdayDayMonth.format(date);
  return iso.slice(0, 4) === today.slice(0, 4) ? label : `${label} ${iso.slice(0, 4)}`;
}
