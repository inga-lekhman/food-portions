import { Component, model } from '@angular/core';

export type Tab = 'home' | 'food' | 'workouts' | 'steps' | 'body';

@Component({
  selector: 'app-tab-bar',
  template: `
    <nav aria-label="Розділи">
      @for (t of tabs; track t.id) {
        <button
          type="button"
          [attr.aria-current]="tab() === t.id ? 'page' : null"
          (click)="tab.set(t.id)"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true"><path [attr.d]="t.icon" /></svg>
          {{ t.label }}
        </button>
      }
    </nav>
  `,
  styles: `
    nav {
      position: fixed;
      z-index: 3;
      inset: auto 0 0;
      display: grid;
      grid-template-columns: repeat(5, 1fr);
      max-width: 560px;
      margin: 0 auto;
      padding-bottom: env(safe-area-inset-bottom);
      border-top: 1px solid var(--line-strong);
      background: var(--surface);
    }
    button {
      display: grid;
      justify-items: center;
      align-content: center;
      gap: 2px;
      height: 54px;
      color: var(--muted);
      font-size: 12px;
      font-weight: 600;
    }
    button[aria-current] {
      color: var(--accent);
    }
    svg {
      width: 22px;
      height: 22px;
      fill: none;
      stroke: currentColor;
      stroke-width: 1.8;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
  `,
})
export class TabBar {
  readonly tab = model.required<Tab>();

  protected readonly tabs: readonly { id: Tab; label: string; icon: string }[] = [
    { id: 'home', label: 'Головна', icon: 'M4 11l8-7 8 7M6 9.5V20h12V9.5' },
    {
      id: 'food',
      label: 'Раціон',
      icon: 'M4 12h16a8 8 0 0 1-16 0zM9 8c0-2 2-2 2-4M14 8c0-2 2-2 2-4',
    },
    { id: 'workouts', label: 'Вправи', icon: 'M8 12h8M6 7v10M18 7v10M3 10v4M21 10v4' },
    { id: 'steps', label: 'Кроки', icon: 'M4 20v-5h5v-5h5V5h6' },
    { id: 'body', label: 'Заміри', icon: 'M3 8h18v8H3zM7 8v4M11 8v3M15 8v4M19 8v3' },
  ];
}
