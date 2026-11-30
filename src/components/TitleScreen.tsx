import { useEffect, useState } from 'react';
import { DIFFICULTY_CONFIGS, GAME_MODE_CONFIGS } from '../game/houseLayout';
import type { Difficulty, GameModeId } from '../game/types';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import type { PlayerCloudProfile } from '../services/gameCloud';
import { PWAInstallButton } from './PWAControls';

interface TitleScreenProps {
  difficulty: Difficulty;
  gameMode: GameModeId;
  bestTimeSeconds: number | null;
  profile: PlayerCloudProfile;
  accountChosen: boolean;
  authBusy: boolean;
  authError: string | null;
  onSelectDifficulty: (d: Difficulty) => void;
  onSelectGameMode: (m: GameModeId) => void;
  onStart: () => void;
  onGoogleLogin: () => Promise<void>;
  onContinueGuest: () => void;
  onSignOut: () => Promise<void>;
  onOpenShop: () => void;
  onOpenOnline: () => void;
}

export function TitleScreen({
  difficulty,
  gameMode,
  bestTimeSeconds,
  profile,
  accountChosen,
  authBusy,
  authError,
  onSelectDifficulty,
  onSelectGameMode,
  onStart,
  onGoogleLogin,
  onContinueGuest,
  onSignOut,
  onOpenShop,
  onOpenOnline,
}: TitleScreenProps) {
  const [signingOut, setSigningOut] = useState(false);
  const { isOnline, offlineCacheReady } = useOnlineStatus();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        const tag = (document.activeElement?.tagName || '').toLowerCase();
        if (tag === 'input' || tag === 'button') return;
        e.preventDefault();
        onStart();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onStart]);

  const difficulties: Difficulty[] = ['peaceful', 'easy', 'normal', 'hard', 'nightmare'];
  const gameModes: GameModeId[] = ['classic', 'blackout', 'turbo', 'one_day'];
  const effectiveBest =
    bestTimeSeconds !== null
      ? bestTimeSeconds
      : profile.bestTimeSeconds > 0
        ? profile.bestTimeSeconds
        : null;

  return (
    <div
      className="fixed inset-0 z-20 overflow-y-auto pointer-events-auto"
      style={{
        background:
          'radial-gradient(circle at 60% 45%, rgba(8,10,14,0.18) 0%, rgba(8,10,14,0.72) 70%, rgba(6,7,10,0.92) 100%)',
      }}
    >
      <div className="min-h-full flex flex-col justify-between gap-4 p-4 sm:p-6 md:p-10 max-w-6xl mx-auto">
        {/* Top Safe Space: Best Time & Active Account Status */}
        <div className="flex flex-wrap justify-between items-start gap-2 shrink-0">
          <div className="flex flex-wrap items-center gap-2">
            <div
              data-testid="account-status-pill"
              className="px-3 py-1.5 rounded border text-xs font-bold flex items-center gap-2"
              style={{
                backgroundColor: 'rgba(20, 15, 12, 0.88)',
                borderColor:
                  profile.mode === 'google'
                    ? 'rgba(74, 222, 128, 0.45)'
                    : 'rgba(212, 162, 76, 0.4)',
                color: '#f3e9d6',
              }}
            >
              <span>
                {profile.mode === 'google' ? profile.displayName : 'بدون حساب (ضيف)'}
              </span>
              <span className="text-[#8d7c68]">·</span>
              <span className="text-[#f4c44e] tabular-nums">
                {profile.winsBalance} تختيمة
              </span>
              {profile.mode === 'google' ? (
                <button
                  type="button"
                  disabled={signingOut}
                  onClick={async () => {
                    setSigningOut(true);
                    try {
                      await onSignOut();
                    } finally {
                      setSigningOut(false);
                    }
                  }}
                  className="text-[11px] font-extrabold text-[#fca5a5] hover:underline cursor-pointer mr-1"
                >
                  خروج
                </button>
              ) : (
                <button
                  type="button"
                  data-testid="top-google-login-btn"
                  disabled={authBusy}
                  onClick={onGoogleLogin}
                  className="text-[11px] font-extrabold text-[#93c5fd] hover:underline cursor-pointer mr-1"
                >
                  دخول جوجل
                </button>
              )}
            </div>

            {effectiveBest !== null && (
              <div
                className="px-3 py-1.5 rounded border text-xs font-bold tabular-nums tracking-wide"
                style={{
                  backgroundColor: 'rgba(20, 15, 12, 0.82)',
                  borderColor: 'rgba(212, 162, 76, 0.45)',
                  color: '#e5c17b',
                }}
              >
                أفضل زمن هروب: {effectiveBest} ثانية
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(offlineCacheReady || !isOnline) && (
              <div
                data-testid="local-ready-badge"
                className="px-3 py-1.5 rounded border text-[11px] font-extrabold"
                style={{
                  backgroundColor: isOnline
                    ? 'rgba(16, 44, 32, 0.85)'
                    : 'rgba(46, 30, 12, 0.9)',
                  borderColor: isOnline
                    ? 'rgba(52, 211, 153, 0.45)'
                    : 'rgba(245, 158, 11, 0.6)',
                  color: isOnline ? '#a7f3d0' : '#fde68a',
                }}
              >
                {isOnline ? 'جاهزة للعب محلياً بدون نت' : 'بدون إنترنت · وضع اللعب المحلي'}
              </div>
            )}
            <PWAInstallButton />
          </div>
        </div>

        {/* Main Focal Cluster (adapts smoothly to short landscape & tall portrait) */}
        <div className="w-full max-w-xl self-start md:mr-6 my-auto flex flex-col gap-3 sm:gap-4">
          <div>
            <svg
              viewBox="0 0 440 128"
              overflow="visible"
              className="w-64 sm:w-80 md:w-[420px] max-w-full h-auto drop-shadow-[0_6px_18px_rgba(0,0,0,0.9)]"
              role="img"
              aria-label="بيت الجدة"
            >
              <path
                d="M28 54 L64 20 L100 54"
                fill="none"
                stroke="#8c2626"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <rect
                x="44"
                y="52"
                width="40"
                height="44"
                fill="#191310"
                stroke="#c9a567"
                strokeWidth="2"
              />
              <circle cx="64" cy="68" r="5" fill="#b91c1c" />
              <path d="M61 72 L59 86 H69 L67 72 Z" fill="#b91c1c" />
              <path
                d="M118 32 L118 98"
                stroke="#5c4935"
                strokeWidth="1.5"
                strokeDasharray="4 3"
              />
              <text
                x="280"
                y="66"
                textAnchor="middle"
                fill="#efe4d2"
                stroke="#120907"
                strokeWidth="5"
                paintOrder="stroke fill"
                fontFamily="Amiri, Cairo, serif"
                fontWeight="700"
                fontSize="52"
              >
                بيت الجدة
              </text>
              <text
                x="280"
                y="98"
                textAnchor="middle"
                fill="#c9a567"
                fontFamily="Cairo, sans-serif"
                fontWeight="700"
                fontSize="13.5"
              >
                ٣ طوابق · مهام سرية · فردي وأونلاين
              </text>
            </svg>
          </div>

          {/* Initial Account Choice Bar: Google Sign-In vs Continue Without Account */}
          {!accountChosen && profile.mode === 'guest' && (
            <div
              data-testid="account-choice-box"
              className="p-3 rounded-lg border flex flex-col gap-2 max-w-md"
              style={{
                backgroundColor: 'rgba(18, 13, 11, 0.9)',
                borderColor: 'rgba(212, 162, 76, 0.45)',
              }}
            >
              <div className="text-xs font-extrabold text-[#e5c17b]">
                اختر طريقة الدخول لحفظ تختيماتك واللعب أونلاين
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  data-testid="google-signin-btn"
                  disabled={authBusy}
                  onClick={onGoogleLogin}
                  className="flex-1 min-w-[165px] px-3.5 py-2 rounded border text-xs sm:text-sm font-extrabold cursor-pointer flex items-center justify-center gap-2"
                  style={{
                    backgroundColor: '#1f2937',
                    borderColor: '#d4a24c',
                    color: '#fdf6ea',
                  }}
                >
                  <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
                    <path
                      fill="#EA4335"
                      d="M12 10.2v3.9h5.5c-.2 1.3-1.5 3.8-5.5 3.8-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.9 1.5l2.7-2.6C16.9 3.2 14.7 2.3 12 2.3 6.6 2.3 2.3 6.6 2.3 12s4.3 9.7 9.7 9.7c5.6 0 9.3-3.9 9.3-9.5 0-.6-.1-1.1-.2-1.6H12z"
                    />
                  </svg>
                  <span>{authBusy ? 'جاري الاتصال...' : 'تسجيل الدخول بجوجل'}</span>
                </button>
                <button
                  type="button"
                  data-testid="continue-guest-btn"
                  onClick={onContinueGuest}
                  className="flex-1 min-w-[155px] px-3.5 py-2 rounded border text-xs sm:text-sm font-bold cursor-pointer"
                  style={{
                    backgroundColor: 'rgba(28, 22, 18, 0.92)',
                    borderColor: 'rgba(130, 108, 86, 0.5)',
                    color: '#e7decb',
                  }}
                >
                  المتابعة بدون حساب
                </button>
              </div>
              {authError && (
                <div className="text-[11px] font-bold text-[#fca5a5]">
                  {authError}
                </div>
              )}
            </div>
          )}

          {/* Difficulty Selector */}
          <div>
            <div className="text-[11px] sm:text-xs font-bold text-[#bfb29b] mb-1.5">
              مستوى الصعوبة
            </div>
            <div className="flex flex-wrap gap-1.5 sm:gap-2">
              {difficulties.map((d) => {
                const active = difficulty === d;
                const isNightmare = d === 'nightmare';
                const isPeaceful = d === 'peaceful';
                return (
                  <button
                    key={d}
                    type="button"
                    data-testid={`diff-${d}`}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onSelectDifficulty(d);
                    }}
                    className="px-3 sm:px-3.5 py-1.5 sm:py-2 rounded border text-xs sm:text-sm font-bold transition-colors duration-150 cursor-pointer"
                    style={{
                      backgroundColor: active
                        ? isPeaceful
                          ? 'rgba(16, 82, 54, 0.94)'
                          : isNightmare
                            ? 'rgba(102, 16, 48, 0.96)'
                            : 'rgba(138, 28, 28, 0.92)'
                        : 'rgba(20, 16, 14, 0.85)',
                      borderColor: active
                        ? isPeaceful
                          ? '#34d399'
                          : isNightmare
                            ? '#f43f5e'
                            : '#d97757'
                        : isPeaceful
                          ? 'rgba(52, 211, 153, 0.35)'
                          : isNightmare
                            ? 'rgba(190, 18, 60, 0.45)'
                            : 'rgba(130, 108, 86, 0.35)',
                      color: active
                        ? '#fff5eb'
                        : isPeaceful
                          ? '#6ee7b7'
                          : isNightmare
                            ? '#fda4af'
                            : '#cfc3ae',
                    }}
                  >
                    {DIFFICULTY_CONFIGS[d].labelAr}
                  </button>
                );
              })}
            </div>
            {difficulty === 'peaceful' && (
              <div className="text-[11px] font-bold text-[#6ee7b7] mt-1">
                النمط المسالم: استكشف المنزل وحل الألغاز دون الجدة أو الفخاخ (للتدريب ولا يحتسب تختيمة).
              </div>
            )}
          </div>

          {/* Game Mode Selector */}
          <div>
            <div className="text-[11px] sm:text-xs font-bold text-[#bfb29b] mb-1.5">
              نمط اللعب (مودات الأوفلاين)
            </div>
            <div className="flex flex-wrap gap-1.5 sm:gap-2">
              {gameModes.map((m) => {
                const active = gameMode === m;
                return (
                  <button
                    key={m}
                    type="button"
                    data-testid={`mode-${m}`}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onSelectGameMode(m);
                    }}
                    className="px-3 sm:px-3.5 py-1.5 rounded border text-xs font-bold transition-colors duration-150 cursor-pointer"
                    style={{
                      backgroundColor: active
                        ? 'rgba(58, 40, 18, 0.94)'
                        : 'rgba(20, 16, 14, 0.85)',
                      borderColor: active
                        ? '#f4c44e'
                        : 'rgba(130, 108, 86, 0.35)',
                      color: active ? '#fef3c7' : '#cfc3ae',
                    }}
                  >
                    {GAME_MODE_CONFIGS[m].labelAr}
                  </button>
                );
              })}
            </div>
            <div className="text-[11px] font-semibold text-[#d9b87c] mt-1">
              {GAME_MODE_CONFIGS[gameMode].shortDescAr}
            </div>
          </div>

          {/* Primary Play + Shop + Online Co-op Actions */}
          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              data-start="true"
              onClick={(e) => {
                e.currentTarget.blur();
                onStart();
              }}
              className="px-7 sm:px-8 py-2.5 sm:py-3 rounded border text-base sm:text-lg font-extrabold tracking-wide transition-transform duration-150 active:scale-95 cursor-pointer shadow-[0_8px_24px_rgba(0,0,0,0.75)]"
              style={{
                backgroundColor: '#8a1c1c',
                borderColor: '#d4a24c',
                color: '#fdf6ea',
              }}
            >
              ابدأ الهروب
            </button>

            <button
              type="button"
              data-testid="open-shop-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenShop();
              }}
              className="px-4 sm:px-5 py-2.5 sm:py-3 rounded border text-xs sm:text-sm font-extrabold cursor-pointer flex items-center gap-2"
              style={{
                backgroundColor: 'rgba(28, 20, 16, 0.92)',
                borderColor:
                  profile.equippedHijab ||
                  profile.equippedSpeedPerk ||
                  profile.equippedBackpack ||
                  profile.equippedSkin !== 'classic'
                    ? '#4ade80'
                    : '#d4a24c',
                color: '#f7eedc',
              }}
            >
              <span>المتجر</span>
              <span className="text-[11px] font-black text-[#f4c44e]">
                قدرات وسكنات ({profile.winsBalance})
              </span>
            </button>

            <button
              type="button"
              data-testid="open-online-btn"
              disabled={!isOnline}
              title={!isOnline ? 'الأونلاين يتطلب اتصالاً بالإنترنت — اللعب الفردي يعمل محلياً' : undefined}
              onClick={(e) => {
                e.currentTarget.blur();
                if (!isOnline) return;
                onOpenOnline();
              }}
              className="px-4 sm:px-5 py-2.5 sm:py-3 rounded border text-xs sm:text-sm font-extrabold flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              style={{
                backgroundColor: 'rgba(20, 26, 36, 0.92)',
                borderColor: 'rgba(147, 197, 253, 0.55)',
                color: '#e0f2fe',
              }}
            >
              <span>{isOnline ? 'الأونلاين' : 'الأونلاين (يتطلب نت)'}</span>
            </button>
          </div>
        </div>

        {/* Bottom Safe Margin: Single flat borderless control-hint line */}
        <div className="text-center text-[11px] sm:text-xs md:text-sm font-semibold text-[#c7baa3] shrink-0">
          طريقان للهروب: الباب الرئيسي أو سيارة الكراج · اجمع التختيمات لفتح القدرات والسكنات واللعب أونلاين بالمايك
        </div>
      </div>
    </div>
  );
}
