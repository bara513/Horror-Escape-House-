import { ITEM_CATALOG } from '../game/houseLayout';
import type { HudSnapshot } from '../game/types';
import { ItemSvgIcon, LockSocketIcon } from './ItemIcons';
import { MobileControls } from './MobileControls';

interface GameHudProps {
  hud: HudSnapshot;
  isMuted: boolean;
  showMobileControls: boolean;
  onToggleMobileControls: () => void;
  onToggleMute: () => void;
  onPause: () => void;
  onRestart: () => void;
  onVirtualMove: (fwd: number, right: number) => void;
  onTouchAction: (code: string) => void;
}

function formatTimer(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export function GameHud({
  hud,
  isMuted,
  showMobileControls,
  onToggleMobileControls,
  onToggleMute,
  onPause,
  onRestart,
  onVirtualMove,
  onTouchAction,
}: GameHudProps) {
  const inDanger =
    hud.grannyAlertState === 'chase' || hud.grannyAlertState === 'attack_windup';

  return (
    <div className="fixed inset-0 z-10 pointer-events-none select-none">
      {/* Peripheral Chase Danger Vignette */}
      {inDanger && (
        <div
          className="fixed inset-0 pointer-events-none danger-vignette"
          style={{
            boxShadow: 'inset 0 0 110px 28px rgba(155, 16, 16, 0.85)',
          }}
        />
      )}

      {/* Trapped in Bear Trap Warning */}
      {hud.trapped && (
        <div
          className="fixed inset-0 pointer-events-none"
          style={{
            boxShadow: 'inset 0 0 90px 18px rgba(185, 72, 16, 0.7)',
          }}
        />
      )}

      {/* Top Perimeter Clusters (>= 85% center viewport completely clear) */}
      <div className="flex items-start justify-between p-3 md:p-5">
        {/* Top-Right (RTL Start): Day Counter, Timer & 4 Front-Door Lock Sockets */}
        <div className="flex flex-col gap-1.5 md:gap-2">
          <div
            className="flex items-center gap-2.5 md:gap-3 px-3 md:px-3.5 py-1.5 md:py-2 rounded border"
            style={{
              backgroundColor: 'rgba(15, 12, 10, 0.82)',
              borderColor: 'rgba(130, 108, 86, 0.42)',
            }}
          >
            <div>
              <div className="text-[10px] font-bold text-[#a99880] leading-none">
                اليوم
              </div>
              <div
                className="text-lg md:text-2xl font-black tabular-nums leading-tight text-[#f3e9d6]"
                data-testid="hud-day"
                dir="ltr"
              >
                {hud.day} / {hud.maxDays}
              </div>
            </div>
            <div className="w-px h-6 md:h-7 bg-[#463a2e]" />
            <div>
              <div className="text-[10px] font-bold text-[#a99880] leading-none">
                الوقت
              </div>
              <div className="text-base md:text-xl font-extrabold tabular-nums leading-tight text-[#d9b87c]">
                {formatTimer(hud.elapsedSeconds)}
              </div>
            </div>
          </div>

          {/* 4 Front-Door Lock Progress Sockets */}
          <div className="flex items-center gap-1 md:gap-1.5">
            <LockSocketIcon lockId="plank" locked={hud.locks.plank} />
            <LockSocketIcon lockId="wire" locked={hud.locks.wire} />
            <LockSocketIcon lockId="padlock" locked={hud.locks.padlock} />
            <LockSocketIcon lockId="master" locked={hud.locks.master} />
          </div>
        </div>

        {/* Top-Left (RTL End): Compact Utility Square Icon Buttons */}
        <div className="flex items-center gap-1.5 md:gap-2 pointer-events-auto">
          <button
            type="button"
            tabIndex={-1}
            aria-label={showMobileControls ? 'إخفاء أزرار الجوال' : 'إظهار أزرار الجوال'}
            title="أزرار الجوال"
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMobileControls();
            }}
            className="w-9 h-9 md:w-10 md:h-10 rounded border flex items-center justify-center cursor-pointer transition-colors"
            style={{
              backgroundColor: showMobileControls
                ? 'rgba(138, 28, 28, 0.85)'
                : 'rgba(15, 12, 10, 0.84)',
              borderColor: showMobileControls
                ? '#d4a24c'
                : 'rgba(130, 108, 86, 0.42)',
              color: '#e7decb',
            }}
          >
            <svg viewBox="0 0 24 24" className="w-4 h-4 md:w-5 md:h-5" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="6" y="2" width="12" height="20" rx="2" />
              <circle cx="12" cy="18" r="1" fill="currentColor" />
            </svg>
          </button>

          <button
            type="button"
            tabIndex={-1}
            aria-label={isMuted ? 'تشغيل الصوت' : 'كتم الصوت'}
            title="الصوت"
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            className="w-9 h-9 md:w-10 md:h-10 rounded border flex items-center justify-center cursor-pointer transition-colors"
            style={{
              backgroundColor: 'rgba(15, 12, 10, 0.84)',
              borderColor: 'rgba(130, 108, 86, 0.42)',
              color: isMuted ? '#ef4444' : '#e7decb',
            }}
          >
            <svg viewBox="0 0 24 24" className="w-4 h-4 md:w-5 md:h-5" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M11 5L6 9H2v6h4l5 4V5z" />
              {isMuted ? (
                <path d="M22 9l-6 6M16 9l6 6" strokeLinecap="round" />
              ) : (
                <path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a9 9 0 0 1 0 14" strokeLinecap="round" />
              )}
            </svg>
          </button>

          <button
            type="button"
            tabIndex={-1}
            aria-label="إيقاف مؤقت"
            title="إيقاف مؤقت"
            onClick={(e) => {
              e.currentTarget.blur();
              onPause();
            }}
            className="w-9 h-9 md:w-10 md:h-10 rounded border flex items-center justify-center cursor-pointer transition-colors"
            style={{
              backgroundColor: 'rgba(15, 12, 10, 0.84)',
              borderColor: 'rgba(130, 108, 86, 0.42)',
              color: '#e7decb',
            }}
          >
            <svg viewBox="0 0 24 24" className="w-4 h-4 md:w-5 md:h-5" fill="currentColor">
              <rect x="6" y="5" width="4" height="14" rx="1" />
              <rect x="14" y="5" width="4" height="14" rx="1" />
            </svg>
          </button>

          <button
            type="button"
            tabIndex={-1}
            aria-label="إعادة المحاولة"
            title="إعادة المحاولة"
            onClick={(e) => {
              e.currentTarget.blur();
              onRestart();
            }}
            className="w-9 h-9 md:w-10 md:h-10 rounded border flex items-center justify-center cursor-pointer transition-colors"
            style={{
              backgroundColor: 'rgba(15, 12, 10, 0.84)',
              borderColor: 'rgba(130, 108, 86, 0.42)',
              color: '#e7decb',
            }}
          >
            <svg viewBox="0 0 24 24" className="w-4 h-4 md:w-5 md:h-5" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M3 12a9 9 0 1 0 3-6.7L3 8" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M3 3v5h5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>
      </div>

      {/* Top-Center Contextual Banner */}
      {hud.bannerMessage && !hud.dayTransitionActive && (
        <div
          className="fixed top-32 md:top-4 left-1/2 -translate-x-1/2 max-w-[90vw] md:max-w-md px-3.5 py-1.5 rounded border text-xs md:text-sm font-bold text-center text-[#f7eedc]"
          style={{
            backgroundColor: 'rgba(20, 14, 12, 0.88)',
            borderColor: 'rgba(212, 162, 76, 0.45)',
          }}
        >
          {hud.bannerMessage}
        </div>
      )}

      {/* Exact Center Reticle + Noise Ring + Pure Arabic Interact Prompt */}
      {!hud.dayTransitionActive && (
        <div
          className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center pointer-events-none"
        >
          <div className="relative w-7 h-7 flex items-center justify-center">
            <svg viewBox="0 0 28 28" className="w-7 h-7">
              <circle
                cx="14"
                cy="14"
                r={5 + hud.noiseLevel * 7}
                fill="none"
                stroke={
                  hud.noiseLevel > 0.45
                    ? 'rgba(239, 68, 68, 0.8)'
                    : 'rgba(234, 222, 198, 0.35)'
                }
                strokeWidth="1.4"
              />
              <circle
                cx="14"
                cy="14"
                r="2.2"
                fill={hud.interactPrompt ? '#f4c44e' : '#f3e9d6'}
              />
            </svg>
          </div>

          {hud.interactPrompt && (
            <div
              className="mt-2 px-3.5 py-1 rounded border text-xs md:text-sm font-extrabold whitespace-nowrap"
              style={{
                backgroundColor: 'rgba(16, 12, 10, 0.9)',
                borderColor: 'rgba(244, 196, 78, 0.7)',
                color: '#fdf3dc',
              }}
            >
              {hud.interactPrompt}
            </div>
          )}
        </div>
      )}

      {/* Hiding Slats Frame */}
      {hud.isHidden && (
        <div
          className="fixed inset-0 pointer-events-none"
          style={{
            background:
              'repeating-linear-gradient(90deg, rgba(0,0,0,0.68) 0px, rgba(0,0,0,0.68) 18px, transparent 18px, transparent 62px)',
          }}
        />
      )}

      {/* Inventory & Posture Status Cluster (positioned cleanly above touch controls on mobile, bottom center on desktop) */}
      <div
        className={`fixed left-1/2 -translate-x-1/2 flex items-center gap-2.5 ${
          showMobileControls ? 'bottom-36 md:bottom-36' : 'bottom-4'
        }`}
      >
        {!showMobileControls && (
          <div
            className="px-3 py-2 rounded border text-xs font-bold flex items-center gap-2"
            style={{
              backgroundColor: hud.isHidden
                ? 'rgba(20, 46, 30, 0.88)'
                : hud.isCrouching
                  ? 'rgba(34, 42, 24, 0.88)'
                  : 'rgba(15, 12, 10, 0.84)',
              borderColor: 'rgba(130, 108, 86, 0.4)',
              color: '#e7decb',
            }}
          >
            <span>
              {hud.isHidden
                ? 'مختبئ'
                : hud.isCrouching
                  ? 'منحني'
                  : 'واقف'}
            </span>
            <span className="text-[#8d7c68]">·</span>
            <span className={hud.flashlightOn ? 'text-[#f4c44e]' : 'text-[#8d7c68]'}>
              {hud.flashlightOn ? 'كشاف مضاء' : 'كشاف مطفأ'}
            </span>
          </div>
        )}

        {/* Held Item Slot */}
        <div
          className="flex items-center gap-2.5 px-3.5 py-1.5 rounded border min-w-[160px]"
          style={{
            backgroundColor: 'rgba(15, 12, 10, 0.88)',
            borderColor: hud.heldItem
              ? 'rgba(212, 162, 76, 0.65)'
              : 'rgba(130, 108, 86, 0.35)',
          }}
          data-testid="hud-held-item"
        >
          {hud.heldItem ? (
            <>
              <ItemSvgIcon itemId={hud.heldItem} className="w-6 h-6 md:w-7 md:h-7 shrink-0" />
              <div className="flex flex-col leading-tight">
                <span className="text-xs font-extrabold text-[#f7eedc]">
                  {ITEM_CATALOG[hud.heldItem].nameAr}
                </span>
                <span className="text-[10px] font-semibold text-[#bba98e]">
                  أداة في اليد
                </span>
              </div>
            </>
          ) : (
            <span className="text-xs font-bold text-[#8d7c68] mx-auto py-0.5">
              اليد فارغة
            </span>
          )}
        </div>
      </div>

      {/* Dedicated Mobile Dual-Thumb Controls (Joystick + Arabic Action Cluster) */}
      {showMobileControls && !hud.dayTransitionActive && (
        <MobileControls
          interactPrompt={hud.interactPrompt}
          heldItem={hud.heldItem}
          isCrouching={hud.isCrouching}
          isHidden={hud.isHidden}
          flashlightOn={hud.flashlightOn}
          onVirtualMove={onVirtualMove}
          onAction={onTouchAction}
        />
      )}

      {/* Day Transition Overlay when caught on Days 1-4 */}
      {hud.dayTransitionActive && (
        <div
          className="fixed inset-0 z-30 flex items-center justify-center pointer-events-auto"
          style={{ backgroundColor: 'rgba(8, 3, 3, 0.92)' }}
        >
          <div className="text-center px-6">
            <div className="font-display-horror text-4xl md:text-5xl font-bold text-[#dc2626] mb-3">
              {hud.dayTransitionMessage}
            </div>
            <div className="text-sm font-bold text-[#c7baa3]">
              أقفال الباب التي فتحتها ستبقى مفتوحة...
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
