import { computed, inject, Injectable, signal } from '@angular/core';
import { shiftDate, toIsoDate } from '../core/dates';
import {
  CATEGORY_IDS,
  CategoryId,
  DayRecord,
  DEFAULT_PREFERENCES,
  Diary,
  Preferences,
  Product,
} from '../core/models';
import { DayLog, DEFAULT_GOALS, Goals } from '../core/logs';
import { categoryUsage, nutrientTotal, setAmount } from '../core/portions';
import { FOODS } from '../data/food-data';
import { createBackup, ParsedBackup } from '../storage/backup';
import { DiaryRepository, STORAGE_PREFIX } from '../storage/diary-repository';

const withoutEmpty = <T extends object>(value: T): T =>
  Object.fromEntries(Object.entries(value).filter(([, v]) => v !== undefined && v !== '')) as T;

@Injectable({ providedIn: 'root' })
export class DiaryStore {
  private readonly repository = inject(DiaryRepository);
  private readonly foods = inject(FOODS);

  private readonly diary = signal<Diary>(this.load());

  readonly today = signal(toIsoDate(new Date()));
  readonly date = signal(this.today());
  /** True when the device refused to save, e.g. storage is full or blocked. */
  readonly saveFailed = signal(false);

  readonly preferences = computed(() => this.diary().preferences);
  readonly record = computed<DayRecord>(() => this.diary().days[this.date()] ?? {});
  readonly logs = computed(() => this.diary().logs);
  readonly log = computed<DayLog>(() => this.logs()[this.date()] ?? {});
  readonly goals = computed(() => this.diary().goals);

  readonly foodOnly = computed(() => this.preferences().foodOnly);
  readonly showCalories = computed(() => !this.foodOnly() && this.preferences().showCalories);

  readonly categories = computed(() =>
    CATEGORY_IDS.map((id) => {
      const products = this.productsIn(id);
      return { id, products, usage: categoryUsage(products, this.record()) };
    }),
  );

  readonly summary = computed(() => {
    const usages = this.categories().map((c) => c.usage);
    return {
      categoriesUsed: usages.filter((u) => u.used > 0).length,
      categoriesFull: usages.filter((u) => u.isFull).length,
      categoriesTotal: CATEGORY_IDS.length,
      portions: usages.reduce((sum, u) => sum + u.used, 0),
      protein: nutrientTotal(this.foods, this.record(), 'proteinGrams'),
      calories: nutrientTotal(this.foods, this.record(), 'calories'),
    };
  });

  /** Entries for products that were later removed from the food data. */
  readonly unknownEntries = computed(
    () => Object.keys(this.record()).filter((id) => !this.foods.some((p) => p.id === id)).length,
  );

  constructor() {
    // Another tab or window of the app changed the data.
    addEventListener('storage', (event) => {
      if (event.key === null || event.key.startsWith(STORAGE_PREFIX)) this.diary.set(this.load());
    });
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') this.refreshToday();
    });
    setInterval(() => this.refreshToday(), 60_000);
  }

  productsIn(category: CategoryId): readonly Product[] {
    return this.foods.filter((p) => p.category === category);
  }

  /** Future dates are not selectable. */
  selectDate(date: string): void {
    this.date.set(date > this.today() ? this.today() : date);
  }

  shiftDate(days: number): void {
    this.selectDate(shiftDate(this.date(), days));
  }

  /** Saves the amount, limited by the category allowance. */
  setAmount(product: Product, grams: number): void {
    this.updateDay(setAmount(product, this.productsIn(product.category), this.record(), grams));
  }

  /** Undefined removes a value. */
  updateLog(change: Partial<DayLog>): void {
    const date = this.date();
    const log = withoutEmpty({ ...this.log(), ...change });
    this.diary.update((d) => ({ ...d, logs: { ...d.logs, [date]: log } }));
    this.trySave(() => this.repository.saveLog(date, log));
  }

  updateGoals(change: Partial<Goals>): void {
    const goals = withoutEmpty({ ...this.goals(), ...change });
    this.diary.update((d) => ({ ...d, goals }));
    this.trySave(() => this.repository.saveGoals(goals));
  }

  /** Food only; steps, workouts and measurements stay. */
  clearDay(): void {
    this.updateDay({});
  }

  updatePreferences(change: Partial<Preferences>): void {
    const preferences = { ...this.preferences(), ...change };
    this.diary.update((d) => ({ ...d, preferences }));
    this.trySave(() => this.repository.savePreferences(preferences));
  }

  toggleCategory(id: CategoryId): void {
    const { collapsed } = this.preferences();
    this.updatePreferences({
      collapsed: collapsed.includes(id) ? collapsed.filter((c) => c !== id) : [...collapsed, id],
    });
  }

  exportJson(): string {
    return createBackup(this.diary());
  }

  /** Days in the backup replace the same days here; all other days stay. */
  importBackup({ diary: incoming }: ParsedBackup): void {
    this.diary.update((d) => ({
      days: { ...d.days, ...incoming.days },
      logs: { ...d.logs, ...incoming.logs },
      preferences: incoming.preferences,
      goals: incoming.goals ?? d.goals,
    }));
    this.trySave(() => {
      this.repository.savePreferences(incoming.preferences);
      if (incoming.goals) this.repository.saveGoals(incoming.goals);
      for (const [date, record] of Object.entries(incoming.days)) {
        this.repository.saveDay(date, record);
      }
      for (const [date, log] of Object.entries(incoming.logs)) {
        this.repository.saveLog(date, log);
      }
    });
  }

  /** After midnight a new, empty day opens. Earlier days stay saved. */
  refreshToday(now = new Date()): void {
    const current = toIsoDate(now);
    if (current === this.today()) return;
    this.today.set(current);
    this.date.set(current);
  }

  private updateDay(record: DayRecord): void {
    const date = this.date();
    this.diary.update((d) => ({ ...d, days: { ...d.days, [date]: record } }));
    this.trySave(() => this.repository.saveDay(date, record));
  }

  private trySave(save: () => void): void {
    try {
      save();
      this.saveFailed.set(false);
    } catch {
      this.saveFailed.set(true);
    }
  }

  private load(): Diary {
    try {
      return this.repository.load();
    } catch {
      return { days: {}, preferences: DEFAULT_PREFERENCES, logs: {}, goals: DEFAULT_GOALS };
    }
  }
}
