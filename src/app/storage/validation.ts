import { BODY_METRICS, DayLog, DEFAULT_GOALS, Goals } from '../core/logs';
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
  const { collapsed, showProtein, showCalories, foodOnly } = value;
  return {
    collapsed: Array.isArray(collapsed) ? CATEGORY_IDS.filter((c) => collapsed.includes(c)) : [],
    showProtein: typeof showProtein === 'boolean' ? showProtein : DEFAULT_PREFERENCES.showProtein,
    showCalories:
      typeof showCalories === 'boolean' ? showCalories : DEFAULT_PREFERENCES.showCalories,
    foodOnly: foodOnly === true,
  };
}

const numberIn = (value: unknown, min: number, max: number): number | undefined =>
  typeof value === 'number' && value >= min && value <= max ? value : undefined;

/** Drops empty fields, so an unfilled day takes no space. */
const compact = <T extends object>(value: T): T =>
  Object.fromEntries(Object.entries(value).filter(([, v]) => v !== undefined)) as T;

/** Keeps valid fields and ignores the rest. */
export function parseLog(value: unknown): DayLog {
  if (!isObject(value)) return {};
  const note = value['workoutNote'];
  return compact({
    steps: numberIn(value['steps'], 0, 200_000),
    workout: value['workout'] === true || undefined,
    workoutNote: typeof note === 'string' && note ? note.slice(0, 500) : undefined,
    ...Object.fromEntries(BODY_METRICS.map((m) => [m.key, numberIn(value[m.key], m.min, m.max)])),
  });
}

export function parseGoals(value: unknown): Goals {
  if (!isObject(value)) return DEFAULT_GOALS;
  return compact({
    calories: numberIn(value['calories'], 1, 20_000),
    steps: numberIn(value['steps'], 1, 200_000),
    workouts: numberIn(value['workouts'], 1, 7),
    weight: numberIn(value['weight'], 20, 400),
  });
}
