import { BrowserPlatform } from '../host-platform';

/**
 * Starting point for a Telegram Mini App. NOT used by the current version:
 * nothing imports this file, so it is not part of the build.
 * See "Adding Telegram later" in README.md for how to connect it.
 */
interface TelegramWebApp {
  ready(): void;
  expand(): void;
  /** Bot API 7.7+. Stops a downward swipe on the page from closing the app. */
  disableVerticalSwipes?(): void;
}

export const telegramWebApp = (): TelegramWebApp | undefined =>
  (globalThis as { Telegram?: { WebApp?: TelegramWebApp } }).Telegram?.WebApp;

export class TelegramPlatform extends BrowserPlatform {
  constructor(private readonly webApp: TelegramWebApp) {
    super();
  }

  override init(): void {
    super.init();
    this.webApp.ready();
    this.webApp.expand();
    this.webApp.disableVerticalSwipes?.();
  }
}
