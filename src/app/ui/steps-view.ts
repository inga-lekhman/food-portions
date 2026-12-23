import { Component, computed, inject } from '@angular/core';
import { DiaryStore } from '../state/diary.store';
import { NumberField } from './number-field';
import { weekDays } from './week';

@Component({
  selector: 'app-steps-view',
  imports: [NumberField],
  template: `
    <div class="field">
      <span class="name">Кроків за день</span>
      <app-number-field
        label="Кроків за день"
        [value]="store.log().steps"
        [max]="200000"
        (valueChange)="store.updateLog({ steps: $event })"
      />
    </div>
    <div class="field">
      <span class="name">Ціль на день</span>
      <app-number-field
        label="Ціль кроків на день"
        [value]="store.goals().steps"
        [min]="1"
        [max]="200000"
        (valueChange)="store.updateGoals({ steps: $event })"
      />
    </div>
    <div class="week">
      @for (d of days(); track d.date) {
        <button
          type="button"
          class="day"
          [class.selected]="d.date === store.date()"
          [disabled]="d.date > store.today()"
          [attr.aria-label]="d.name + ', кроків: ' + d.steps"
          (click)="store.selectDate(d.date)"
        >
          <span class="column"><i [style.height.%]="d.height"></i></span>
          {{ d.name }}
        </button>
      }
    </div>
  `,
  styleUrl: './tracking.css',
  styles: `
    .column {
      display: flex;
      align-items: flex-end;
      width: 100%;
      height: 96px;
      background: var(--surface);
    }
    .column i {
      width: 100%;
      background: var(--accent);
    }
  `,
})
export class StepsView {
  protected readonly store = inject(DiaryStore);

  protected readonly days = computed(() => {
    const days = weekDays(this.store.date()).map((d) => ({
      ...d,
      steps: this.store.logs()[d.date]?.steps ?? 0,
    }));
    const top = Math.max(this.store.goals().steps ?? 0, ...days.map((d) => d.steps), 1);
    return days.map((d) => ({ ...d, height: (d.steps / top) * 100 }));
  });
}
