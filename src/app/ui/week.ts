import { weekOf } from '../core/logs';

const NAMES = ['пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'нд'];

export const weekDays = (iso: string): { date: string; name: string }[] =>
  weekOf(iso).map((date, i) => ({ date, name: NAMES[i] }));
