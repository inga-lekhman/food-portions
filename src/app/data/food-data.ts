import { InjectionToken } from '@angular/core';
import { Product } from '../core/models';

/**
 * THE ONLY FILE TO EDIT WHEN FOOD DATA CHANGES.
 *
 * ⚠ The reference screenshots were not available when the app was built.
 * The three products below are the example from the brief (60 / 150 / 100 g),
 * not real food data. Replace them and add products for Б–Ж.
 *
 * One product looks like this (leave out calories / proteinGrams if unknown):
 *
 *   { id: 'b-example', category: 'Б', name: 'Назва', portionGrams: 120, proteinGrams: 8 },
 *
 * Rules:
 *  - `id` is permanent: saved days refer to it. Rename `name` freely, never `id`.
 *  - `category` is one of the Ukrainian letters А Б В Г Д Е Є Ж (not Latin A, B, E).
 *  - `portionGrams` has at most one decimal place.
 *  - calories and proteinGrams are for the FULL portion, not per 100 g.
 *  - `needsReview: true` shows a "уточнити" mark beside the product.
 *
 * `npm test` checks these rules.
 */
export const FOOD_DATA: readonly Product[] = [
  { id: 'a-sample-1', category: 'А', name: 'Продукт 1', portionGrams: 60, needsReview: true },
  { id: 'a-sample-2', category: 'А', name: 'Продукт 2', portionGrams: 150, needsReview: true },
  { id: 'a-sample-3', category: 'А', name: 'Продукт 3', portionGrams: 100, needsReview: true },
];

export const FOODS = new InjectionToken<readonly Product[]>('FOODS', {
  providedIn: 'root',
  factory: () => FOOD_DATA,
});
