import { Component, computed, inject, output } from '@angular/core';
import { formatGrams } from '../core/format';
import { BODY_METRICS, goalProgress, metricHistory, workoutsInWeek } from '../core/logs';
import { DiaryStore } from '../state/diary.store';
import { Sparkline } from './sparkline';
import { Tab } from './tab-bar';

interface Row {
  readonly tab: Tab;
  readonly label: string;
  readonly value: string;
  readonly detail: string;
  /** 0…1, or null when there is no goal. */
  readonly progress: number | null;
}

@Component({
  selector: 'app-home-view',
  imports: [Sparkline],
  template: `
    @for (row of rows(); track row.label) {
      <button type="button" class="row" (click)="open.emit(row.tab)">
        <span class="label">{{ row.label }}</span>
        <span class="value">{{ row.value }}</span>
        <span class="detail">{{ row.detail }}</span>
        @if (row.progress !== null) {
          <span class="bar" aria-hidden="true"><i [style.width.%]="row.progress * 100"></i></span>
        }
      </button>
    }
    @for (m of girths(); track m.label) {
      <button type="button" class="row girth" (click)="open.emit('body')">
        <span class="label">{{ m.label }}</span>
        <app-sparkline [values]="m.history" />
        <span class="value">{{ m.value }}</span>
      </button>
    }
  `,
  styles: `
    :host {
      display: block;
      padding: 0 var(--gutter);
    }
    .row {
      display: grid;
      grid-template-columns: 1fr auto;
      align-items: baseline;
      gap: 2px 12px;
      width: 100%;
      padding: 12px 0;
      border-bottom: 1px solid var(--line);
      text-align: left;
    }
    .label {
      font-size: 15px;
      font-weight: 600;
    }
    .value {
      font-size: 18px;
      font-weight: 750;
      font-variant-numeric: tabular-nums;
    }
    .detail {
      grid-column: 1 / -1;
      color: var(--muted);
      font-size: 13px;
    }
    .bar {
      grid-column: 1 / -1;
      height: 6px;
      margin-top: 6px;
      background: var(--line);
    }
    .bar i {
      display: block;
      height: 100%;
      background: var(--accent);
    }
    .girth {
      grid-template-columns: 1fr auto 84px;
      align-items: center;
    }
    .girth .value {
      font-size: 15px;
      text-align: right;
    }
  `,
})
export class HomeView {
  private readonly store = inject(DiaryStore);
  readonly open = output<Tab>();

  protected readonly rows = computed<Row[]>(() => {
    const { summary, goals, logs, log, date } = this.store;
    const s = summary();
    const goal = goals();
    const rows: Row[] = [
      {
        tab: 'food',
        label: 'Раціон',
        value: `${s.categoriesFull} з ${s.categoriesTotal}`,
        detail: `категорій завершено, ${Math.round(s.protein.amount)} г білка`,
        progress: s.categoriesFull / s.categoriesTotal,
      },
    ];
    if (this.store.showCalories()) {
      const eaten = Math.round(s.calories.amount);
      rows.push({
        tab: 'food',
        label: 'Калорії',
        value: `${eaten} ккал`,
        detail: goal.calories ? `з ${goal.calories} за планом` : 'за день',
        progress: goal.calories ? Math.min(1, eaten / goal.calories) : null,
      });
    }
    const steps = log().steps;
    rows.push({
      tab: 'steps',
      label: 'Кроки',
      value: steps === undefined ? '—' : formatGrams(steps),
      detail:
        (steps === undefined ? 'ще не записано' : 'за день') +
        (goal.steps ? `, ціль ${formatGrams(goal.steps)}` : ''),
      progress: goal.steps ? Math.min(1, (steps ?? 0) / goal.steps) : null,
    });
    const workouts = workoutsInWeek(logs(), date());
    rows.push({
      tab: 'workouts',
      label: 'Тренування',
      value: goal.workouts ? `${workouts} з ${goal.workouts}` : `${workouts}`,
      detail: 'цього тижня',
      progress: goal.workouts ? Math.min(1, workouts / goal.workouts) : null,
    });
    const weights = metricHistory(logs(), 'weight', date());
    const weight = weights.at(-1);
    rows.push({
      tab: 'body',
      label: 'Вага',
      value: weight === undefined ? '—' : `${formatGrams(weight)} кг`,
      detail:
        (weight === undefined ? 'ще не записано' : 'останній запис') +
        (goal.weight ? `, ціль ${formatGrams(goal.weight)} кг` : ''),
      progress: goalProgress(weights, goal.weight),
    });
    return rows;
  });

  protected readonly girths = computed(() =>
    BODY_METRICS.filter((m) => m.key !== 'weight').map((m) => {
      const history = metricHistory(this.store.logs(), m.key, this.store.date());
      const last = history.at(-1);
      return {
        label: m.label,
        history,
        value: last === undefined ? '—' : `${formatGrams(last)} ${m.unit}`,
      };
    }),
  );
}
