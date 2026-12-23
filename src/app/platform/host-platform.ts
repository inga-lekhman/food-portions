import { InjectionToken } from '@angular/core';

export type ExportResult = 'saved' | 'copied' | 'cancelled';

/** What the app needs from the place it runs in: a browser or Telegram. */
export interface HostPlatform {
  /** Called once at startup. */
  init(): void;
  /** Whether exportText gives the user a file or puts the text on the clipboard. */
  readonly exportsTo: 'file' | 'clipboard';
  /** Rejects when the text could not be handed over. */
  exportText(name: string, text: string): Promise<ExportResult>;
}

export class BrowserPlatform implements HostPlatform {
  readonly exportsTo: HostPlatform['exportsTo'] = 'file';

  init(): void {
    // Ask the browser not to evict saved records when space runs low.
    void navigator.storage?.persist?.().catch(() => false);
  }

  async exportText(name: string, text: string): Promise<ExportResult> {
    const file = new File([text], name, { type: 'application/json' });
    // An installed iPhone app handles the share sheet better than a download.
    const isTouch = matchMedia('(pointer: coarse)').matches;
    if (isTouch && navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file] });
        return 'saved';
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return 'cancelled';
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
    return 'saved';
  }
}

export const HOST_PLATFORM = new InjectionToken<HostPlatform>('HOST_PLATFORM', {
  providedIn: 'root',
  factory: () => new BrowserPlatform(),
});
