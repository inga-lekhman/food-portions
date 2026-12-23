import { bootstrapApplication } from '@angular/platform-browser';
import { App } from './app/app';
import { appConfig } from './app/app.config';
import { HOST_PLATFORM } from './app/platform/host-platform';
import {
  isOpenedInTelegram,
  loadTelegram,
  TelegramPlatform,
} from './app/platform/telegram/telegram-platform';

async function start(): Promise<void> {
  const providers = [...appConfig.providers];
  if (isOpenedInTelegram()) {
    const platform = new TelegramPlatform(await loadTelegram());
    providers.push({ provide: HOST_PLATFORM, useValue: platform });
  }
  await bootstrapApplication(App, { ...appConfig, providers });
}

start().catch((error) => console.error(error));
