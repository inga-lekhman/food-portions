import { BrowserPlatform, ExportResult } from '../host-platform';

/** The parts of Telegram.WebApp this app uses. Optional ones depend on the Telegram version. */
export interface TelegramWebApp {
  ready(): void;
  expand(): void;
  isVersionAtLeast(version: string): boolean;
  setHeaderColor?(color: string): void;
  setBackgroundColor?(color: string): void;
  setBottomBarColor?(color: string): void;
  /** Stops a downward swipe, e.g. on a slider, from closing the app. */
  disableVerticalSwipes?(): void;
}

const SDK_URL = 'https://telegram.org/js/telegram-web-app.js';
const SDK_TIMEOUT_MS = 5000;
const SESSION_FLAG = 'food-portions:telegram';
const BACKGROUND = '#1d1d20';

/** Telegram adds tgWebApp… launch parameters to the address; a reload may drop them. */
export function isOpenedInTelegram(hash = location.hash): boolean {
  try {
    if (hash.includes('tgWebAppPlatform=')) sessionStorage.setItem(SESSION_FLAG, '1');
    return sessionStorage.getItem(SESSION_FLAG) === '1';
  } catch {
    return hash.includes('tgWebAppPlatform=');
  }
}

/**
 * Loads Telegram's script. Called only inside Telegram, so the ordinary website
 * makes no external requests. Resolves to undefined if the script is unavailable.
 */
export async function loadTelegram(): Promise<TelegramWebApp | undefined> {
  await new Promise<void>((resolve) => {
    const script = document.createElement('script');
    script.src = SDK_URL;
    script.onload = script.onerror = () => resolve();
    setTimeout(resolve, SDK_TIMEOUT_MS);
    document.head.append(script);
  });
  return (globalThis as { Telegram?: { WebApp?: TelegramWebApp } }).Telegram?.WebApp;
}

/** Everything except the integration with Telegram's window works without `webApp`. */
export class TelegramPlatform extends BrowserPlatform {
  /** Telegram's built-in browser does not reliably download files a page creates. */
  override readonly exportsTo = 'clipboard';

  constructor(private readonly webApp?: TelegramWebApp) {
    super();
  }

  override init(): void {
    super.init();
    const app = this.webApp;
    if (!app) return;
    app.ready();
    app.expand();
    if (app.isVersionAtLeast('6.9')) app.setHeaderColor?.(BACKGROUND);
    if (app.isVersionAtLeast('6.1')) app.setBackgroundColor?.(BACKGROUND);
    if (app.isVersionAtLeast('7.10')) app.setBottomBarColor?.(BACKGROUND);
    if (app.isVersionAtLeast('7.7')) app.disableVerticalSwipes?.();
  }

  override async exportText(_name: string, text: string): Promise<ExportResult> {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      copyWithSelection(text);
    }
    return 'copied';
  }
}

/** Older way to copy, for web views that block the clipboard API. */
function copyWithSelection(text: string): void {
  const area = document.createElement('textarea');
  area.value = text;
  // An open modal dialog makes everything outside it unselectable.
  (document.querySelector('dialog[open]') ?? document.body).append(area);
  area.select();
  const copied = document.execCommand('copy');
  area.remove();
  if (!copied) throw new Error('Copying is not available');
}
