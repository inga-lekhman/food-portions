export const CATEGORY_IDS = ['А', 'Б', 'В', 'Г', 'Д', 'Е', 'Є', 'Ж'] as const;
export type CategoryId = (typeof CATEGORY_IDS)[number];

export const PROFILE_IDS = ['adult', 'daughter'] as const;
export type ProfileId = (typeof PROFILE_IDS)[number];

export interface Product {
  /** Permanent key used in saved records. Never change or reuse it. */
  readonly id: string;
  readonly category: CategoryId;
  readonly name: string;
  /** Full portion in grams, with at most one decimal place. */
  readonly portionGrams: number;
  /** Informational only, per full portion. */
  readonly calories?: number;
  /** Informational only, per full portion. */
  readonly proteinGrams?: number;
  /** True while the values have not been checked against the source. */
  readonly needsReview?: boolean;
}

/** Product id -> grams eaten that day. */
export type DayRecord = Readonly<Record<string, number>>;

/** Local calendar date, YYYY-MM-DD -> record. */
export type DayRecords = Readonly<Record<string, DayRecord>>;

export interface Preferences {
  readonly collapsed: readonly CategoryId[];
  readonly showProtein: boolean;
  readonly showCalories: boolean;
}

export const DEFAULT_PREFERENCES: Preferences = {
  collapsed: [],
  showProtein: true,
  showCalories: false,
};

export interface ProfileData {
  readonly days: DayRecords;
  readonly preferences: Preferences;
}

export type AllProfiles = Readonly<Record<ProfileId, ProfileData>>;
