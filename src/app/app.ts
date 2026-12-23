import { Component, computed, effect, inject, signal } from '@angular/core';
import { SwUpdate } from '@angular/service-worker';
import { HOST_PLATFORM } from './platform/host-platform';
import { DiaryStore } from './state/diary.store';
import { BodyView } from './ui/body-view';
import { CategorySection } from './ui/category-section';
import { DailySummary } from './ui/daily-summary';
import { Header } from './ui/header';
import { HomeView } from './ui/home-view';
import { MenuDialog } from './ui/menu-dialog';
import { StepsView } from './ui/steps-view';
import { Tab, TabBar } from './ui/tab-bar';
import { WorkoutsView } from './ui/workouts-view';

@Component({
  selector: 'app-root',
  imports: [
    Header,
    DailySummary,
    CategorySection,
    MenuDialog,
    HomeView,
    WorkoutsView,
    StepsView,
    BodyView,
    TabBar,
  ],
  host: { '[attr.data-profile]': 'store.profileId()' },
  template: `
    <app-header (menu)="dialog.open()" />
    @if (store.saveFailed()) {
      <p class="banner" role="alert">
        Пристрій не зберіг зміни. Звільніть місце або вимкніть приватний режим, а потім змініть
        запис ще раз.
      </p>
    }
    @if (updateReady()) {
      <p class="banner">Є нова версія. <button type="button" (click)="reload()">Оновити</button></p>
    }
    <main>
      @switch (section()) {
        @case ('home') {
          <app-home-view (open)="tab.set($event)" />
        }
        @case ('workouts') {
          <app-workouts-view />
        }
        @case ('steps') {
          <app-steps-view />
        }
        @case ('body') {
          <app-body-view />
        }
        @default {
          <app-daily-summary />
          @if (store.unknownEntries(); as count) {
            <p class="note">
              Записів про продукти, яких уже немає у списку: {{ count }}. Вони збережені, але не
              враховані.
            </p>
          }
          @for (c of store.categories(); track c.id) {
            <app-category-section [category]="c.id" [products]="c.products" [usage]="c.usage" />
          }
        }
      }
    </main>
    @if (store.isAdult()) {
      <app-tab-bar [(tab)]="tab" />
    }
    <app-menu-dialog #dialog (done)="notify($event)" />
    <div class="toast" role="status">
      @if (message()) {
        <span>{{ message() }}</span>
      }
    </div>
  `,
  styles: `
    :host {
      --accent: #f0c75e;
      --accent-deep: #6d5f2c;
      --on-accent: #1d1a0a;
      display: block;
      max-width: 560px;
      margin: 0 auto;
      padding-bottom: calc(80px + env(safe-area-inset-bottom));
    }
    :host([data-profile='daughter']) {
      --accent: #f3a3b5;
      --accent-deep: #74455a;
      --on-accent: #2b0d16;
    }
    .banner {
      margin: 0;
      padding: 10px var(--gutter);
      background: var(--surface);
      color: var(--warn);
      line-height: 1.4;
    }
    .banner button {
      min-height: 32px;
      padding: 0 8px;
      color: var(--accent);
      font-weight: 700;
    }
    .note {
      margin: 0;
      padding: 0 var(--gutter) 8px;
      color: var(--muted);
      font-size: 13px;
      line-height: 1.4;
    }
    .toast {
      position: fixed;
      inset: auto 0 calc(70px + env(safe-area-inset-bottom));
      display: grid;
      place-items: center;
      pointer-events: none;
    }
    .toast span {
      padding: 10px 16px;
      border-radius: 9px;
      background: var(--text);
      color: var(--bg);
      font-weight: 600;
    }
  `,
})
export class App {
  protected readonly store = inject(DiaryStore);
  protected readonly tab = signal<Tab>('food');
  /** The daughter's profile has the food diary only. */
  protected readonly section = computed<Tab>(() => (this.store.isAdult() ? this.tab() : 'food'));
  protected readonly updateReady = signal(false);
  protected readonly message = signal('');
  private messageTimer?: ReturnType<typeof setTimeout>;

  constructor() {
    inject(HOST_PLATFORM).init();
    effect(() => {
      this.section();
      scrollTo(0, 0);
    });
    inject(SwUpdate).versionUpdates.subscribe((event) => {
      if (event.type === 'VERSION_READY') this.updateReady.set(true);
    });
  }

  protected notify(text: string): void {
    clearTimeout(this.messageTimer);
    this.message.set(text);
    this.messageTimer = setTimeout(() => this.message.set(''), 2500);
  }

  protected reload(): void {
    location.reload();
  }
}
