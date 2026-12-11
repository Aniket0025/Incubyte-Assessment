import { useEffect, useState } from 'react';
import { Download, Share, WifiOff, X } from 'lucide-react';

const DISMISS_STORAGE_KEY = 'marquee_pwa_install_dismissed';

const isStandaloneDisplay = () => {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia?.('(display-mode: standalone)').matches ||
    window.navigator?.standalone === true
  );
};

const isIosSafari = () => {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  return /iphone|ipad|ipod/i.test(ua) && /safari/i.test(ua) && !/crios|fxios|edgios/i.test(ua);
};

export default function PwaInstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [dismissed, setDismissed] = useState(() => {
    try {
      return sessionStorage.getItem(DISMISS_STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [installed, setInstalled] = useState(isStandaloneDisplay);
  const [isOffline, setIsOffline] = useState(() =>
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );

  const showIosHint = !installed && !deferredPrompt && isIosSafari();

  useEffect(() => {
    const handleBeforeInstall = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    const handleInstalled = () => {
      setInstalled(true);
      setDeferredPrompt(null);
    };
    const handleOffline = () => setIsOffline(true);
    const handleOnline = () => setIsOffline(false);

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleInstalled);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleInstalled);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
    };
  }, []);

  const handleDismiss = () => {
    setDismissed(true);
    try {
      sessionStorage.setItem(DISMISS_STORAGE_KEY, '1');
    } catch {
      // Ignore storage restrictions
    }
  };

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    try {
      await deferredPrompt.prompt();
      const choice = await deferredPrompt.userChoice;
      if (choice?.outcome === 'accepted') {
        setInstalled(true);
      }
      setDeferredPrompt(null);
    } catch {
      setDeferredPrompt(null);
    }
  };

  return (
    <>
      {isOffline && (
        <div
          role="status"
          className="fixed top-17 right-3 left-3 z-50 mx-auto flex max-w-md items-center justify-center gap-2 rounded-xl border border-[#B87314]/40 bg-[#FFF8EB] px-3.5 py-2 text-xs font-semibold text-[#965B0A] shadow-md"
        >
          <WifiOff className="h-3.5 w-3.5 shrink-0" />
          <span>You&apos;re offline &mdash; reconnect for live seat maps &amp; bookings.</span>
        </div>
      )}

      {!installed && !dismissed && (deferredPrompt || showIosHint) && (
        <aside
          aria-label="Install Marquee Box Office app"
          className="fixed right-3 bottom-20 left-3 z-40 mx-auto flex max-w-md items-center justify-between gap-3 rounded-2xl border border-[#D8CEBE] bg-white px-4 py-3 shadow-xl md:bottom-5 md:left-auto"
        >
          <div className="flex min-w-0 items-center gap-3">
            <img
              src="/icon-192.png"
              alt="Marquee app icon"
              className="h-10 w-10 shrink-0 rounded-xl border border-[#E5DDD0]"
            />
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-[#181615]">
                Install Marquee App
              </p>
              {deferredPrompt ? (
                <p className="truncate text-[11px] text-[#5C554E]">
                  Quick access to tickets, QR passes &amp; live shows
                </p>
              ) : (
                <p className="inline-flex flex-wrap items-center gap-1 text-[11px] text-[#5C554E]">
                  Tap <Share className="inline h-3 w-3 text-[#C84B31]" /> then{' '}
                  <strong className="text-[#181615]">Add to Home Screen</strong>
                </p>
              )}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {deferredPrompt && (
              <button
                type="button"
                onClick={handleInstall}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#C84B31] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#A83B24]"
              >
                <Download className="h-3.5 w-3.5" />
                Install
              </button>
            )}
            <button
              type="button"
              onClick={handleDismiss}
              aria-label="Dismiss install prompt"
              className="rounded-lg p-1.5 text-[#8C837A] hover:bg-[#F2EDE4] hover:text-[#181615]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </aside>
      )}
    </>
  );
}
