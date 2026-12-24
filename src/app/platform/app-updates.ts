import { inject, Injectable, signal } from '@angular/core';
import { SwUpdate } from '@angular/service-worker';

const RELOADED_FOR_KEY = 'food-portions:reloaded-for';
/** Reloading this soon after opening goes unnoticed; later the user decides. */
const QUIET_START_MS = 10_000;

export const mainScript = (html: string): string | undefined => html.match(/main-[\w-]+\.js/)?.[0];

/**
 * Finds out about a newly published version when the app opens or returns to the screen.
 * A service worker that serves the page also does the check. Telegram on iPhone has none and
 * may keep showing its cached page, so there the published page is compared with the running one.
 */
@Injectable({ providedIn: 'root' })
export class AppUpdates {
  private readonly serviceWorker = inject(SwUpdate);
  private readonly openedAt = performance.now();
  private hasInteracted = false;

  readonly isReady = signal(false);

  start(): void {
    addEventListener('pointerdown', () => (this.hasInteracted = true), { once: true });
    this.serviceWorker.versionUpdates.subscribe((event) => {
      if (event.type === 'VERSION_READY') this.offer(event.latestVersion.hash);
    });
    void this.check();
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') void this.check();
    });
  }

  reload(): void {
    location.reload();
  }

  private async check(): Promise<void> {
    try {
      if (navigator.serviceWorker?.controller) {
        await this.serviceWorker.checkForUpdate();
        return;
      }
      const running = mainScript(document.documentElement.innerHTML);
      const response = await fetch(`index.html?check=${Date.now()}`, { cache: 'no-store' });
      const published = response.ok ? mainScript(await response.text()) : undefined;
      if (running && published && running !== published) this.offer(published);
    } catch {
      // Offline. The next check happens when the app is opened again.
    }
  }

  private offer(version: string): void {
    const isQuiet = performance.now() - this.openedAt < QUIET_START_MS && !this.hasInteracted;
    if (isQuiet && this.markReloadedFor(version)) this.reload();
    else this.isReady.set(true);
  }

  /** False when this version was already tried, so a stubborn cache cannot cause a loop. */
  private markReloadedFor(version: string): boolean {
    try {
      if (sessionStorage.getItem(RELOADED_FOR_KEY) === version) return false;
      sessionStorage.setItem(RELOADED_FOR_KEY, version);
      return true;
    } catch {
      return false;
    }
  }
}
