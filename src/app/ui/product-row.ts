import { Component, computed, inject, input } from '@angular/core';
import { formatGrams } from '../core/format';
import { Product } from '../core/models';
import { maxAmount, remainingAmount, stepFor } from '../core/portions';
import { DiaryStore } from '../state/diary.store';

@Component({
  selector: 'app-product-row',
  template: `
    <span class="letter" aria-hidden="true">{{ product().category }}</span>
    <span class="name">{{ product().name }}</span>
    <span class="amount">
      <input
        type="text"
        inputmode="decimal"
        autocomplete="off"
        enterkeyhint="done"
        [value]="format(grams())"
        [attr.aria-label]="product().name + ', з’їдено, ' + unit()"
        (focus)="selectAll($event)"
        (keydown.enter)="blur($event)"
        (change)="type($event)"
      />
      <span>/ {{ format(max()) }} {{ unit() }}</span>
    </span>
    <span class="info">
      {{ nutrition() }}
      @if (product().needsReview) {
        <span class="review">уточнити</span>
      }
    </span>
    <span class="more">
      @if (grams() > 0 && remaining() > 0 && !categoryFull()) {
        ще {{ format(remaining()) }} {{ unit() }}
      }
    </span>
    <div class="foot">
      <input
        type="range"
        min="0"
        step="0.1"
        [max]="product().portion"
        [value]="grams()"
        [disabled]="max() === 0 && grams() === 0"
        [attr.aria-label]="product().name"
        [attr.aria-valuetext]="format(grams()) + ' з ' + format(max()) + ' ' + unit()"
        [style.--used]="grams() / product().portion"
        [style.--max]="max() / product().portion"
        (input)="slide($event)"
        (keydown)="stepByKey($event)"
      />
      <span class="controls">
        @if (grams() > 0) {
          <button
            type="button"
            class="word"
            (click)="save(0)"
            [attr.aria-label]="'Скинути ' + product().name"
          >
            скинути
          </button>
        } @else if (remaining() > 0) {
          <button
            type="button"
            class="word"
            (click)="save(max())"
            [attr.aria-label]="'Вибрати весь залишок: ' + product().name"
          >
            усе
          </button>
        }
        <button
          type="button"
          [disabled]="grams() === 0"
          (click)="nudge(-1)"
          [attr.aria-label]="'Менше: ' + product().name"
        >
          −
        </button>
        <button
          type="button"
          [disabled]="remaining() === 0"
          (click)="nudge(1)"
          [attr.aria-label]="'Більше: ' + product().name"
        >
          +
        </button>
      </span>
    </div>
  `,
  styles: `
    :host {
      display: grid;
      grid-template-columns: 26px minmax(0, 1fr) auto;
      column-gap: 8px;
      align-items: center;
      padding: 7px var(--gutter) 2px;
      border-bottom: 1px solid var(--line);
    }
    .letter {
      display: grid;
      place-items: center;
      height: 24px;
      border-radius: 6px;
      background: var(--category);
      color: var(--bg);
      font-size: 14px;
      font-weight: 800;
    }
    .name {
      font-size: 15px;
      font-weight: 600;
      line-height: 1.2;
      overflow-wrap: anywhere;
      hyphens: auto;
    }
    .amount {
      display: flex;
      align-items: center;
      justify-content: flex-end;
      gap: 4px;
      width: 112px;
      white-space: nowrap;
      color: var(--muted);
      font-size: 13px;
      font-variant-numeric: tabular-nums;
    }
    .amount input {
      width: 48px;
      height: 34px;
      padding: 0 4px;
      border: 1px solid var(--line-strong);
      border-radius: 6px;
      background: transparent;
      color: var(--text);
      font: inherit;
      font-size: 16px;
      font-weight: 700;
      text-align: right;
    }
    .info {
      grid-column: 2;
      min-height: 17px;
      color: var(--muted);
      font-size: 13px;
      line-height: 1.3;
    }
    .more {
      color: var(--text-soft);
      font-size: 13px;
      line-height: 1.3;
      text-align: right;
      white-space: nowrap;
    }
    .foot {
      grid-column: 1 / -1;
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .review {
      color: var(--warn);
    }
    /* Fixed width: buttons that come and go must not resize the slider. */
    .controls {
      display: flex;
      flex: none;
      width: 146px;
      justify-content: flex-end;
      margin-right: -8px;
    }
    .controls button {
      width: 40px;
      height: 36px;
      font-size: 20px;
      color: var(--text);
    }
    .controls .word {
      position: relative;
      width: auto;
      padding: 0 6px;
      font-size: 13px;
      color: var(--accent);
    }
    .controls button:disabled {
      opacity: 0.3;
    }

    input[type='range'] {
      --r: 11px;
      --at: calc(var(--r) + (100% - 2 * var(--r)) * var(--used));
      --share: max(var(--max), var(--used));
      --end: calc(var(--r) * (1 + var(--share)) + (100% - 2 * var(--r)) * var(--share));
      appearance: none;
      -webkit-appearance: none;
      width: 100%;
      height: 38px;
      margin: 0;
      border-radius: 6px;
      touch-action: pan-y;
      cursor: pointer;
      background: linear-gradient(
          90deg,
          var(--category) var(--at),
          var(--track) var(--at) var(--end),
          var(--line) var(--end)
        )
        center / 100% 6px no-repeat;
    }
    input[type='range']::-webkit-slider-runnable-track {
      height: 38px;
      background: none;
    }
    input[type='range']::-webkit-slider-thumb {
      -webkit-appearance: none;
      width: 22px;
      height: 22px;
      margin-top: 8px;
      border: 0;
      border-radius: 50%;
      background: var(--text);
      box-shadow: 0 0 0 4px var(--bg);
    }
    input[type='range']::-moz-range-track {
      background: none;
    }
    input[type='range']::-moz-range-thumb {
      width: 22px;
      height: 22px;
      border: 0;
      border-radius: 50%;
      background: var(--text);
      box-shadow: 0 0 0 4px var(--bg);
    }
    input[type='range']:disabled {
      cursor: default;
    }
    input[type='range']:disabled::-webkit-slider-thumb {
      background: var(--track);
    }
    input[type='range']:disabled::-moz-range-thumb {
      background: var(--track);
    }
  `,
})
export class ProductRow {
  private readonly store = inject(DiaryStore);
  readonly product = input.required<Product>();
  readonly alternatives = input.required<readonly Product[]>();

