import { Component, computed, ElementRef, inject, output, signal, viewChild } from '@angular/core';
import { describeDate } from '../core/dates';
import { FOODS } from '../data/food-data';
import { HOST_PLATFORM } from '../platform/host-platform';
import { DiaryStore } from '../state/diary.store';
import { BackupError, ParsedBackup, parseBackup } from '../storage/backup';
import { NumberField } from './number-field';

type View =
  | { name: 'menu' }
  | { name: 'clear' }
  | { name: 'paste' }
  | { name: 'import'; backup: ParsedBackup };

@Component({
  selector: 'app-menu-dialog',
  imports: [NumberField],
  template: `
    <dialog #dialog aria-label="Меню" (click)="closeOnBackdrop($event)">
      <div class="body">
        @switch (view().name) {
          @case ('menu') {
            <label class="item">
              <span>Показувати білок</span>
              <input
                type="checkbox"
                [checked]="store.preferences().showProtein"
                (change)="store.updatePreferences({ showProtein: isChecked($event) })"
              />
            </label>
            @if (!store.foodOnly()) {
              <label class="item">
                <span>Показувати калорії</span>
                <input
                  type="checkbox"
                  [checked]="store.preferences().showCalories"
                  (change)="store.updatePreferences({ showCalories: isChecked($event) })"
                />
              </label>
              <div class="item">
                <span>Калорій на день</span>
                <app-number-field
                  label="Калорій на день"
                  [value]="store.goals().calories"
                  [min]="1"
                  [max]="20000"
                  (valueChange)="store.updateGoals({ calories: $event })"
                />
              </div>
            }
            <label class="item">
              <span>Лише раціон<small>без калорій, цілей, ваги й активності</small></span>
              <input
                type="checkbox"
                [checked]="store.foodOnly()"
                (change)="store.updatePreferences({ foodOnly: isChecked($event) })"
              />
            </label>
            <button type="button" class="item" (click)="exportData()">
              {{ copies ? 'Скопіювати всі дані' : 'Експортувати дані' }}
            </button>
            <button type="button" class="item" (click)="file.click()">
              Імпортувати дані з файлу
            </button>
            <button type="button" class="item" (click)="openPaste()">
              Вставити скопійовані дані
            </button>
            <input
              #file
              type="file"
              accept=".json,application/json"
              hidden
              (change)="readFile($event)"
            />
            <button
              type="button"
              class="item danger"
              [disabled]="isDayEmpty()"
              (click)="view.set({ name: 'clear' })"
            >
              Очистити раціон за день
            </button>
            @if (error()) {
              <p class="error" role="alert">{{ error() }}</p>
            }
            <p>
              Записи зберігаються лише на цьому пристрої й нікуди не надсилаються. Між телефонами
              вони не синхронізуються: на іншому телефоні застосунок буде порожнім. Щоб перенести
              записи або мати запасну копію,
              {{
                copies
                  ? 'скопіюйте дані тут, збережіть їх у нотатках і вставте на іншому пристрої.'
                  : 'експортуйте файл тут та імпортуйте його там.'
              }}
            </p>
            <button type="button" class="action" (click)="close()">Закрити</button>
          }
          @case ('clear') {
            <p class="question">
              Очистити раціон за {{ dateLabel() }}? Інші дні, кроки, тренування й заміри не
              зміняться.
            </p>
            <div class="pair">
              <button type="button" class="action" (click)="view.set({ name: 'menu' })">
                Скасувати
              </button>
              <button type="button" class="action primary" (click)="clearDay()">Очистити</button>
            </div>
          }
          @case ('paste') {
            <label class="question" for="backup-text">Вставте сюди скопійовані дані</label>
            <textarea
              #pasted
              id="backup-text"
              rows="5"
              autocomplete="off"
              spellcheck="false"
            ></textarea>
            @if (error()) {
              <p class="error" role="alert">{{ error() }}</p>
            }
            <div class="pair">
              <button type="button" class="action" (click)="backToMenu()">Скасувати</button>
              <button type="button" class="action primary" (click)="readText(pasted.value)">
                Далі
              </button>
            </div>
          }
          @case ('import') {
            <p class="question">
              Днів у копії: {{ pendingImport()?.dayCount }}. Вони замінять записи за ті самі дні,
              решта днів залишиться.
              @if (pendingImport()?.adjustedCount) {
                Днів, де кількість перевищує порцію: {{ pendingImport()?.adjustedCount }}. Її буде
                зменшено до порції.
              }
            </p>
            <div class="pair">
              <button type="button" class="action" (click)="view.set({ name: 'menu' })">
                Скасувати
              </button>
              <button type="button" class="action primary" (click)="importData()">
                Імпортувати
              </button>
            </div>
          }
        }
      </div>
    </dialog>
  `,
  styles: `
    dialog {
      width: min(100%, 480px);
      max-width: none;
      margin: auto auto 0;
      padding: 0;
      border: 0;
      border-radius: 14px 14px 0 0;
      background: var(--surface);
      color: var(--text);
    }
    dialog::backdrop {
      background: rgb(8 8 10 / 0.7);
    }
    .body {
      padding: 8px 16px calc(12px + env(safe-area-inset-bottom));
    }
    .item {
      display: flex;
      align-items: center;
      justify-content: space-between;
      width: 100%;
      min-height: 46px;
      border-bottom: 1px solid var(--line-strong);
      font-size: 15px;
      font-weight: 600;
      text-align: left;
    }
    .item input[type='checkbox'] {
      width: 22px;
      height: 22px;
      accent-color: var(--accent);
    }
    small {
      display: block;
      color: var(--text-soft);
      font-size: 13px;
      font-weight: 400;
    }
    .danger {
      color: var(--warn);
    }
    .item:disabled {
      opacity: 0.45;
    }
    p {
      margin: 12px 0;
      color: var(--text-soft);
      font-size: 13px;
      line-height: 1.45;
    }
    .question {
      color: var(--text);
      font-size: 15px;
    }
    textarea {
      width: 100%;
      margin: 8px 0;
      padding: 8px;
      border: 1px solid var(--line-strong);
      border-radius: 9px;
      background: var(--bg);
      color: var(--text);
      font: inherit;
      font-size: 16px;
      resize: none;
    }
    .error {
      color: var(--warn);
    }
    .action {
      width: 100%;
      min-height: 44px;
      border-radius: 9px;
      background: var(--track);
      font-weight: 700;
    }
    .primary {
      background: var(--accent);
      color: var(--on-accent);
    }
    .pair {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px;
    }
  `,
})
export class MenuDialog {
  protected readonly store = inject(DiaryStore);
  private readonly foods = inject(FOODS);
  private readonly platform = inject(HOST_PLATFORM);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  /** Short result message for the main screen. */
  readonly done = output<string>();

