const ORIENTATION_KEY = 'qafzat_alabtal_orientation';

interface AndroidWebViewWindow extends Window {
  AndroidInterface?: { lockLandscape?: () => void };
  AndroidBridge?: { setOrientation?: (mode: string) => void };
  Android?: { lockLandscape?: () => void };
}

/**
 * Persists landscape preference and attempts native Android WebView orientation lock
 * (SCREEN_ORIENTATION_LANDSCAPE) or browser Screen Orientation API lock.
 */
export async function enforceLandscapeOrientation(requestFullscreen = false): Promise<{
  locked: boolean;
  via: 'android-webview' | 'screen-api' | 'unsupported';
}> {
  try {
    localStorage.setItem(ORIENTATION_KEY, 'landscape');
  } catch {
    // ignore storage failures
  }

  const w = window as AndroidWebViewWindow;

  // 1. Android WebView JS bridge (host app executes setRequestedOrientation(SCREEN_ORIENTATION_LANDSCAPE))
  try {
    if (typeof w.AndroidInterface?.lockLandscape === 'function') {
      w.AndroidInterface.lockLandscape();
      return { locked: true, via: 'android-webview' };
    }
    if (typeof w.AndroidBridge?.setOrientation === 'function') {
      w.AndroidBridge.setOrientation('landscape');
      return { locked: true, via: 'android-webview' };
    }
    if (typeof w.Android?.lockLandscape === 'function') {
      w.Android.lockLandscape();
      return { locked: true, via: 'android-webview' };
    }
  } catch {
    // Fall through to browser API
  }

  // 2. Optional fullscreen request on user gesture (required by mobile Chrome/Android for orientation.lock)
  if (requestFullscreen) {
    try {
      const root = document.documentElement as HTMLElement & {
        webkitRequestFullscreen?: () => Promise<void>;
      };
      if (!document.fullscreenElement) {
        if (typeof root.requestFullscreen === 'function') {
          await root.requestFullscreen().catch(() => {});
        } else if (typeof root.webkitRequestFullscreen === 'function') {
          await root.webkitRequestFullscreen().catch(() => {});
        }
      }
    } catch {
      // Fullscreen blocked or unsupported
    }
  }

  // 3. Browser Screen Orientation API
  try {
    const orientation = window.screen?.orientation as unknown as {
      lock?: (mode: 'landscape' | 'landscape-primary') => Promise<void>;
    };
    if (typeof orientation?.lock === 'function') {
      await orientation.lock('landscape');
      return { locked: true, via: 'screen-api' };
    }
  } catch {
    // Browser denied orientation lock (common on iOS Safari or non-fullscreen tabs)
  }

  return { locked: false, via: 'unsupported' };
}

export function isViewportPortrait(): boolean {
  if (typeof window === 'undefined') return false;
  return window.innerHeight > window.innerWidth;
}
