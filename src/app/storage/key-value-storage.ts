import { InjectionToken } from '@angular/core';

/** Minimal storage contract, so another host can supply its own implementation. */
export interface KeyValueStorage {
  keys(): string[];
  get(key: string): string | null;
  /** Throws when the value cannot be saved. */
  set(key: string, value: string): void;
  remove(key: string): void;
}

export class BrowserStorage implements KeyValueStorage {
  keys(): string[] {
    return Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i)!);
  }
  get(key: string): string | null {
    return localStorage.getItem(key);
  }
  set(key: string, value: string): void {
    localStorage.setItem(key, value);
  }
  remove(key: string): void {
    localStorage.removeItem(key);
  }
}

export const KEY_VALUE_STORAGE = new InjectionToken<KeyValueStorage>('KEY_VALUE_STORAGE', {
  providedIn: 'root',
  factory: () => new BrowserStorage(),
});
