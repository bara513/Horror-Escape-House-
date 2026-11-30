import { useState } from 'react';
import { Download, Smartphone, WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        data-testid="pwa-install-btn"
        onClick={() => {
          void install();
        }}
        className="px-3 py-1.5 rounded border text-xs font-extrabold cursor-pointer flex items-center gap-1.5 transition-colors hover:brightness-110"
        style={{
          backgroundColor: 'rgba(16, 72, 46, 0.92)',
          borderColor: '#34d399',
          color: '#ecfdf5',
        }}
      >
        <Download className="w-3.5 h-3.5" aria-hidden="true" />
        <span>تثبيت اللعبة (بدون نت)</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          data-testid="pwa-ios-install-btn"
          onClick={() => setShowIOSGuide(true)}
          className="px-3 py-1.5 rounded border text-xs font-extrabold cursor-pointer flex items-center gap-1.5"
          style={{
            backgroundColor: 'rgba(20, 26, 36, 0.9)',
            borderColor: 'rgba(212, 162, 76, 0.55)',
            color: '#f3e9d6',
          }}
        >
          <Smartphone className="w-3.5 h-3.5" aria-hidden="true" />
          <span>تثبيت على الآيفون</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
            <div
              className="w-full max-w-sm rounded-xl border p-5 text-right shadow-2xl"
              style={{
                backgroundColor: '#120e0c',
                borderColor: 'rgba(212, 162, 76, 0.5)',
                color: '#f3e9d6',
              }}
            >
              <h3 className="text-base font-extrabold text-[#f4c44e]">
                تثبيت بيت الجدة على iPhone / iPad
              </h3>
              <p className="mt-2.5 text-xs sm:text-sm leading-relaxed text-[#d7cab6]">
                ١. اضغط على زر <strong>المشاركة (Share)</strong> في شريط Safari بالأسفل.
                <br />
                ٢. اختر <strong>إضافة إلى الشاشة الرئيسية (Add to Home Screen)</strong> لتلعب محلياً بدون إنترنت في أي وقت.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-4 w-full rounded border py-2 text-xs font-extrabold cursor-pointer"
                style={{
                  backgroundColor: '#8a1c1c',
                  borderColor: '#d4a24c',
                  color: '#fdf6ea',
                }}
              >
                حسناً
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}

export function OfflineIndicator({
  raiseAboveTouchControls = false,
}: {
  raiseAboveTouchControls?: boolean;
}) {
  const { isOnline } = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      data-testid="offline-indicator"
      className={`fixed left-3 z-40 pointer-events-none flex items-center gap-2 rounded border px-3 py-1.5 text-[11px] font-extrabold shadow-lg ${
        raiseAboveTouchControls ? 'bottom-48 sm:bottom-3' : 'bottom-3'
      }`}
      style={{
        backgroundColor: 'rgba(22, 18, 12, 0.92)',
        borderColor: 'rgba(245, 158, 11, 0.65)',
        color: '#fde68a',
      }}
    >
      <WifiOff className="w-3.5 h-3.5 text-[#fbbf24] shrink-0" aria-hidden="true" />
      <span>وضع بدون إنترنت — تلعب محلياً</span>
    </div>
  );
}