  readonly categoryFull = input(false);

  protected readonly format = formatGrams;
  protected readonly grams = computed(() => this.store.record()[this.product().id] ?? 0);
  protected readonly max = computed(() =>
    maxAmount(this.product(), this.alternatives(), this.store.record()),
  );
  protected readonly remaining = computed(() =>
    remainingAmount(this.product(), this.alternatives(), this.store.record()),
  );
  protected readonly unit = computed(() => this.product().unit ?? 'г');
  /** For the amount after the slash, so it shrinks together with the allowance. */
  protected readonly nutrition = computed(() => {
    const { proteinGrams, calories, portion } = this.product();
    const share = this.max() / portion;
    const parts: string[] = [];
    if (this.store.showCalories() && calories !== undefined) {
      parts.push(`${Math.round(calories * share)} ккал`);
    }
    if (this.store.preferences().showProtein && proteinGrams !== undefined) {
      parts.push(`${formatGrams(proteinGrams * share)} г білка`);
    }
    return parts.join(', ');
  });

  protected save(grams: number): void {
    this.store.setAmount(this.product(), grams);
  }

  protected slide(event: Event): void {
    const input = event.target as HTMLInputElement;
    const step = stepFor(this.product());
    const wanted = Number(input.value);
    // Snap to whole steps, but let the ends of the scale be reached exactly.
    this.save(wanted >= this.max() ? this.max() : Math.round(wanted / step) * step);
    input.value = String(this.grams());
  }

  protected stepByKey(event: KeyboardEvent): void {
    const direction = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[event.key];
    if (!direction) return;
    event.preventDefault();
    this.nudge(direction);
  }

  /** Moves to the next whole step up or down. */
  protected nudge(direction: number): void {
    const step = stepFor(this.product());
    const position = this.grams() / step;
    this.save((direction > 0 ? Math.floor(position) + 1 : Math.ceil(position) - 1) * step);
  }

  protected type(event: Event): void {
    const input = event.target as HTMLInputElement;
    const text = input.value.trim().replace(',', '.');
    const value = text === '' ? 0 : Number(text);
    if (Number.isFinite(value)) this.save(value);
    input.value = formatGrams(this.grams());
  }

  protected selectAll(event: Event): void {
    (event.target as HTMLInputElement).select();
  }

  protected blur(event: Event): void {
    (event.target as HTMLInputElement).blur();
  }
}
