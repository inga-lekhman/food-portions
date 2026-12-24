import { inject, Injectable } from '@angular/core';
import { isIsoDate } from '../core/dates';
import { DayLog, Goals } from '../core/logs';
import { DayRecord, Diary, Preferences } from '../core/models';
import { KEY_VALUE_STORAGE } from './key-value-storage';
import { parseDay, parseGoals, parseLog, parsePreferences } from './validation';

export const STORAGE_PREFIX = 'food-portions:v1:';

/**
 * The app once had two profiles, "adult" and "daughter". The first one's keys are
 * still in use, so existing records need no conversion.
 */
type Owner = 'adult' | 'daughter';
const OWNER: Owner = 'adult';
const SINGLE_DIARY_KEY = `${STORAGE_PREFIX}single-diary`;
const prefsKey = (o: Owner) => `${STORAGE_PREFIX}${o}:preferences`;
const goalsKey = (o: Owner) => `${STORAGE_PREFIX}${o}:goals`;
const logPrefix = (o: Owner) => `${STORAGE_PREFIX}${o}:log:`;
const dayPrefix = (o: Owner) => `${STORAGE_PREFIX}${o}:day:`;

function parseJson(text: string | null): unknown {
  try {
    return text === null ? null : JSON.parse(text);
  } catch {
    return undefined;
  }
}

/** One storage key per date, so records can never overwrite each other. */
@Injectable({ providedIn: 'root' })
export class DiaryRepository {
  private readonly storage = inject(KEY_VALUE_STORAGE);

  load(): Diary {
    this.adoptDaughterDiary();
    return {
      days: this.loadDays(),
      preferences: parsePreferences(parseJson(this.storage.get(prefsKey(OWNER)))),
      logs: this.loadLogs(),
      goals: parseGoals(parseJson(this.storage.get(goalsKey(OWNER)))),
    };
  }

  savePreferences(preferences: Preferences): void {
    this.storage.set(prefsKey(OWNER), JSON.stringify(preferences));
  }

  saveDay(date: string, record: DayRecord): void {
    const key = dayPrefix(OWNER) + date;
    if (Object.keys(record).length === 0) this.storage.remove(key);
    else this.storage.set(key, JSON.stringify(record));
  }

  saveLog(date: string, log: DayLog): void {
    const key = logPrefix(OWNER) + date;
    if (Object.keys(log).length === 0) this.storage.remove(key);
    else this.storage.set(key, JSON.stringify(log));
  }

  saveGoals(goals: Goals): void {
    this.storage.set(goalsKey(OWNER), JSON.stringify(goals));
  }

  /**
   * Runs once. A device where only the former "Донька" profile was used keeps those
   * records, without calories and goals as before. If both profiles have records they
   * are not mixed: the daughter's stay in storage untouched.
   */
  private adoptDaughterDiary(): void {
    if (this.storage.get(SINGLE_DIARY_KEY) !== null) return;
    try {
      const keys = this.storage.keys();
      const from = dayPrefix('daughter');
      const own = [dayPrefix(OWNER), logPrefix(OWNER)];
      const daughterDays = keys.filter((key) => key.startsWith(from));
      const isOwnEmpty = !keys.some((key) => own.some((prefix) => key.startsWith(prefix)));
      if (isOwnEmpty && daughterDays.length > 0) {
        for (const key of daughterDays) {
          this.storage.set(dayPrefix(OWNER) + key.slice(from.length), this.storage.get(key)!);
        }
        const preferences = parseJson(this.storage.get(prefsKey('daughter')));
        this.savePreferences({ ...parsePreferences(preferences), foodOnly: true });
      }
      this.storage.set(SINGLE_DIARY_KEY, '1');
    } catch {
      // Storage is full or blocked; nothing was removed, so the next start tries again.
    }
  }

  private loadDays(): Record<string, DayRecord> {
    const prefix = dayPrefix(OWNER);
    const days: Record<string, DayRecord> = {};
    for (const key of this.storage.keys()) {
      const date = key.slice(prefix.length);
      if (!key.startsWith(prefix) || !isIsoDate(date)) continue;
      const text = this.storage.get(key)!;
      const record = parseDay(parseJson(text));
      if (record) days[date] = record;
      else this.keepUnreadable(key, text);
    }
    return days;
  }

  private loadLogs(): Record<string, DayLog> {
    const prefix = logPrefix(OWNER);
    const logs: Record<string, DayLog> = {};
    for (const key of this.storage.keys()) {
      const date = key.slice(prefix.length);
      if (!key.startsWith(prefix) || !isIsoDate(date)) continue;
      logs[date] = parseLog(parseJson(this.storage.get(key)));
    }
    return logs;
  }

  /** A damaged entry is copied aside before a new record can replace it. */
  private keepUnreadable(key: string, text: string): void {
    try {
      this.storage.set(key.replace(STORAGE_PREFIX, 'food-portions:unreadable:'), text);
    } catch {
      // Storage is full; the original entry stays where it is.
    }
  }
}
