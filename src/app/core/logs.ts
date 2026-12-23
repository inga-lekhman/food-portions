import { shiftDate } from './dates';

/** Steps, workout and body measurements of one day. Used in the adult profile only. */
export interface DayLog {
  readonly steps?: number;
  readonly workout?: boolean;
  readonly workoutNote?: string;
  readonly weight?: number;
  readonly arm?: number;
  readonly chest?: number;
  readonly waist?: number;
  readonly hips?: number;
}
export type DayLogs = Readonly<Record<string, DayLog>>;

export const BODY_METRICS = [
  { key: 'weight', label: 'Вага', unit: 'кг', min: 20, max: 400 },
  { key: 'arm', label: 'Обхват плеча', unit: 'см', min: 5, max: 300 },
  { key: 'chest', label: 'Обхват грудей', unit: 'см', min: 5, max: 300 },
  { key: 'waist', label: 'Обхват талії', unit: 'см', min: 5, max: 300 },
  { key: 'hips', label: 'Обхват стегон', unit: 'см', min: 5, max: 300 },
] as const;
export type BodyMetric = (typeof BODY_METRICS)[number]['key'];

/** Every goal is optional; a missing one is simply not shown. */
export interface Goals {
  readonly calories?: number;
  readonly steps?: number;
  readonly workouts?: number;
  readonly weight?: number;
}
export const DEFAULT_GOALS: Goals = { calories: 1765, steps: 7000, workouts: 3 };

/** The seven dates, Monday to Sunday, of the week that contains `iso`. */
export function weekOf(iso: string): string[] {
  const [y, m, d] = iso.split('-').map(Number);
  const daysSinceMonday = (new Date(y, m - 1, d, 12).getDay() + 6) % 7;
  return Array.from({ length: 7 }, (_, i) => shiftDate(iso, i - daysSinceMonday));
}

export const workoutsInWeek = (logs: DayLogs, iso: string): number =>
  weekOf(iso).filter((day) => logs[day]?.workout).length;

/** Recorded values of one measurement up to and including `until`, oldest first. */
export const metricHistory = (logs: DayLogs, key: BodyMetric, until: string): number[] =>
  Object.keys(logs)
    .filter((day) => day <= until)
    .sort()
    .flatMap((day) => logs[day][key] ?? []);

/** Share of the way from the first value to the goal, 0…1. Null when there is nothing to measure. */
export function goalProgress(history: readonly number[], goal: number | undefined): number | null {
  if (goal === undefined || history.length === 0) return null;
  const first = history[0];
  const current = history[history.length - 1];
  if (first === goal) return current === goal ? 1 : null;
  return Math.min(1, Math.max(0, (first - current) / (first - goal)));
}
