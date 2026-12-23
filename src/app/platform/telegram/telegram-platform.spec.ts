import { isOpenedInTelegram, TelegramPlatform, TelegramWebApp } from './telegram-platform';

function fakeWebApp(supports: (version: string) => boolean) {
  const calls: string[] = [];
  const record = (name: string) => () => void calls.push(name);
  const app: TelegramWebApp = {
    ready: record('ready'),
    expand: record('expand'),
    isVersionAtLeast: supports,
    setHeaderColor: record('header'),
    setBackgroundColor: record('background'),
    setBottomBarColor: record('bottom'),
    disableVerticalSwipes: record('swipes'),
  };
  return { app, calls };
}

describe('Telegram', () => {
  beforeEach(() => sessionStorage.clear());

  it('is recognised by launch parameters and remembered after a reload', () => {
    expect(isOpenedInTelegram('')).toBe(false);
    expect(isOpenedInTelegram('#tgWebAppVersion=8.0&tgWebAppPlatform=ios')).toBe(true);
    expect(isOpenedInTelegram('')).toBe(true);
  });

  it('uses only what the Telegram version supports', () => {
    const current = fakeWebApp(() => true);
    new TelegramPlatform(current.app).init();
    expect(current.calls).toEqual(['ready', 'expand', 'header', 'background', 'bottom', 'swipes']);
    const old = fakeWebApp(() => false);
    new TelegramPlatform(old.app).init();
    expect(old.calls).toEqual(['ready', 'expand']);
  });

  it('starts even when the Telegram script did not load', () => {
    expect(() => new TelegramPlatform(undefined).init()).not.toThrow();
  });
});
