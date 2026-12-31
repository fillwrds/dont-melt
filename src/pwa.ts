/** Install support: manifest, offline worker and the browser's install prompt. */
interface InstallEvent extends Event {
  prompt(): Promise<unknown>;
}

let waiting: InstallEvent | null = null;
let changed = () => {};

export const canInstall = (): boolean => waiting !== null;
export const onInstallChange = (fn: () => void): void => void (changed = fn);

export async function install(): Promise<void> {
  const e = waiting;
  waiting = null;
  changed();
  await e?.prompt();
}

export function startPwa(): void {
  // A file opened from disk or shown inside another page cannot be installed.
  if (!location.protocol.startsWith('http') || window.top !== window) return;
  document.head.append(Object.assign(document.createElement('link'), { rel: 'manifest', href: './manifest.webmanifest' }));
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    waiting = e as InstallEvent;
    changed();
  });
  window.addEventListener('appinstalled', () => {
    waiting = null;
    changed();
  });
  if (import.meta.env.PROD) navigator.serviceWorker?.register('./sw.js').catch(() => {});
}
