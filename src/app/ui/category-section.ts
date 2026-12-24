import { Component, computed, inject, input, signal } from '@angular/core';
import { CategoryId, Product } from '../core/models';
import { CategoryUsage } from '../core/portions';
import { DiaryStore } from '../state/diary.store';
import { CATEGORY_COLORS } from './category-colors';
import { ProductRow } from './product-row';

@Component({
  selector: 'app-category-section',
  imports: [ProductRow],
  host: {
    '[style.--category]': 'color()',
    '(pointerdown)': 'touching.set(true)',
    '(document:pointerup)': 'touching.set(false)',
    '(document:pointercancel)': 'touching.set(false)',
  },
  template: `
    <section [id]="'category-' + category()" [attr.aria-label]="'Категорія ' + category()">
      @if (products().length === 0) {
        <h2 class="empty">
          <span class="letter">{{ category() }}</span><span class="hint"
            >Продукти ще не додано</span
          >
        </h2>
      } @else {
        <h2>
          <button
            type="button"
            [attr.aria-label]="
              'Категорія ' + category() + ': ' + hint() + ', ' + usage().percent + '%'
            "
            [attr.aria-expanded]="!collapsed()"
            (click)="store.toggleCategory(category())"
          >
            @if (collapsed()) {
              <span class="letter">{{ category() }}</span>
            }
            <span class="hint">{{ hint() }}</span>
            <span class="percent">{{ usage().percent }}%</span>
            <svg viewBox="0 0 24 24" aria-hidden="true" [class.closed]="collapsed()">
              <path d="m7 10 5 5 5-5" />
            </svg>
          </button>
        </h2>
        <div class="gauge" aria-hidden="true"><i [style.width.%]="usage().used * 100"></i></div>
        @if (!collapsed()) {
          @for (product of visible(); track product.id) {
            <app-product-row
              [product]="product"
              [alternatives]="products()"
              [categoryFull]="usage().isFull"
            />
          }
        }
      }
    </section>
  `,
  styles: `
    section {
      scroll-margin-top: calc(96px + env(safe-area-inset-top));
      padding-bottom: 10px;
    }
    h2 {
      margin: 0;
      font: inherit;
    }
    .empty {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 0 var(--gutter);
    }
    section:has(.empty) {
      padding-bottom: 4px;
    }
    h2 button {
      display: flex;
      align-items: center;
      gap: 10px;
      width: 100%;
      min-height: 38px;
      padding: 0 var(--gutter);
      text-align: left;
    }
    .letter {
      display: grid;
      place-items: center;
      width: 22px;
      height: 20px;
      border-radius: 5px;
      background: var(--category);
      color: var(--bg);
      font-size: 12px;
      font-weight: 800;
    }
    .hint {
      flex: 1;
      color: var(--muted);
      font-size: 12px;
      line-height: 1.25;
    }
    .percent {
      font-size: 13px;
      font-weight: 700;
      font-variant-numeric: tabular-nums;
    }
    svg {
      width: 18px;
      height: 18px;
      fill: none;
      stroke: var(--muted);
      stroke-width: 2;
      stroke-linecap: round;
      stroke-linejoin: round;
      transform: rotate(180deg);
    }
    svg.closed {
      transform: none;
    }
    .gauge {
      height: 3px;
      margin: 0 var(--gutter);
      background: var(--line);
    }
    .gauge i {
      display: block;
      height: 100%;
      background: var(--category);
    }
  `,
})
export class CategorySection {
  protected readonly store = inject(DiaryStore);
  readonly category = input.required<CategoryId>();
  readonly products = input.required<readonly Product[]>();
  readonly usage = input.required<CategoryUsage>();

  protected readonly color = computed(() => CATEGORY_COLORS[this.category()]);
  protected readonly collapsed = computed(() =>
    this.store.preferences().collapsed.includes(this.category()),
  );
  /** True while a finger is down, so rows do not disappear in the middle of a drag. */
  protected readonly touching = signal(false);
  /** Once the portion is used up, only the chosen products are left on screen. */
  protected readonly visible = computed(() =>
    this.usage().isFull && !this.touching()
      ? this.products().filter((p) => (this.store.record()[p.id] ?? 0) > 0)
      : this.products(),
  );
  protected readonly hint = computed(() => {
    const count = this.products().length;
    if (this.usage().isFull) return 'Порцію вибрано';
    if (count === 1) return 'Одна порція на день';
    return this.usage().used > 0
      ? 'Решту можна взяти будь-чим зі списку'
      : 'Одна порція, можна поєднувати';
  });
}
