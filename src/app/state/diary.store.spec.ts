import { TestBed } from '@angular/core/testing';
import { shiftDate, toIsoDate } from '../core/dates';
import { metricHistory } from '../core/logs';
import { Product } from '../core/models';
import { FOODS } from '../data/food-data';
import { BackupError, parseBackup } from '../storage/backup';
import { KEY_VALUE_STORAGE, KeyValueStorage } from '../storage/key-value-storage';
import { DiaryStore } from './diary.store';

const foods: Product[] = [
  { id: 'a1', category: 'А', name: 'A1', portion: 60 },
  { id: 'a2', category: 'А', name: 'A2', portion: 150 },
  { id: 'b1', category: 'Б', name: 'B1', portion: 100 },
];

class MemoryStorage implements KeyValueStorage {
  readonly map = new Map<string, string>();
  isFull = false;
  keys = () => [...this.map.keys()];
  get = (key: string) => this.map.get(key) ?? null;
  set(key: string, value: string) {
    if (this.isFull) throw new Error('QuotaExceededError');
    this.map.set(key, value);
  }
  remove = (key: string) => void this.map.delete(key);
}

/** A new store on the same storage is what a page refresh does. */
function openApp(storage: KeyValueStorage): DiaryStore {
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({
    providers: [
      { provide: FOODS, useValue: foods },
      { provide: KEY_VALUE_STORAGE, useValue: storage },
    ],
  });
  return TestBed.inject(DiaryStore);
}

describe('DiaryStore', () => {
  let storage: MemoryStorage;
  let store: DiaryStore;
  const today = toIsoDate(new Date());

  beforeEach(() => {
    storage = new MemoryStorage();
    store = openApp(storage);
  });

  it('keeps profiles separate, including date and preferences', () => {
    store.setAmount(foods[0], 30);
    store.shiftDate(-1);
    store.toggleCategory('Б');
    store.selectProfile('daughter');
    expect(store.date()).toBe(today);
    expect(store.record()).toEqual({});
    expect(store.preferences().collapsed).toEqual([]);
    store.setAmount(foods[0], 15);
    store.selectProfile('adult');
    store.selectDate(today);
    expect(store.record()).toEqual({ a1: 30 });
  });

  it('keeps dates separate and does not go into the future', () => {
    store.setAmount(foods[0], 30);
    store.shiftDate(-1);
    expect(store.record()).toEqual({});
    store.setAmount(foods[1], 40);
    store.shiftDate(1);
    expect(store.record()).toEqual({ a1: 30 });
    store.shiftDate(1);
    expect(store.date()).toBe(today);
  });

  it('survives a refresh', () => {
    store.setAmount(foods[0], 30);
    store.selectProfile('daughter');
    store.setAmount(foods[2], 25);
    store = openApp(storage);
    expect(store.profileId()).toBe('daughter');
    expect(store.record()).toEqual({ b1: 25 });
    store.selectProfile('adult');
    expect(store.record()).toEqual({ a1: 30 });
  });

  it('clears only the selected profile and date', () => {
    store.setAmount(foods[0], 30);
    store.shiftDate(-1);
    store.setAmount(foods[0], 20);
    store.selectProfile('daughter');
    store.setAmount(foods[0], 10);
    store.clearDay();
    store = openApp(storage);
    expect(store.record()).toEqual({});
    store.selectProfile('adult');
    expect(store.record()).toEqual({ a1: 30 });
    store.shiftDate(-1);
    expect(store.record()).toEqual({ a1: 20 });
  });

  it('opens a new empty day after midnight and keeps food, measurements and goals', () => {
    const tomorrow = shiftDate(today, 1);
    store.setAmount(foods[0], 30);
    store.updateLog({ weight: 67.5 });
    store.selectProfile('daughter');
    store.shiftDate(-3);
    store.refreshToday(new Date(`${tomorrow}T00:00:01`));
    expect(store.date()).toBe(tomorrow);
    store.selectProfile('adult');
    expect(store.date()).toBe(tomorrow);
    expect(store.record()).toEqual({});
    expect(metricHistory(store.logs(), 'weight', tomorrow)).toEqual([67.5]);
    store.shiftDate(-1);
    expect(store.record()).toEqual({ a1: 30 });
  });

  it('summarises categories and portions', () => {
    store.setAmount(foods[0], 30);
    store.setAmount(foods[2], 100);
    expect(store.summary().categoriesUsed).toBe(2);
    expect(store.summary().portions).toBe(1.5);
  });

  it('restores an export on an empty device and leaves other days alone', () => {
    store.setAmount(foods[0], 30);
    store.selectProfile('daughter');
    store.setAmount(foods[1], 70);
    const file = store.exportJson();

    storage = new MemoryStorage();
    store = openApp(storage);
    store.shiftDate(-1);
    store.setAmount(foods[2], 5);
    store.importBackup(parseBackup(file, foods));
    store = openApp(storage);
    expect(store.record()).toEqual({ a1: 30 });
    store.shiftDate(-1);
    expect(store.record()).toEqual({ b1: 5 });
    store.selectProfile('daughter');
    expect(store.record()).toEqual({ a2: 70 });
  });

  it('rejects foreign or damaged files and fits oversized amounts', () => {
    expect(() => parseBackup('not json', foods)).toThrow(BackupError);
    expect(() => parseBackup('{"a":1}', foods)).toThrow(BackupError);
    const file = (days: unknown) =>
      JSON.stringify({ format: 'food-portions-backup', version: 1, profiles: { adult: { days } } });
    expect(() => parseBackup(file({ '2026-02-30': {} }), foods)).toThrow(BackupError);
    expect(() => parseBackup(file({ '2026-02-01': { a1: 'x' } }), foods)).toThrow(BackupError);
    const parsed = parseBackup(file({ '2026-02-01': { a1: 30, a2: 150 } }), foods);
    expect(parsed.adjustedCount).toBe(1);
    expect(parsed.profiles.adult?.days['2026-02-01']).toEqual({ a1: 30, a2: 75 });
  });

  it('reports when the device refuses to save', () => {
    storage.isFull = true;
    store.setAmount(foods[0], 30);
    expect(store.saveFailed()).toBe(true);
    storage.isFull = false;
    store.setAmount(foods[0], 31);
    expect(store.saveFailed()).toBe(false);
  });

  it('opens with a damaged entry and keeps a copy of it', () => {
    storage.map.set(`food-portions:v1:adult:day:${today}`, '{broken');
    store = openApp(storage);
    expect(store.record()).toEqual({});
    expect([...storage.map.values()].filter((v) => v === '{broken')).toHaveLength(2);
  });

  it('saves steps, workouts, measurements and goals, and moves them with a backup', () => {
    store.updateLog({ steps: 8200, workout: true });
    store.updateLog({ weight: 67.5 });
    store.updateGoals({ weight: 60, steps: undefined });
    store.setAmount(foods[0], 30);
    store.clearDay();
    store = openApp(storage);
    expect(store.log()).toEqual({ steps: 8200, workout: true, weight: 67.5 });
    expect(store.goals()).toEqual({ calories: 1765, workouts: 3, weight: 60 });
    const file = store.exportJson();
    store = openApp(new MemoryStorage());
    store.importBackup(parseBackup(file, foods));
    expect(store.log().weight).toBe(67.5);
    expect(store.goals().weight).toBe(60);
  });

  it('never shows calories in the daughter’s profile', () => {
    expect(store.showCalories()).toBe(true);
    store.selectProfile('daughter');
    store.updatePreferences({ showCalories: true });
    expect(store.showCalories()).toBe(false);
  });
});
