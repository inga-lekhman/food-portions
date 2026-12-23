import { toTenths } from '../core/portions';
import { CATEGORY_IDS, DayRecord, DEFAULT_PREFERENCES, Preferences } from '../core/models';

export const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

/** Returns null when the value is not a valid day record. */
export function parseDay(value: unknown): DayRecord | null {
  if (!isObject(value)) return null;
  const entries = Object.entries(value);
  const valid = entries.every(([, g]) => typeof g === 'number' && Number.isFinite(g) && g >= 0);
  if (!valid) return null;
  return Object.fromEntries(
    entries.map(([id, g]) => [id, toTenths(g as number) / 10] as const).filter(([, g]) => g > 0),
  );
}

export function parsePreferences(value: unknown): Preferences {
  if (!isObject(value)) return DEFAULT_PREFERENCES;
  const { collapsed, showProtein, showCalories } = value;
  return {
    collapsed: Array.isArray(collapsed) ? CATEGORY_IDS.filter((c) => collapsed.includes(c)) : [],
    showProtein: typeof showProtein === 'boolean' ? showProtein : DEFAULT_PREFERENCES.showProtein,
    showCalories:
      typeof showCalories === 'boolean' ? showCalories : DEFAULT_PREFERENCES.showCalories,
  };
}
