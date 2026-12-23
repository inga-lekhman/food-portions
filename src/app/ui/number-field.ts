import { Component, computed, input, output } from '@angular/core';
import { formatGrams } from '../core/format';

/** Typed number that is saved on Enter or when the field loses focus. Empty clears it. */
@Component({
  selector: 'app-number-field',
  template: `
    <input
      type="text"
      inputmode="decimal"
      autocomplete="off"
      enterkeyhint="done"
      placeholder="—"
      [value]="text()"
      [attr.aria-label]="label()"
      (focus)="select($event)"
      (keydown.enter)="blur($event)"
      (change)="commit($event)"
    />
  `,
  styles: `
    input {
      width: 84px;
      height: 40px;
      padding: 0 8px;
      border: 1px solid var(--line-strong);
      border-radius: 7px;
      background: transparent;
      color: var(--text);
      font: inherit;
      font-size: 16px;
      font-weight: 700;
      text-align: right;
    }
  `,
})
export class NumberField {
  readonly label = input.required<string>();
  readonly value = input<number | undefined>();
  readonly min = input(0);
  readonly max = input.required<number>();
  readonly decimals = input(0);
  readonly valueChange = output<number | undefined>();

  protected readonly text = computed(() => {
    const value = this.value();
    return value === undefined ? '' : formatGrams(value);
  });

  protected commit(event: Event): void {
    const input = event.target as HTMLInputElement;
    // Thousands may be separated by spaces, decimals by a comma.
    const typed = input.value.replace(/\s/g, '').replace(',', '.');
    const factor = 10 ** this.decimals();
    const value = Math.round(Number(typed) * factor) / factor;
    if (typed === '') this.valueChange.emit(undefined);
    else if (value >= this.min() && value <= this.max()) this.valueChange.emit(value);
    // An impossible value is replaced by the saved one; otherwise the binding shows the new one.
    if (typed !== '' && !(value >= this.min() && value <= this.max())) input.value = this.text();
    else if (typed !== '') input.value = formatGrams(value);
  }

  protected select(event: Event): void {
    (event.target as HTMLInputElement).select();
  }

  protected blur(event: Event): void {
    (event.target as HTMLInputElement).blur();
  }
}
