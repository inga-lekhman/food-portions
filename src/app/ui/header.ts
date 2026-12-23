import { Component, computed, inject, output } from '@angular/core';
import { describeDate } from '../core/dates';
import { ProfileId } from '../core/models';
import { DiaryStore } from '../state/diary.store';

@Component({
  selector: 'app-header',
  template: `
    <div class="row">
      <h1>Порції</h1>
      <div class="profiles" role="group" aria-label="Профіль">
        @for (p of profiles; track p.id) {
          <button
            type="button"
            [attr.aria-pressed]="store.profileId() === p.id"
            (click)="store.selectProfile(p.id)"
          >
            {{ p.label }}
          </button>
        }
      </div>
      <button type="button" class="icon" aria-label="Меню" (click)="menu.emit()">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
      </button>
    </div>
    <div class="row date">
      <button type="button" class="icon" aria-label="Попередній день" (click)="store.shiftDate(-1)">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14 6-6 6 6 6" /></svg>
      </button>
      <label>
        <span aria-hidden="true">{{ dateLabel() }}</span>
        <input
          type="date"
          aria-label="Дата"
          [max]="store.today()"
          [value]="store.date()"
          (click)="openPicker($event)"
          (change)="pickDate($event)"
        />
      </label>
      @if (!isToday()) {
        <button type="button" class="text" (click)="store.selectDate(store.today())">
          Сьогодні
        </button>
      }
      <button
        type="button"
        class="icon"
        aria-label="Наступний день"
        [disabled]="isToday()"
        (click)="store.shiftDate(1)"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m10 6 6 6-6 6" /></svg>
      </button>
    </div>
  `,
  styles: `
    :host {
      position: sticky;
      top: 0;
      z-index: 2;
      display: block;
      background: var(--bg);
      padding: max(6px, env(safe-area-inset-top)) var(--gutter) 2px;
      border-bottom: 1px solid var(--line);
    }
    .row {
      display: flex;
      align-items: center;
      gap: 8px;
      min-height: 40px;
    }
    h1 {
      margin: 0 auto 0 0;
      font-size: 18px;
      font-weight: 750;
      letter-spacing: -0.01em;
    }
    .profiles {
      display: flex;
      padding: 2px;
      border-radius: 9px;
      background: var(--surface);
    }
    .profiles button {
      min-height: 34px;
      padding: 0 12px;
      border-radius: 7px;
      color: var(--muted);
      font-weight: 600;
    }
    .profiles button[aria-pressed='true'] {
      background: var(--accent);
      color: var(--on-accent);
    }
    .icon {
      width: 40px;
      height: 40px;
      flex: none;
      display: grid;
      place-items: center;
    }
    .icon svg {
      width: 20px;
      height: 20px;
      fill: none;
      stroke: currentColor;
      stroke-width: 2;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    .icon:disabled {
      opacity: 0.3;
    }
    .row > .icon:last-child {
      margin-right: -10px;
    }
    .date > .icon:first-child {
      margin-left: -10px;
    }
    label {
      position: relative;
      flex: 1;
      display: flex;
      align-items: center;
      min-height: 40px;
      font-weight: 600;
      border-radius: 7px;
    }
    label:focus-within {
      outline: 2px solid var(--accent);
    }
    label input {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      opacity: 0;
      font-size: 16px;
      cursor: pointer;
    }
    .text {
      min-height: 40px;
      padding: 0 6px;
      color: var(--accent);
      font-weight: 600;
    }
  `,
})
export class Header {
  protected readonly store = inject(DiaryStore);
  readonly menu = output();

  protected readonly profiles: readonly { id: ProfileId; label: string }[] = [
    { id: 'adult', label: 'Мій' },
    { id: 'daughter', label: 'Донька' },
  ];
  protected readonly isToday = computed(() => this.store.date() === this.store.today());
  protected readonly dateLabel = computed(() =>
    describeDate(this.store.date(), this.store.today()),
  );

  /** Desktop browsers open the calendar only from the small icon, which is hidden here. */
  protected openPicker(event: Event): void {
    try {
      (event.target as HTMLInputElement).showPicker?.();
    } catch {
      // The browser opens its own picker instead.
    }
  }

  protected pickDate(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.value) this.store.selectDate(input.value);
    input.value = this.store.date();
  }
}