  protected readonly copies = this.platform.exportsTo === 'clipboard';
  protected readonly view = signal<View>({ name: 'menu' });
  protected readonly error = signal('');
  protected readonly isDayEmpty = computed(() => Object.keys(this.store.record()).length === 0);
  protected readonly dateLabel = computed(
    () => `день (${describeDate(this.store.date(), this.store.today()).toLowerCase()})`,
  );
  protected readonly pendingImport = computed(() => {
    const view = this.view();
    return view.name === 'import' ? view.backup : null;
  });

  open(): void {
    this.view.set({ name: 'menu' });
    this.error.set('');
    this.dialog().nativeElement.showModal();
  }

  protected close(): void {
    this.dialog().nativeElement.close();
  }

  protected closeOnBackdrop(event: Event): void {
    if (event.target === this.dialog().nativeElement) this.close();
  }

  protected isChecked(event: Event): boolean {
    return (event.target as HTMLInputElement).checked;
  }

  protected async exportData(): Promise<void> {
    this.error.set('');
    try {
      const result = await this.platform.exportText(
        `portsii-${this.store.today()}.json`,
        this.store.exportJson(),
      );
      if (result === 'saved') this.finish('Дані експортовано');
      if (result === 'copied') this.finish('Дані скопійовано');
    } catch {
      this.error.set('Не вдалося передати дані. Спробуйте на комп’ютері або оновіть застосунок.');
    }
  }

  protected async readFile(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    try {
      this.readText(await file.text());
    } catch {
      this.error.set('Не вдалося відкрити файл. Спробуйте ще раз.');
    } finally {
      input.value = '';
    }
  }

  protected openPaste(): void {
    this.error.set('');
    this.view.set({ name: 'paste' });
  }

  protected backToMenu(): void {
    this.error.set('');
    this.view.set({ name: 'menu' });
  }

  protected readText(text: string): void {
    this.error.set('');
    try {
      this.view.set({ name: 'import', backup: parseBackup(text, this.foods) });
    } catch (error) {
      if (!(error instanceof BackupError)) throw error;
      this.error.set(error.message);
    }
  }

  protected importData(): void {
    const backup = this.pendingImport();
    if (!backup) return;
    this.store.importBackup(backup);
    this.finish('Дані імпортовано');
  }

  protected clearDay(): void {
    this.store.clearDay();
    this.finish('Раціон очищено');
  }

  private finish(message: string): void {
    this.close();
    // When saving failed, the main screen already shows the reason.
    if (!this.store.saveFailed()) this.done.emit(message);
  }
}
