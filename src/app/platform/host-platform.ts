import { InjectionToken } from '@angular/core';

/** What the app needs from the place it runs in: a browser now, Telegram later. */
export interface HostPlatform {
  /** Called once at startup. */
  init(): void;
  /** Hands a text file to the user. Resolves to false when the user cancelled. */
  saveFile(name: string, text: string): Promise<boolean>;
}

export class BrowserPlatform implements HostPlatform {
  init(): void {
    // Ask the browser not to evict saved records when space runs low.
    void navigator.storage?.persist?.().catch(() => false);
  }

  async saveFile(name: string, text: string): Promise<boolean> {
    const file = new File([text], name, { type: 'application/json' });
    // An installed iPhone app handles the share sheet better than a download.
    const isTouch = matchMedia('(pointer: coarse)').matches;
    if (isTouch && navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file] });
        return true;
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return false;
      }
    }
    const url = URL.createObjectURL(file);
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
    return true;
  }
}

export const HOST_PLATFORM = new InjectionToken<HostPlatform>('HOST_PLATFORM', {
  providedIn: 'root',
  factory: () => new BrowserPlatform(),
});
