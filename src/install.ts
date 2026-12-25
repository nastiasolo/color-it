import { useSyncExternalStore } from 'react';

interface InstallPrompt extends Event {
  prompt: () => Promise<unknown>;
}

let saved: InstallPrompt | null = null;
const listeners = new Set<() => void>();
const set = (next: InstallPrompt | null) => {
  saved = next;
  listeners.forEach((l) => l());
};

// Chrome offers installation once, early, so this module must load with the app.
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  set(e as InstallPrompt);
});
window.addEventListener('appinstalled', () => set(null));

export const isInstalled = () =>
  matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;

/** iPads report themselves as Macs, but Macs have no touch screen. */
export const isAppleTouch = () =>
  /iPhone|iPad/.test(navigator.userAgent) || (navigator.userAgent.includes('Mac') && navigator.maxTouchPoints > 1);

/** Undefined where the browser cannot install the app from a button. */
export function useInstall(): (() => void) | undefined {
  const prompt = useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => void listeners.delete(l);
    },
    () => saved,
  );
  return prompt
    ? () => {
        void prompt.prompt();
        set(null);
      }
    : undefined;
}
