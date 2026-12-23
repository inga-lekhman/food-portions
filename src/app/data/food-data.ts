import { InjectionToken } from '@angular/core';
import { Product } from '../core/models';

/**
 * THE ONLY FILE TO EDIT WHEN FOOD DATA CHANGES.
 *
 * Source: the user's own programme screenshots, December 2026.
 *
 * Rules:
 *  - `id` is permanent: saved days refer to it. Rename `name` freely, never `id`.
 *  - `category` is one of the Ukrainian letters А Б В Г Д Е Є Ж (not Latin A, B, E).
 *  - `portion` is the full portion in grams, or in pieces with `unit: 'шт'`;
 *    at most one decimal place.
 *  - `calories` and `proteinGrams` are for the FULL portion, not per 100 g. Both are optional.
 *  - `needsReview: true` shows an "уточнити" mark beside the product.
 *
 * `npm test` checks these rules.
 */
// prettier-ignore
export const FOOD_DATA: readonly Product[] = [
  { id: 'a-legumes', category: 'А', name: 'Бобові', portion: 59, calories: 183, proteinGrams: 11.8 },
  { id: 'a-groats', category: 'А', name: 'Будь-яка крупа', portion: 60, calories: 198, proteinGrams: 6 },
  { id: 'a-potato', category: 'А', name: 'Картопля', portion: 245, calories: 189, proteinGrams: 4.9 },
  { id: 'a-corn', category: 'А', name: 'Кукурудза свіжа', portion: 222, calories: 191, proteinGrams: 7.3 },
  { id: 'a-lavash', category: 'А', name: 'Лаваш', portion: 79, calories: 190, proteinGrams: 6.3 },
  { id: 'a-pasta', category: 'А', name: 'Макарони т.с.', portion: 55, calories: 187, proteinGrams: 6.6 },
  { id: 'a-rice', category: 'А', name: 'Рис (не шліфований)', portion: 60, calories: 198, proteinGrams: 4.5 },
  { id: 'a-crispbread', category: 'А', name: 'Хлібці', portion: 59, calories: 189, proteinGrams: 5.9 },
  { id: 'a-flour', category: 'А', name: 'Цільнозернове борошно', portion: 59, calories: 189, proteinGrams: 6.5 },
  { id: 'a-bread', category: 'А', name: 'Цільнозерновий хліб', portion: 75, calories: 188, proteinGrams: 6.8 },

  { id: 'b-poultry', category: 'Б', name: 'Куряче або індиче філе', portion: 410, calories: 451, proteinGrams: 90.2 },
  { id: 'b-seafood', category: 'Б', name: 'Морепродукти', portion: 450, calories: 450, proteinGrams: 90 },
  { id: 'b-liver', category: 'Б', name: 'Печінка', portion: 348, calories: 452, proteinGrams: 62.6 },
  { id: 'b-fish-fatty', category: 'Б', name: 'Риба (від 5% жиру)', portion: 264, calories: 449, proteinGrams: 47.5 },
  { id: 'b-fish-lean', category: 'Б', name: 'Риба (до 5% жиру)', portion: 410, calories: 451, proteinGrams: 82 },
  { id: 'b-veal', category: 'Б', name: 'Телятина', portion: 264, calories: 449, proteinGrams: 52.8 },
  { id: 'b-eggs', category: 'Б', name: 'Яйця (цілі)', portion: 5, unit: 'шт', calories: 393, proteinGrams: 31.3 },

  { id: 'v-mushrooms', category: 'В', name: 'Гриби', portion: 600, calories: 120, proteinGrams: 21 },
  { id: 'v-vegetables', category: 'В', name: 'Овочі (квашені також і зелень)', portion: 600, calories: 120, proteinGrams: 9 },

  { id: 'h-avocado', category: 'Г', name: 'Авокадо', portion: 80, calories: 128, proteinGrams: 1.6 },
  { id: 'h-oil', category: 'Г', name: 'Будь-яка олія', portion: 15, calories: 135, proteinGrams: 0 },
  { id: 'h-mustard', category: 'Г', name: 'Гірчиця', portion: 100, calories: 65, proteinGrams: 5 },
  { id: 'h-ketchup', category: 'Г', name: 'Кетчуп', portion: 130, calories: 130, proteinGrams: 1.3 },
  { id: 'h-mayonnaise', category: 'Г', name: 'Майонез', portion: 20, calories: 120, proteinGrams: 0.2 },
  { id: 'h-olives', category: 'Г', name: 'Оливки', portion: 110, calories: 127, proteinGrams: 1.1 },

  { id: 'd-kefir', category: 'Д', name: 'Кефір 1%', portion: 340, calories: 151, proteinGrams: 10.5 },
  { id: 'd-milk', category: 'Д', name: 'Молоко 1%', portion: 340, calories: 151, proteinGrams: 10.5 },
  { id: 'd-yogurt', category: 'Д', name: 'Несолодкий йогурт 1% жиру', portion: 340, calories: 155, proteinGrams: 10.9 },
  { id: 'd-cottage-cheese', category: 'Д', name: 'Сир кисломолочний нежирний', portion: 210, calories: 168, proteinGrams: 37.8 },
  { id: 'd-cheese', category: 'Д', name: 'Сири м’які, тверді, плавлені', portion: 50, calories: 175, proteinGrams: 10 },
  { id: 'd-sour-cream', category: 'Д', name: 'Сметана 15%', portion: 105, calories: 158, proteinGrams: 8.4 },

  { id: 'e-sweet-fruit', category: 'Е', name: 'Банани, виноград, хурма', portion: 210, calories: 200, proteinGrams: 2.1 },
  { id: 'e-fruit', category: 'Е', name: 'Фрукти та ягоди', portion: 400, calories: 200, proteinGrams: 4 },

  { id: 'ye-nuts', category: 'Є', name: 'Будь-які горіхи', portion: 10, calories: 60, proteinGrams: 2 },
  { id: 'ye-seeds', category: 'Є', name: 'Насіння', portion: 10, calories: 60, proteinGrams: 2 },

  { id: 'zh-sweet-fruit', category: 'Ж', name: 'Банани, виноград, хурма', portion: 445, calories: 423, proteinGrams: 4.5 },
  { id: 'zh-anything', category: 'Ж', name: 'Будь-що (солодощі, снеки тощо)', portion: 85, calories: 425, proteinGrams: 4.3 },
  { id: 'zh-fruit', category: 'Ж', name: 'Фрукти та ягоди', portion: 850, calories: 425, proteinGrams: 8.5 },
];

export const FOODS = new InjectionToken<readonly Product[]>('FOODS', {
  providedIn: 'root',
  factory: () => FOOD_DATA,
});
