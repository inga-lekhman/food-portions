import { isIsoDate } from '../core/dates';
import { DayLog, Goals } from '../core/logs';
import { DayRecord, Diary, Preferences, Product } from '../core/models';
import { setAmount } from '../core/portions';
import { isObject, parseDay, parseGoals, parseLog, parsePreferences } from './validation';

const FORMAT = 'food-portions-backup';
/** Version 1 held two profiles; version 2 holds one diary. */
const VERSION = 2;

export class BackupError extends Error {}

export interface BackupDiary {
  readonly days: Record<string, DayRecord>;
  readonly logs: Record<string, DayLog>;
  readonly preferences: Preferences;
  /** Missing in backups made before goals existed. */
  readonly goals?: Goals;
}

export interface ParsedBackup {
  readonly diary: BackupDiary;
  readonly dayCount: number;
  /** Days whose amounts exceeded the allowance and were reduced to fit. */
  readonly adjustedCount: number;
}

export const createBackup = (diary: Diary, now = new Date()): string =>
  JSON.stringify(
    { format: FORMAT, version: VERSION, exportedAt: now.toISOString(), diary },
    null,
    2,
  );

/** Re-applies each amount through the portion rules; unknown products are kept as they are. */
function fitToAllowance(record: DayRecord, products: readonly Product[]): DayRecord {
  return Object.entries(record).reduce<DayRecord>((day, [id, grams]) => {
    const product = products.find((p) => p.id === id);
    if (!product) return { ...day, [id]: grams };
    const category = products.filter((p) => p.category === product.category);
    return setAmount(product, category, day, grams);
  }, {});
}

export function parseBackup(text: string, products: readonly Product[]): ParsedBackup {
  let root: unknown;
  try {
    root = JSON.parse(text);
  } catch {
    throw new BackupError(
      'Ці дані не вдалося прочитати. Потрібна повна копія, збережена у «Порціях».',
    );
  }
  if (!isObject(root) || root['format'] !== FORMAT) {
    throw new BackupError(
      'Це не копія даних «Порцій». Потрібна копія, створена в меню застосунку.',
    );
  }
  if (root['version'] !== 1 && root['version'] !== VERSION) {
    throw new BackupError(
      'Копію створено іншою версією застосунку. Оновіть «Порції» і спробуйте ще раз.',
    );
  }

  const { source, foodOnly } =
    root['version'] === 1
      ? fromProfiles(root['profiles'])
      : { source: root['diary'], foodOnly: false };
  if (!isObject(source) || !isObject(source['days'])) {
    throw new BackupError('Копію пошкоджено. Дані на цьому пристрої не змінено.');
  }

  const days: Record<string, DayRecord> = {};
  const logs: Record<string, DayLog> = {};
  let adjustedCount = 0;
  for (const [date, value] of Object.entries(source['days'])) {
    const record = parseDay(value);
    if (!isIsoDate(date) || !record) {
      throw new BackupError(`Запис за «${date}» пошкоджено. Дані на цьому пристрої не змінено.`);
    }
    const fitted = fitToAllowance(record, products);
    if (Object.keys(record).some((key) => fitted[key] !== record[key])) adjustedCount++;
    days[date] = fitted;
  }
  for (const [date, value] of Object.entries(isObject(source['logs']) ? source['logs'] : {})) {
    if (isIsoDate(date)) logs[date] = parseLog(value);
  }

  const preferences = parsePreferences(source['preferences']);
  return {
    diary: {
      days,
      logs,
      preferences: foodOnly ? { ...preferences, foodOnly } : preferences,
      ...(isObject(source['goals']) ? { goals: parseGoals(source['goals']) } : {}),
    },
    dayCount: new Set([...Object.keys(days), ...Object.keys(logs)]).size,
    adjustedCount,
  };
}

/** Picks the diary from a two-profile backup by the same rule as on the device. */
function fromProfiles(profiles: unknown): { source: unknown; foodOnly: boolean } {
  if (!isObject(profiles)) return { source: undefined, foodOnly: false };
  const { adult, daughter } = profiles;
  const count = (profile: unknown, field: string): number =>
    isObject(profile) && isObject(profile[field]) ? Object.keys(profile[field]).length : 0;
  const isAdultEmpty = count(adult, 'days') + count(adult, 'logs') === 0;
  return isAdultEmpty && count(daughter, 'days') > 0
    ? { source: daughter, foodOnly: true }
    : { source: adult, foodOnly: false };
}
