import { Capacitor } from '@capacitor/core';

interface NativeHandlers {
  /** Return true if the back press was handled; false lets the app exit. */
  onBack: () => boolean;
  onBackground: () => void;
}

/** Wires Capacitor plugins. Does nothing in a normal browser. Returns a cleanup function. */
export async function setupNative(handlers: NativeHandlers): Promise<() => void> {
  if (!Capacitor.isNativePlatform()) return () => {};

  const [{ App }, { StatusBar }, { ScreenOrientation }] = await Promise.all([
    import('@capacitor/app'),
    import('@capacitor/status-bar'),
    import('@capacitor/screen-orientation'),
  ]);

  ScreenOrientation.lock({ orientation: 'portrait' }).catch(() => {});
  StatusBar.hide().catch(() => {});

  const subs = await Promise.all([
    App.addListener('backButton', () => {
      if (!handlers.onBack()) App.exitApp();
    }),
    App.addListener('appStateChange', ({ isActive }) => {
      if (!isActive) handlers.onBackground();
    }),
  ]);
  return () => subs.forEach((s) => s.remove());
}
