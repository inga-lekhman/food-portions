import { Component, computed, inject } from '@angular/core';
import { formatGrams } from '../core/format';
import { BODY_METRICS, BodyMetric, metricHistory } from '../core/logs';
import { DiaryStore } from '../state/diary.store';
import { NumberField } from './number-field';
import { Sparkline } from './sparkline';

@Component({
  selector: 'app-body-view',
  imports: [NumberField, Sparkline],
  template: `
    @for (m of metrics(); track m.key) {
      <div class="field">
        <span class="name"
          >{{ m.label }}<small>{{ m.detail }}</small></span
        >
        <app-sparkline [values]="m.history" />
        <app-number-field
          [label]="m.label"
          [value]="m.history.at(-1)"
          [min]="m.min"
          [max]="m.max"
          [decimals]="1"
          (valueChange)="save(m.key, $event)"
        />
        <span class="unit">{{ m.unit }}</span>
      </div>
    }
    <div class="field">
      <span class="name">Цільова вага<small>можна не вказувати</small></span>
      <app-number-field
        label="Цільова вага"
        [value]="store.goals().weight"
        [min]="20"
        [max]="400"
        [decimals]="1"
        (valueChange)="store.updateGoals({ weight: $event })"
      />
      <span class="unit">кг</span>
    </div>
  `,
  styleUrl: './tracking.css',
})
export class BodyView {
  protected readonly store = inject(DiaryStore);

  protected readonly metrics = computed(() =>
    BODY_METRICS.map((m) => {
      const history = metricHistory(this.store.logs(), m.key, this.store.date());
      const isRecorded = this.store.log()[m.key] !== undefined;
      return { ...m, history, detail: describe(history, isRecorded) };
    }),
  );

  protected save(key: BodyMetric, value: number | undefined): void {
    this.store.updateLog({ [key]: value });
  }
}

/** The change since the previous record, without judging whether it is good or bad. */
function describe(history: readonly number[], isRecorded: boolean): string {
  const last = history.at(-1);
  if (last === undefined) return 'ще не записано';
  if (!isRecorded) return 'останній запис';
  const previous = history.at(-2);
  if (previous === undefined) return 'записано';
  const change = Math.round((last - previous) * 10) / 10;
  if (change === 0) return 'без змін';
  return `${change > 0 ? '+' : '−'}${formatGrams(Math.abs(change))} від попереднього`;
}
