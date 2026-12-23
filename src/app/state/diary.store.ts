import { computed, inject, Injectable, signal } from '@angular/core';
import { shiftDate, toIsoDate } from '../core/dates';
import {
  AllProfiles,
  CATEGORY_IDS,
  CategoryId,
  DayRecord,
  DEFAULT_PREFERENCES,
  Preferences,
  Product,
  PROFILE_IDS,
  ProfileId,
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

  private readonly profiles = signal<AllProfiles>(this.load());
  private readonly dates = signal<Record<ProfileId, string>>({
    adult: toIsoDate(new Date()),
    daughter: toIsoDate(new Date()),
  });

  readonly today = signal(toIsoDate(new Date()));
  readonly profileId = signal<ProfileId>(this.loadActiveProfile());
  /** True when the device refused to save, e.g. storage is full or blocked. */
  readonly saveFailed = signal(false);

  readonly date = computed(() => this.dates()[this.profileId()]);
  readonly preferences = computed(() => this.profiles()[this.profileId()].preferences);
  readonly record = computed<DayRecord>(
    () => this.profiles()[this.profileId()].days[this.date()] ?? {},
  );

  readonly logs = computed(() => this.profiles()[this.profileId()].logs);
  readonly log = computed<DayLog>(() => this.logs()[this.date()] ?? {});
  readonly goals = computed(() => this.profiles()[this.profileId()].goals);

  /**
   * Calories, goals, steps and measurements exist for the adult only. The daughter's
   * profile deliberately has none of them.
   */
  readonly isAdult = computed(() => this.profileId() === 'adult');
  readonly showCalories = computed(() => this.isAdult() && this.preferences().showCalories);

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
      if (event.key === null || event.key.startsWith(STORAGE_PREFIX))
        this.profiles.set(this.load());
    });
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') this.refreshToday();
    });
    setInterval(() => this.refreshToday(), 60_000);
  }

  productsIn(category: CategoryId): readonly Product[] {
    return this.foods.filter((p) => p.category === category);
  }

  selectProfile(id: ProfileId): void {
    this.profileId.set(id);
    this.trySave(() => this.repository.saveActiveProfile(id));
  }

  /** Future dates are not selectable. */
  selectDate(date: string): void {
    const allowed = date > this.today() ? this.today() : date;
    this.dates.update((dates) => ({ ...dates, [this.profileId()]: allowed }));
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
    const id = this.profileId();
    const date = this.date();
    const log = withoutEmpty({ ...this.log(), ...change });
    this.profiles.update((all) => ({
      ...all,
      [id]: { ...all[id], logs: { ...all[id].logs, [date]: log } },
    }));
    this.trySave(() => this.repository.saveLog(id, date, log));
  }

  updateGoals(change: Partial<Goals>): void {
    const id = this.profileId();
    const goals = withoutEmpty({ ...this.goals(), ...change });
    this.profiles.update((all) => ({ ...all, [id]: { ...all[id], goals } }));
    this.trySave(() => this.repository.saveGoals(id, goals));
  }

  /** Food only; steps, workouts and measurements stay. */
  clearDay(): void {
    this.updateDay({});
  }

  updatePreferences(change: Partial<Preferences>): void {
    const id = this.profileId();
    const preferences = { ...this.preferences(), ...change };
    this.profiles.update((all) => ({ ...all, [id]: { ...all[id], preferences } }));
    this.trySave(() => this.repository.savePreferences(id, preferences));
  }

  toggleCategory(id: CategoryId): void {
    const { collapsed } = this.preferences();
    this.updatePreferences({
      collapsed: collapsed.includes(id) ? collapsed.filter((c) => c !== id) : [...collapsed, id],
    });
  }

  exportJson(): string {
    return createBackup(this.profiles());
  }

  /** Days in the backup replace the same days here; all other days stay. */
  importBackup(backup: ParsedBackup): void {
    const next = { ...this.profiles() };
    for (const id of PROFILE_IDS) {
      const incoming = backup.profiles[id];
      if (!incoming) continue;
      next[id] = {
        days: { ...next[id].days, ...incoming.days },
        logs: { ...next[id].logs, ...incoming.logs },
        preferences: incoming.preferences,
        goals: incoming.goals ?? next[id].goals,
      };
    }
    this.profiles.set(next);
    this.trySave(() => {
      for (const id of PROFILE_IDS) {
        const incoming = backup.profiles[id];
        if (!incoming) continue;
        this.repository.savePreferences(id, incoming.preferences);
        for (const [date, record] of Object.entries(incoming.days)) {
          this.repository.saveDay(id, date, record);
        }
        for (const [date, log] of Object.entries(incoming.logs)) {
          this.repository.saveLog(id, date, log);
        }
        if (incoming.goals) this.repository.saveGoals(id, incoming.goals);
      }
    });
  }

  /** After midnight, a profile that was on "today" moves to the new day. */
  refreshToday(now = new Date()): void {
    const previous = this.today();
    const current = toIsoDate(now);
    if (current === previous) return;
    this.today.set(current);
    this.dates.update((dates) => ({
      adult: dates.adult === previous ? current : dates.adult,
      daughter: dates.daughter === previous ? current : dates.daughter,
    }));
  }

  private updateDay(record: DayRecord): void {
    const id = this.profileId();
    const date = this.date();
    this.profiles.update((all) => ({
      ...all,
      [id]: { ...all[id], days: { ...all[id].days, [date]: record } },
    }));
    this.trySave(() => this.repository.saveDay(id, date, record));
  }

  private trySave(save: () => void): void {
    try {
      save();
      this.saveFailed.set(false);
    } catch {
      this.saveFailed.set(true);
    }
  }

  private load(): AllProfiles {
    try {
      return this.repository.loadAll();
    } catch {
      const empty = { days: {}, preferences: DEFAULT_PREFERENCES, logs: {}, goals: DEFAULT_GOALS };
      return { adult: empty, daughter: empty };
    }
  }

  private loadActiveProfile(): ProfileId {
    try {
      return this.repository.loadActiveProfile();
    } catch {
      return 'adult';
    }
  }
}
