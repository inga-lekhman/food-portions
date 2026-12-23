import { Component, computed, inject } from '@angular/core';
import { workoutsInWeek } from '../core/logs';
import { DiaryStore } from '../state/diary.store';
import { NumberField } from './number-field';
import { weekDays } from './week';

@Component({
  selector: 'app-workouts-view',
  imports: [NumberField],
  template: `
    <label class="field">
      <span class="name">Тренування виконано<small>за вибраний день</small></span>
      <input
        type="checkbox"
        [checked]="store.log().workout ?? false"
        (change)="store.updateLog({ workout: isChecked($event) || undefined })"
      />
    </label>
    <label class="note">
      <span class="name">Що робили</span>
      <textarea
        rows="3"
        maxlength="500"
        placeholder="Наприклад: присідання 3×12, планка 1 хв"
        [value]="store.log().workoutNote ?? ''"
        (change)="saveNote($event)"
      ></textarea>
    </label>
    <div class="field">
      <span class="name"
        >Ціль на тиждень<small>виконано: {{ done() }}</small></span
      >
      <app-number-field
        label="Ціль тренувань на тиждень"
        [value]="store.goals().workouts"
        [min]="1"
        [max]="7"
        (valueChange)="store.updateGoals({ workouts: $event })"
      />
    </div>
    <div class="week">
      @for (d of days(); track d.date) {
        <button
          type="button"
          class="day"
          [class.selected]="d.date === store.date()"
          [disabled]="d.date > store.today()"
          [attr.aria-label]="d.name + (d.done ? ', тренування виконано' : ', без тренування')"
          (click)="store.selectDate(d.date)"
        >
          <span class="mark" [class.done]="d.done"></span>
          {{ d.name }}
        </button>
      }
    </div>
  `,
  styleUrl: './tracking.css',
  styles: `
    input[type='checkbox'] {
      width: 26px;
      height: 26px;
      accent-color: var(--accent);
    }
    .note {
      display: grid;
      gap: 6px;
      padding: 12px 0;
      border-bottom: 1px solid var(--line);
    }
    textarea {
      width: 100%;
      padding: 8px;
      border: 1px solid var(--line-strong);
      border-radius: 7px;
      background: transparent;
      color: var(--text);
      font: inherit;
      font-size: 16px;
      resize: none;
    }
    textarea::placeholder {
      color: var(--muted);
    }
    .mark {
      width: 32px;
      height: 32px;
      border: 2px solid var(--line-strong);
      border-radius: 50%;
    }
    .mark.done {
      border-color: var(--accent);
      background: var(--accent);
    }
  `,
})
export class WorkoutsView {
  protected readonly store = inject(DiaryStore);
  protected readonly done = computed(() => workoutsInWeek(this.store.logs(), this.store.date()));
  protected readonly days = computed(() =>
    weekDays(this.store.date()).map((d) => ({
      ...d,
      done: this.store.logs()[d.date]?.workout ?? false,
    })),
  );

  protected isChecked(event: Event): boolean {
    return (event.target as HTMLInputElement).checked;
  }

  protected saveNote(event: Event): void {
    this.store.updateLog({
      workoutNote: (event.target as HTMLTextAreaElement).value.trim() || undefined,
    });
  }
}
