import { inject, Injectable } from '@angular/core';
import { isIsoDate } from '../core/dates';
import { DayLog, Goals } from '../core/logs';
import {
  AllProfiles,
  DayRecord,
  Preferences,
  PROFILE_IDS,
  ProfileData,
  ProfileId,
} from '../core/models';
import { KEY_VALUE_STORAGE } from './key-value-storage';
import { parseDay, parseGoals, parseLog, parsePreferences } from './validation';

export const STORAGE_PREFIX = 'food-portions:v1:';
const ACTIVE_PROFILE_KEY = `${STORAGE_PREFIX}active-profile`;
const prefsKey = (p: ProfileId) => `${STORAGE_PREFIX}${p}:preferences`;
const goalsKey = (p: ProfileId) => `${STORAGE_PREFIX}${p}:goals`;
const logPrefix = (p: ProfileId) => `${STORAGE_PREFIX}${p}:log:`;
const dayPrefix = (p: ProfileId) => `${STORAGE_PREFIX}${p}:day:`;

function parseJson(text: string | null): unknown {
  try {
    return text === null ? null : JSON.parse(text);
  } catch {
    return undefined;
  }
}

/** One storage key per profile and date, so records can never overwrite each other. */
@Injectable({ providedIn: 'root' })
export class DiaryRepository {
  private readonly storage = inject(KEY_VALUE_STORAGE);

  loadAll(): AllProfiles {
    return Object.fromEntries(PROFILE_IDS.map((id) => [id, this.loadProfile(id)])) as Record<
      ProfileId,
      ProfileData
    >;
  }

  loadActiveProfile(): ProfileId {
    const saved = this.storage.get(ACTIVE_PROFILE_KEY);
    return PROFILE_IDS.find((id) => id === saved) ?? 'adult';
  }

  saveActiveProfile(id: ProfileId): void {
    this.storage.set(ACTIVE_PROFILE_KEY, id);
  }

  savePreferences(id: ProfileId, preferences: Preferences): void {
    this.storage.set(prefsKey(id), JSON.stringify(preferences));
  }

  saveDay(id: ProfileId, date: string, record: DayRecord): void {
    const key = dayPrefix(id) + date;
    if (Object.keys(record).length === 0) this.storage.remove(key);
    else this.storage.set(key, JSON.stringify(record));
  }

  saveLog(id: ProfileId, date: string, log: DayLog): void {
    const key = logPrefix(id) + date;
    if (Object.keys(log).length === 0) this.storage.remove(key);
    else this.storage.set(key, JSON.stringify(log));
  }

  saveGoals(id: ProfileId, goals: Goals): void {
    this.storage.set(goalsKey(id), JSON.stringify(goals));
  }

  private loadProfile(id: ProfileId): ProfileData {
    const prefix = dayPrefix(id);
    const days: Record<string, DayRecord> = {};
    for (const key of this.storage.keys()) {
      const date = key.slice(prefix.length);
      if (!key.startsWith(prefix) || !isIsoDate(date)) continue;
      const text = this.storage.get(key)!;
      const record = parseDay(parseJson(text));
      if (record) days[date] = record;
      else this.keepUnreadable(key, text);
    }
    return {
      days,
      preferences: parsePreferences(parseJson(this.storage.get(prefsKey(id)))),
      logs: this.loadLogs(id),
      goals: parseGoals(parseJson(this.storage.get(goalsKey(id)))),
    };
  }

  private loadLogs(id: ProfileId): Record<string, DayLog> {
    const prefix = logPrefix(id);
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
