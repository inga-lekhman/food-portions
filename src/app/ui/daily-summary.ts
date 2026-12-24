import { Component, computed, inject } from '@angular/core';
import { formatPortions } from '../core/format';
import { DiaryStore } from '../state/diary.store';
import { CATEGORY_COLORS } from './category-colors';

@Component({
  selector: 'app-daily-summary',
  template: `
    <dl>
      <div>
        <dt>Категорії</dt>
        <dd>{{ summary().categoriesUsed }} з {{ summary().categoriesTotal }}</dd>
      </div>
      <div>
        <dt>Порції</dt>
        <dd>{{ portions() }}</dd>
      </div>
      @if (store.preferences().showProtein) {
        <div>
          <dt>Білок</dt>
          <dd>{{ protein() }}</dd>
        </div>
      }
      @if (store.showCalories()) {
        <div>
          <dt>Ккал</dt>
          <dd>
            {{ calories() }}
            @if (store.goals().calories; as goal) {
              <small>/ {{ goal }}</small>
            }
          </dd>
        </div>
      }
    </dl>
    <nav aria-label="Перейти до категорії">
      @for (c of store.categories(); track c.id) {
        <button
          type="button"
          [style.--category]="colors[c.id]"
          [style.--fill.%]="c.usage.used * 100"
          [class.full]="c.usage.isFull"
          [attr.aria-label]="'Категорія ' + c.id + ', використано ' + c.usage.percent + '%'"
          (click)="jumpTo(c.id)"
        >
          <span>{{ c.id }}</span>
        </button>
      }
    </nav>
  `,
  styles: `
    :host {
      display: block;
      padding: 8px var(--gutter) 10px;
    }
    dl {
      display: flex;
      flex-wrap: wrap;
      gap: 4px 16px;
      margin: 0 0 8px;
    }
    dl div {
      display: flex;
      gap: 6px;
      align-items: baseline;
    }
    dt {
      color: var(--muted);
      font-size: 13px;
    }
    dd {
      margin: 0;
      font-weight: 700;
      font-variant-numeric: tabular-nums;
    }
    small {
      color: var(--muted);
      font-size: 13px;
      font-weight: 400;
    }
    nav {
      display: grid;
      grid-template-columns: repeat(8, 1fr);
      gap: 4px;
    }
    nav button {
      position: relative;
      height: 34px;
      font-size: 13px;
      border-radius: 6px;
      overflow: hidden;
      font-weight: 700;
      background: var(--surface);
      box-shadow: inset 0 -3px var(--category);
    }
    nav button::before {
      content: '';
      position: absolute;
      inset: auto 0 0;
      height: var(--fill);
      background: color-mix(in srgb, var(--category) 45%, var(--surface));
      transition: height 0.15s;
    }
    nav button.full {
      color: var(--bg);
    }
    nav button.full::before {
      background: var(--category);
    }
    nav span {
      position: relative;
    }
  `,
})
export class DailySummary {
  protected readonly store = inject(DiaryStore);
  protected readonly colors = CATEGORY_COLORS;
  protected readonly summary = this.store.summary;
  protected readonly portions = computed(() => formatPortions(this.summary().portions));
  protected readonly protein = computed(() => {
    const { amount, isPartial } = this.summary().protein;
    return `${isPartial ? 'від ' : ''}${Math.round(amount)} г`;
  });

  protected readonly calories = computed(() => Math.round(this.summary().calories.amount));

  protected jumpTo(id: string): void {
    const smooth = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    document
      .getElementById(`category-${id}`)
      ?.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' });
  }
}
