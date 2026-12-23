import { isIsoDate } from '../core/dates';
import { DayLog, Goals } from '../core/logs';
import {
  AllProfiles,
  DayRecord,
  Preferences,
  Product,
  PROFILE_IDS,
  ProfileId,
} from '../core/models';
import { setAmount } from '../core/portions';
import { isObject, parseDay, parseGoals, parseLog, parsePreferences } from './validation';

const FORMAT = 'food-portions-backup';
const VERSION = 1;

export class BackupError extends Error {}

export interface BackupProfile {
  readonly days: Record<string, DayRecord>;
  readonly logs: Record<string, DayLog>;
  readonly preferences: Preferences;
  /** Missing in backups made before goals existed. */
  readonly goals?: Goals;
}

export interface ParsedBackup {
  readonly profiles: Partial<Record<ProfileId, BackupProfile>>;
  readonly dayCount: number;
  /** Days whose amounts exceeded the allowance and were reduced to fit. */
  readonly adjustedCount: number;
}

export const createBackup = (profiles: AllProfiles, now = new Date()): string =>
  JSON.stringify(
    { format: FORMAT, version: VERSION, exportedAt: now.toISOString(), profiles },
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
  if (!isObject(root) || root['format'] !== FORMAT || !isObject(root['profiles'])) {
    throw new BackupError(
      'Це не копія даних «Порцій». Потрібна копія, створена в меню застосунку.',
    );
  }
  if (root['version'] !== VERSION) {
    throw new BackupError(
      'Копію створено іншою версією застосунку. Оновіть «Порції» і спробуйте ще раз.',
    );
  }

  const source = root['profiles'];
  const profiles: ParsedBackup['profiles'] = {};
  let dayCount = 0;
  let adjustedCount = 0;

  for (const id of PROFILE_IDS) {
    const profile = source[id];
    if (profile === undefined) continue;
    if (!isObject(profile) || !isObject(profile['days'])) {
      throw new BackupError('Копію пошкоджено. Дані на цьому пристрої не змінено.');
    }
    const days: Record<string, DayRecord> = {};
    const logs: Record<string, DayLog> = {};
    const dates = new Set<string>();
    for (const [date, value] of Object.entries(profile['days'])) {
      const record = parseDay(value);
      if (!isIsoDate(date) || !record) {
        throw new BackupError(`Запис за «${date}» пошкоджено. Дані на цьому пристрої не змінено.`);
      }
      const fitted = fitToAllowance(record, products);
      if (Object.keys(record).some((key) => fitted[key] !== record[key])) adjustedCount++;
      days[date] = fitted;
      dates.add(date);
    }
    for (const [date, value] of Object.entries(isObject(profile['logs']) ? profile['logs'] : {})) {
      if (!isIsoDate(date)) continue;
      logs[date] = parseLog(value);
      dates.add(date);
    }
    dayCount += dates.size;
    profiles[id] = {
      days,
      logs,
      preferences: parsePreferences(profile['preferences']),
      ...(isObject(profile['goals']) ? { goals: parseGoals(profile['goals']) } : {}),
    };
  }
  return { profiles, dayCount, adjustedCount };
}
