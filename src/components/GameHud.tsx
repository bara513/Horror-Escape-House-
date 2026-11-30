import { useState } from 'react';
import {
  DIFFICULTY_CONFIGS,
  GAME_MODE_CONFIGS,
  ITEM_CATALOG,
  QUICK_PING_META,
} from '../game/houseLayout';
import type { EscapeRouteId, HudSnapshot, QuickPingId } from '../game/types';
import type { VoiceStateSnapshot } from '../services/voiceChat';
import { ItemSvgIcon, LockSocketIcon } from './ItemIcons';
import { MobileControls } from './MobileControls';

interface GameHudProps {
  hud: HudSnapshot;
  isMuted: boolean;
  showMobileControls: boolean;
  onlineRoomCode?: string | null;
  onlinePeerCount?: number;
  isRoomHost?: boolean;
  roomMicEnabled?: boolean;
  voiceState?: VoiceStateSnapshot;
  remotePingAlert?: { senderName: string; labelAr: string; colorHex: string } | null;
  onToggleMobileControls: () => void;
  onToggleMute: () => void;
  onToggleRoomMic?: () => void;
  onToggleLocalMicMute?: () => void;
  onQuickPing?: (pingId: QuickPingId) => void;
  onSelectRoute?: (route: EscapeRouteId) => void;
  onPause: () => void;
  onRestart: () => void;
  onVirtualMove: (fwd: number, right: number) => void;
  onTouchAction: (code: string) => void;
  onCloseLore: () => void;
  onSkipCutscene: () => void;
}

function formatTimer(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

function getDay5StoryCaption(progress: number): string {
  if (progress < 0.34) {
    return 'اليوم الخامس... سحبتك الجدة إلى غرفة التحقيق في أعماق الطابق السفلي...';
  }
  if (progress < 0.74) {
    return '«لم يعد هناك مهرب بعد الآن... ستنضم إلى بقية من دخلوا هذا المنزل للأبد!»';
  }
  return 'انتهت محاولاتك الخمس... الضربة القاضية!';
}

function CarStepChip({ label, done }: { label: string; done: boolean }) {
  return (
    <div
      className="px-1.5 sm:px-2 py-1 rounded border text-[10px] font-extrabold leading-none flex items-center gap-1"
      style={{
        backgroundColor: done ? 'rgba(18, 42, 26, 0.85)' : 'rgba(20, 16, 14, 0.85)',
        borderColor: done ? 'rgba(74, 222, 128, 0.6)' : 'rgba(130, 108, 86, 0.4)',
        color: done ? '#86efac' : '#e7decb',
      }}
    >
      <span>{done ? '✓' : '○'}</span>
      <span>{label}</span>
    </div>
  );
}

const PING_BUTTON_ORDER: QuickPingId[] = [
  'granny_here',
  'found_key',
  'need_help',
  'rescue_me',
];

export function GameHud({
  hud,
  isMuted,
  showMobileControls,
  onlineRoomCode,
  onlinePeerCount = 1,
  isRoomHost = false,
  roomMicEnabled = false,
  voiceState,
  remotePingAlert,
  onToggleMobileControls,
  onToggleMute,
  onToggleRoomMic,
  onToggleLocalMicMute,
  onQuickPing,
  onSelectRoute,
  onPause,
  onRestart,
  onVirtualMove,
  onTouchAction,
  onCloseLore,
  onSkipCutscene,
}: GameHudProps) {
  const [missionsOpen, setMissionsOpen] = useState(false);

  const inDanger =
    hud.difficulty !== 'peaceful' &&
    (hud.grannyAlertState === 'chase' || hud.grannyAlertState === 'attack_windup');
  const completedMissions = hud.missionChecklist.filter((m) => m.completed).length;
  const inCinematicOverlay =
    hud.jumpscareActive || hud.day5CutsceneActive || hud.dayTransitionActive;

  const floorLabel =
    hud.playerFloor === -1
      ? 'السفلي'
      : hud.playerFloor === 2
        ? 'الثاني'
        : 'الأرضي';

  return (
    <div className="fixed inset-0 z-10 pointer-events-none select-none">
      {/* Peripheral Chase Danger Vignette */}
      {inDanger && !inCinematicOverlay && (
        <div
          className="fixed inset-0 pointer-events-none danger-vignette"
          style={{
            boxShadow: 'inset 0 0 110px 28px rgba(155, 16, 16, 0.85)',
          }}
        />
      )}

      {/* 3D Jumpscare Crimson Edge Frame */}
      {hud.jumpscareActive && (
        <div
          data-testid="hud-jumpscare-fx"
          className="fixed inset-0 pointer-events-none z-20"
          style={{
            boxShadow: 'inset 0 0 150px 55px rgba(190, 0, 0, 0.94)',
          }}
        />
      )}

      {/* Trapped in Bear Trap Warning */}
      {hud.trapped && !inCinematicOverlay && (
        <div
          className="fixed inset-0 pointer-events-none"
          style={{
            boxShadow: 'inset 0 0 90px 18px rgba(185, 72, 16, 0.7)',
          }}
        />
      )}

      {/* Caged Prisoner Bars Border Vignette */}
      {hud.isCaged && !inCinematicOverlay && (
        <div
          data-testid="hud-caged-bars"
          className="fixed inset-0 pointer-events-none"
          style={{
            background:
              'repeating-linear-gradient(90deg, rgba(12,10,9,0.52) 0px, rgba(12,10,9,0.52) 10px, transparent 10px, transparent 96px)',
            boxShadow: 'inset 0 0 120px 24px rgba(194, 65, 12, 0.65)',
          }}
        />
      )}

      {/* Standard Gameplay HUD */}
      {!hud.jumpscareActive && !hud.day5CutsceneActive && (
        <>
          {/* Top Perimeter Clusters + Flow-Positioned Banner */}
          <div className="flex flex-col p-2 sm:p-4 md:p-5 gap-1.5">
            <div className="flex items-start justify-between gap-2">
              {/* Top-Right (RTL Start): Day, Timer, Current Floor & Route Progress */}
              <div className="flex flex-col gap-1 sm:gap-1.5 min-w-0 shrink">
                <div
                  className="flex items-center gap-1.5 sm:gap-3 px-2 sm:px-3.5 py-1 sm:py-1.5 rounded border w-fit"
                  style={{
                    backgroundColor: 'rgba(15, 12, 10, 0.84)',
                    borderColor: 'rgba(130, 108, 86, 0.42)',
                  }}
                >
                  <div className="whitespace-nowrap">
                    <div className="text-[9px] sm:text-[10px] font-bold text-[#a99880] leading-none">
                      اليوم
                    </div>
                    <div
                      className="text-xs sm:text-lg md:text-xl font-black tabular-nums leading-tight text-[#f3e9d6] whitespace-nowrap"
                      data-testid="hud-day"
                      dir="ltr"
                    >
                      {hud.day} / {hud.maxDays}
                    </div>
                  </div>
                  <div className="w-px h-5 sm:h-6 bg-[#463a2e] shrink-0" />
                  <div className="whitespace-nowrap">
                    <div className="text-[9px] sm:text-[10px] font-bold text-[#a99880] leading-none">
                      الوقت
                    </div>
                    <div className="text-xs sm:text-base md:text-lg font-extrabold tabular-nums leading-tight text-[#d9b87c] whitespace-nowrap">
                      {formatTimer(hud.elapsedSeconds)}
                    </div>
                  </div>
                  <div className="w-px h-5 sm:h-6 bg-[#463a2e] shrink-0" />
                  <div className="whitespace-nowrap">
                    <div className="text-[9px] sm:text-[10px] font-bold text-[#a99880] leading-none">
                      الطابق
                    </div>
                    <div
                      className="text-[11px] sm:text-sm md:text-base font-black leading-tight text-[#e5c17b] whitespace-nowrap"
                      data-testid="hud-floor"
                    >
                      {floorLabel}
                    </div>
                  </div>
                </div>

                {/* Escape Route Selector Pill (Main Door vs Garage Sedan) */}
                <div className="flex items-center gap-1 pointer-events-auto flex-wrap">
                  <button
                    type="button"
                    tabIndex={-1}
                    data-testid="route-btn-door"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onSelectRoute?.('door');
                    }}
                    className="px-2 py-0.5 rounded border text-[10px] sm:text-[11px] font-extrabold cursor-pointer"
                    style={{
                      backgroundColor:
                        hud.preferredRoute === 'door'
                          ? 'rgba(138, 28, 28, 0.92)'
                          : 'rgba(15, 12, 10, 0.8)',
                      borderColor:
                        hud.preferredRoute === 'door'
                          ? '#d4a24c'
                          : 'rgba(130, 108, 86, 0.35)',
                      color: hud.preferredRoute === 'door' ? '#fef3c7' : '#a99880',
                    }}
                  >
                    الباب الرئيسي
                  </button>
                  <button
                    type="button"
                    tabIndex={-1}
                    data-testid="route-btn-car"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onSelectRoute?.('car');
                    }}
                    className="px-2 py-0.5 rounded border text-[10px] sm:text-[11px] font-extrabold cursor-pointer"
                    style={{
                      backgroundColor:
                        hud.preferredRoute === 'car'
                          ? 'rgba(138, 28, 28, 0.92)'
                          : 'rgba(15, 12, 10, 0.8)',
                      borderColor:
                        hud.preferredRoute === 'car'
                          ? '#d4a24c'
                          : 'rgba(130, 108, 86, 0.35)',
                      color: hud.preferredRoute === 'car' ? '#fef3c7' : '#a99880',
                    }}
                  >
                    سيارة الكراج
                  </button>
                  {(hud.difficulty === 'peaceful' || hud.gameMode !== 'classic') && (
                    <span
                      data-testid="hud-mode-badge"
                      className="px-2 py-0.5 rounded border text-[10px] font-extrabold pointer-events-none"
                      style={{
                        backgroundColor:
                          hud.difficulty === 'peaceful'
                            ? 'rgba(16, 62, 42, 0.88)'
                            : 'rgba(38, 26, 14, 0.88)',
                        borderColor:
                          hud.difficulty === 'peaceful'
                            ? '#34d399'
                            : '#f4c44e',
                        color: hud.difficulty === 'peaceful' ? '#a7f3d0' : '#fde68a',
                      }}
                    >
                      {DIFFICULTY_CONFIGS[hud.difficulty].labelAr}
                      {hud.gameMode !== 'classic'
                        ? ` · ${GAME_MODE_CONFIGS[hud.gameMode].labelAr}`
                        : ''}
                    </span>
                  )}
                </div>

                {/* Active Route Progress Sockets */}
                {hud.preferredRoute === 'door' ? (
                  <div className="flex items-center gap-1 sm:gap-1.5 flex-wrap">
                    <LockSocketIcon lockId="plank" locked={hud.locks.plank} />
                    <LockSocketIcon lockId="wire" locked={hud.locks.wire} />
                    <LockSocketIcon lockId="padlock" locked={hud.locks.padlock} />
                    <LockSocketIcon lockId="master" locked={hud.locks.master} />
                  </div>
                ) : (
                  <div className="flex items-center gap-1 sm:gap-1.5 flex-wrap">
                    <CarStepChip label="بطارية" done={hud.car.batteryInstalled} />
                    <CarStepChip label="بنزين" done={hud.car.fueled} />
                    <CarStepChip label="مفتاح" done={hud.car.keyInserted} />
                    <CarStepChip label="البوابة" done={hud.car.garageDoorOpen} />
                  </div>
                )}
              </div>

              {/* Top-Left (RTL End): Missions Toggle + Compact Utility Square Buttons */}
              <div className="flex flex-col items-end gap-1.5 pointer-events-auto shrink-0">
                <div className="flex items-center gap-1 sm:gap-1.5">
                  <button
                    type="button"
                    tabIndex={-1}
                    data-testid="hud-missions-btn"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      setMissionsOpen((prev) => !prev);
                    }}
                    className="h-7 sm:h-9 md:h-10 px-2 sm:px-3 rounded border flex items-center gap-1 text-[10px] sm:text-xs font-extrabold cursor-pointer transition-colors whitespace-nowrap"
                    style={{
                      backgroundColor: missionsOpen
                        ? 'rgba(138, 28, 28, 0.92)'
                        : 'rgba(15, 12, 10, 0.86)',
                      borderColor: missionsOpen
                        ? '#d4a24c'
                        : 'rgba(212, 162, 76, 0.45)',
                      color: '#f3e9d6',
                    }}
                  >
                    <span>المهام</span>
                    <span className="tabular-nums text-[#e5c17b]" dir="ltr">
                      {completedMissions}/{hud.missionChecklist.length || 7}
                    </span>
                  </button>

                  <button
                    type="button"
                    tabIndex={-1}
                    aria-label={showMobileControls ? 'إخفاء أزرار الجوال' : 'إظهار أزرار الجوال'}
                    title="أزرار الجوال"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onToggleMobileControls();
                    }}
                    className="w-7 h-7 sm:w-9 sm:h-9 md:w-10 md:h-10 rounded border flex items-center justify-center cursor-pointer transition-colors"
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
                    <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 sm:w-4 sm:h-4 md:w-5 md:h-5" fill="none" stroke="currentColor" strokeWidth="2">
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
                    className="w-7 h-7 sm:w-9 sm:h-9 md:w-10 md:h-10 rounded border flex items-center justify-center cursor-pointer transition-colors"
                    style={{
                      backgroundColor: 'rgba(15, 12, 10, 0.84)',
                      borderColor: 'rgba(130, 108, 86, 0.42)',
                      color: isMuted ? '#ef4444' : '#e7decb',
                    }}
                  >
                    <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 sm:w-4 sm:h-4 md:w-5 md:h-5" fill="none" stroke="currentColor" strokeWidth="2">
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
                    className="w-7 h-7 sm:w-9 sm:h-9 md:w-10 md:h-10 rounded border flex items-center justify-center cursor-pointer transition-colors"
                    style={{
                      backgroundColor: 'rgba(15, 12, 10, 0.84)',
                      borderColor: 'rgba(130, 108, 86, 0.42)',
                      color: '#e7decb',
                    }}
                  >
                    <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 sm:w-4 sm:h-4 md:w-5 md:h-5" fill="currentColor">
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
                    className="w-7 h-7 sm:w-9 sm:h-9 md:w-10 md:h-10 rounded border flex items-center justify-center cursor-pointer transition-colors"
                    style={{
                      backgroundColor: 'rgba(15, 12, 10, 0.84)',
                      borderColor: 'rgba(130, 108, 86, 0.42)',
                      color: '#e7decb',
                    }}
                  >
                    <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 sm:w-4 sm:h-4 md:w-5 md:h-5" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M3 12a9 9 0 1 0 3-6.7L3 8" strokeLinecap="round" strokeLinejoin="round" />
                      <path d="M3 3v5h5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </button>
                </div>

                {/* Online Room Status + Host & Player Voice Mic Controls */}
                {onlineRoomCode && (
                  <div className="flex flex-col items-end gap-1">
                    <div
                      className="px-2.5 py-0.5 sm:py-1 rounded border text-[10px] sm:text-[11px] font-extrabold"
                      style={{
                        backgroundColor: 'rgba(18, 28, 42, 0.9)',
                        borderColor: 'rgba(147, 197, 253, 0.5)',
                        color: '#bae6fd',
                      }}
                    >
                      أونلاين ({onlineRoomCode}) · {onlinePeerCount} لاعبين
                    </div>

                    <div className="flex items-center gap-1 flex-wrap justify-end">
                      {roomMicEnabled ? (
                        <button
                          type="button"
                          tabIndex={-1}
                          data-testid="hud-local-mic-btn"
                          onClick={(e) => {
                            e.currentTarget.blur();
                            onToggleLocalMicMute?.();
                          }}
                          className="px-2 py-0.5 rounded border text-[10px] font-extrabold cursor-pointer"
                          style={{
                            backgroundColor: voiceState?.micMutedByUser
                              ? 'rgba(60, 20, 20, 0.9)'
                              : 'rgba(16, 52, 32, 0.92)',
                            borderColor: voiceState?.micMutedByUser ? '#f87171' : '#4ade80',
                            color: '#fdf6ea',
                          }}
                        >
                          {voiceState?.micMutedByUser ? 'مايكك: مكتوم' : 'مايكك: مفتوح'}
                        </button>
                      ) : (
                        <span
                          className="px-2 py-0.5 rounded border text-[10px] font-bold"
                          style={{
                            backgroundColor: 'rgba(28, 18, 16, 0.85)',
                            borderColor: 'rgba(185, 28, 28, 0.45)',
                            color: '#fca5a5',
                          }}
                        >
                          المايك ملغي من المضيف
                        </span>
                      )}

                      {isRoomHost && onToggleRoomMic && (
                        <button
                          type="button"
                          tabIndex={-1}
                          data-testid="hud-host-mic-btn"
                          onClick={(e) => {
                            e.currentTarget.blur();
                            onToggleRoomMic();
                          }}
                          className="px-2 py-0.5 rounded border text-[10px] font-extrabold cursor-pointer"
                          style={{
                            backgroundColor: roomMicEnabled
                              ? 'rgba(127, 29, 29, 0.92)'
                              : 'rgba(22, 101, 52, 0.92)',
                            borderColor: '#d4a24c',
                            color: '#fdf6ea',
                          }}
                        >
                          {roomMicEnabled ? 'إلغاء مايك الروم' : 'تفعيل مايك الروم'}
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {hud.grannyStunSeconds > 0 && (
                  <div
                    className="px-2.5 py-0.5 sm:py-1 rounded border text-[10px] sm:text-[11px] font-extrabold tabular-nums"
                    style={{
                      backgroundColor: 'rgba(16, 48, 28, 0.92)',
                      borderColor: '#4ade80',
                      color: '#bbf7d0',
                    }}
                  >
                    الجدة غائبة عن الوعي: {hud.grannyStunSeconds}ث
                  </div>
                )}

                {(hud.missions.easterPortrait ||
                  hud.missions.easterBellCount > 0 ||
                  hud.missions.easterCompleted) && (
                  <div
                    data-testid="hud-easter-badge"
                    className="px-2.5 py-0.5 sm:py-1 rounded border text-[10px] sm:text-[11px] font-extrabold"
                    style={{
                      backgroundColor: hud.missions.easterCompleted
                        ? 'rgba(54, 18, 66, 0.92)'
                        : 'rgba(32, 18, 38, 0.9)',
                      borderColor: hud.missions.easterCompleted ? '#f4c44e' : '#c084fc',
                      color: hud.missions.easterCompleted ? '#fef08a' : '#e9d5ff',
                    }}
                  >
                    {hud.missions.easterCompleted
                      ? '✓ اكتمل لغز المذبح الملعون الخفي'
                      : hud.missions.easterBellCount >= 3
                        ? 'السر الخفي: الصنم ظهر تحت الدرج!'
                        : hud.missions.easterBellCount > 0
                          ? `السر الخفي: الجرس (${hud.missions.easterBellCount}/3)`
                          : 'السر الخفي: انكشف نقش اللوحة!'}
                  </div>
                )}
              </div>
            </div>

            {/* Online Caged / Rescue / Ping Alerts */}
            {hud.isCaged && !inCinematicOverlay && (
              <div className="flex justify-center pointer-events-none">
                <div
                  data-testid="hud-caged-banner"
                  className="px-4 py-1.5 rounded border text-xs sm:text-sm font-black text-center"
                  style={{
                    backgroundColor: 'rgba(84, 18, 12, 0.94)',
                    borderColor: '#fb923c',
                    color: '#ffedd5',
                  }}
                >
                  أنت محتجز في زنزانة القبو! متبقي {hud.cagedRemaining}ث — اضغط [4] لطلب
                  النجدة من زملائك!
                </div>
              </div>
            )}

            {hud.isDowned && !inCinematicOverlay && (
              <div className="flex justify-center pointer-events-none">
                <div
                  className="px-4 py-1.5 rounded border text-xs sm:text-sm font-black text-center"
                  style={{
                    backgroundColor: 'rgba(30, 10, 10, 0.92)',
                    borderColor: '#ef4444',
                    color: '#fecaca',
                  }}
                >
                  نفد وقت الزنزانة — انتظر إنقاذ زملائك أو هروبهم لإنهاء الجولة
                </div>
              </div>
            )}

            {!hud.isCaged && hud.anyTeammateCaged && !inCinematicOverlay && (
              <div className="flex justify-center pointer-events-none">
                <div
                  className="px-4 py-1 rounded border text-xs font-black text-center"
                  style={{
                    backgroundColor: 'rgba(124, 45, 18, 0.92)',
                    borderColor: '#fdba74',
                    color: '#fff7ed',
                  }}
                >
                  زميلك محبوس في زنزانة القبو — انزل للقبو واضغط [E] لتحريره!
                </div>
              </div>
            )}

            {remotePingAlert && !inCinematicOverlay && (
              <div className="flex justify-center pointer-events-none">
                <div
                  className="px-3.5 py-1 rounded border text-xs font-extrabold"
                  style={{
                    backgroundColor: 'rgba(12, 14, 20, 0.92)',
                    borderColor: remotePingAlert.colorHex,
                    color: '#f8fafc',
                  }}
                >
                  {remotePingAlert.senderName}: {remotePingAlert.labelAr}
                </div>
              </div>
            )}

            {/* Flow-positioned Contextual Banner / Active Mission Hint */}
            {!hud.dayTransitionActive &&
              !hud.readingLore &&
              !missionsOpen &&
              !hud.isCaged &&
              (hud.bannerMessage || hud.activeMissionHintAr) && (
                <div className="flex justify-center lg:fixed lg:top-4 lg:left-1/2 lg:-translate-x-1/2 lg:max-w-md pointer-events-none">
                  <div
                    className="max-w-[94vw] lg:max-w-md px-3 py-1 rounded border text-[11px] sm:text-xs font-bold text-center truncate"
                    style={{
                      backgroundColor: hud.bannerMessage
                        ? 'rgba(28, 16, 13, 0.92)'
                        : 'rgba(15, 12, 10, 0.8)',
                      borderColor: hud.bannerMessage
                        ? 'rgba(212, 162, 76, 0.65)'
                        : 'rgba(130, 108, 86, 0.35)',
                      color: hud.bannerMessage ? '#fdf3dc' : '#d6c7ad',
                    }}
                  >
                    {hud.bannerMessage || hud.activeMissionHintAr}
                  </div>
                </div>
              )}
          </div>

          {/* Expandable Missions Checklist Drawer */}
          {missionsOpen && (
            <div
              data-testid="hud-missions-panel"
              className="fixed top-12 sm:top-16 left-2.5 sm:left-4 md:left-5 w-[calc(100vw-1.25rem)] max-w-xs max-h-[55dvh] overflow-y-auto rounded-lg border p-3 shadow-[0_14px_34px_rgba(0,0,0,0.92)] z-30 pointer-events-auto"
              style={{
                backgroundColor: 'rgba(18, 13, 11, 0.96)',
                borderColor: 'rgba(212, 162, 76, 0.58)',
              }}
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-black text-[#e5c17b]">
                  مهام الهروب والبدائل
                </span>
                <button
                  type="button"
                  onClick={() => setMissionsOpen(false)}
                  className="text-xs font-bold text-[#a99880] hover:text-[#f3e9d6] cursor-pointer px-1"
                >
                  إغلاق
                </button>
              </div>
              <ul className="flex flex-col gap-1.5">
                {hud.missionChecklist.map((step) => (
                  <li
                    key={step.id}
                    className="flex items-start gap-2 text-[11px] sm:text-xs font-bold leading-snug"
                    style={{
                      color: step.completed ? '#86efac' : '#e7decb',
                    }}
                  >
                    <span className="shrink-0 mt-0.5">
                      {step.completed ? '✓' : '○'}
                    </span>
                    <span className={step.completed ? 'line-through opacity-80' : ''}>
                      {step.titleAr}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Exact Center Reticle + Noise Ring + Pure Arabic Interact Prompt */}
          {!hud.dayTransitionActive && !hud.readingLore && (
            <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center pointer-events-none">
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
                  className="mt-2 px-3 py-1 rounded border text-xs sm:text-sm font-extrabold whitespace-nowrap max-w-[88vw] truncate"
                  style={{
                    backgroundColor: 'rgba(16, 12, 10, 0.92)',
                    borderColor: 'rgba(244, 196, 78, 0.72)',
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

          {/* Online Quick Pings + Dual-Slot Inventory & Posture Cluster */}
          {!hud.readingLore && (
            <div
              className={`fixed left-1/2 -translate-x-1/2 flex flex-col items-center gap-1.5 ${
                showMobileControls ? 'bottom-36 sm:bottom-4' : 'bottom-3 sm:bottom-4'
              }`}
            >
              {onlineRoomCode && onQuickPing && (
                <div className="flex items-center gap-1 pointer-events-auto flex-wrap justify-center">
                  {PING_BUTTON_ORDER.map((pid, idx) => {
                    const meta = QUICK_PING_META[pid];
                    return (
                      <button
                        key={pid}
                        type="button"
                        tabIndex={-1}
                        data-testid={`ping-btn-${pid}`}
                        onClick={(e) => {
                          e.currentTarget.blur();
                          onQuickPing(pid);
                        }}
                        className="px-2 py-0.5 rounded border text-[10px] font-extrabold cursor-pointer active:scale-95"
                        style={{
                          backgroundColor: 'rgba(14, 13, 16, 0.88)',
                          borderColor: meta.colorHex,
                          color: '#f8fafc',
                        }}
                      >
                        <span className="text-[#94a3b8] ml-1" dir="ltr">
                          [{idx + 1}]
                        </span>
                        {meta.shortAr}
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="flex items-center gap-2 pointer-events-auto">
                {!showMobileControls && (
                  <div
                    className="px-3 py-1.5 rounded border text-xs font-bold flex items-center gap-2 pointer-events-none"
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

                {/* Primary Held Item Slot */}
                <div
                  className="flex items-center gap-2 px-3 py-1 sm:py-1.5 rounded border min-w-[135px] sm:min-w-[160px]"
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
                      <ItemSvgIcon itemId={hud.heldItem} className="w-5 h-5 sm:w-7 sm:h-7 shrink-0" />
                      <div className="flex flex-col leading-tight">
                        <span className="text-[11px] sm:text-xs font-extrabold text-[#f7eedc]">
                          {ITEM_CATALOG[hud.heldItem].nameAr}
                        </span>
                        <span className="text-[9px] sm:text-[10px] font-semibold text-[#bba98e]">
                          {hud.heldItem === 'stun_bow'
                            ? hud.bowReady
                              ? 'جاهز للإطلاق'
                              : `تلقيم (${Math.ceil(hud.bowCooldown)}ث)`
                            : 'في اليد'}
                        </span>
                      </div>
                    </>
                  ) : (
                    <span className="text-[11px] sm:text-xs font-bold text-[#8d7c68] mx-auto py-0.5">
                      اليد فارغة
                    </span>
                  )}
                </div>

                {/* Secondary Backpack Slot (when Dual-Slot Perk active) */}
                {hud.extraSlotEnabled && (
                  <button
                    type="button"
                    tabIndex={-1}
                    data-testid="hud-secondary-slot"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onTouchAction('KeyQ');
                    }}
                    className="flex items-center gap-1.5 px-2.5 py-1.5 sm:py-2 rounded border cursor-pointer whitespace-nowrap shrink-0"
                    style={{
                      backgroundColor: 'rgba(20, 16, 13, 0.88)',
                      borderColor: hud.secondaryItem
                        ? 'rgba(147, 197, 253, 0.6)'
                        : 'rgba(130, 108, 86, 0.35)',
                    }}
                    title="تبديل الأداة [Q]"
                  >
                    {hud.secondaryItem ? (
                      <>
                        <ItemSvgIcon itemId={hud.secondaryItem} className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
                        <span className="text-[10px] font-extrabold text-[#bae6fd] whitespace-nowrap">
                          [Q] {ITEM_CATALOG[hud.secondaryItem].nameAr}
                        </span>
                      </>
                    ) : (
                      <span className="text-[10px] font-bold text-[#94a3b8] whitespace-nowrap">
                        الحقيبة [Q]
                      </span>
                    )}
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Dedicated Mobile Dual-Thumb Controls */}
          {showMobileControls && !hud.dayTransitionActive && !hud.readingLore && (
            <MobileControls
              interactPrompt={hud.interactPrompt}
              heldItem={hud.heldItem}
              secondaryItem={hud.secondaryItem}
              extraSlotEnabled={hud.extraSlotEnabled}
              bowReady={hud.bowReady}
              bowCooldown={hud.bowCooldown}
              isCrouching={hud.isCrouching}
              isHidden={hud.isHidden}
              flashlightOn={hud.flashlightOn}
              onVirtualMove={onVirtualMove}
              onAction={onTouchAction}
            />
          )}
        </>
      )}

      {/* Easter Egg Secret Lore Sheet Modal */}
      {hud.readingLore && (
        <div
          data-testid="hud-lore-modal"
          className="fixed inset-0 z-30 flex items-center justify-center p-4 pointer-events-auto"
          style={{ backgroundColor: 'rgba(6, 5, 4, 0.82)' }}
        >
          <div
            className="w-full max-w-md max-h-[88dvh] overflow-y-auto rounded-lg border-2 p-5 sm:p-7 shadow-[0_24px_64px_rgba(0,0,0,0.95)]"
            style={{
              backgroundColor: '#241b13',
              borderColor: '#b48a4e',
              color: '#efe2c7',
            }}
          >
            <div className="text-xs font-extrabold tracking-wide text-[#d4a24c] mb-1">
              مذكرة سرية منسية — أرشيف القبو
            </div>
            <h3 className="font-display-horror text-2xl sm:text-3xl font-bold text-[#f7eedc] mb-3">
              حقيقة بيت الجدة
            </h3>
            <div className="flex flex-col gap-2.5 text-xs sm:text-sm font-medium leading-relaxed text-[#dfd0b4] mb-5">
              <p>
                «منذ سنين طويلة، أغلقَت الجدة هذا القبو السفلي وأخفت داخله مفاتيح الهروب
                بعد أن فقدت صوابها عقب اختفاء حفيدتها.»
              </p>
              <p>
                «كل ضحية تدخل المنزل تُمنَح خمسة أيام فقط لمحاولة الفرار — إما بكسر
                أقفال الباب الرئيسي أو بتشغيل سيارتها القديمة داخل الكراج الشرقي!»
              </p>
              <p className="text-[#fca5a5] font-bold">
                «إن أدركك اليوم الخامس... فستسحبك إلى غرفة التحقيق هذه تحت الأرض ولن
                يخرج لك صوت بعده.»
              </p>
            </div>
            <button
              type="button"
              data-testid="hud-lore-close"
              onClick={onCloseLore}
              className="w-full py-2.5 rounded border text-sm font-extrabold cursor-pointer"
              style={{
                backgroundColor: '#7c2d12',
                borderColor: '#d4a24c',
                color: '#fdf6ea',
              }}
            >
              إغلاق الورقة والعودة للهروب
            </button>
          </div>
        </div>
      )}

      {/* Day 5 Basement Story & Execution Cutscene Overlay */}
      {hud.day5CutsceneActive && (
        <div
          data-testid="hud-day5-cutscene"
          className="fixed inset-0 z-30 flex flex-col justify-between p-4 sm:p-6 pointer-events-none"
          style={{
            boxShadow: 'inset 0 0 130px 40px rgba(0, 0, 0, 0.92)',
          }}
        >
          <div className="flex justify-end pointer-events-auto">
            <button
              type="button"
              data-testid="hud-cutscene-skip"
              onClick={onSkipCutscene}
              className="px-3.5 py-1.5 rounded border text-xs font-extrabold cursor-pointer"
              style={{
                backgroundColor: 'rgba(18, 12, 10, 0.88)',
                borderColor: 'rgba(212, 162, 76, 0.55)',
                color: '#e7decb',
              }}
            >
              تخطي المشهد
            </button>
          </div>

          <div
            className="mx-auto mb-4 sm:mb-8 max-w-xl w-full px-4 py-3 rounded-lg border text-center"
            style={{
              backgroundColor: 'rgba(14, 6, 6, 0.9)',
              borderColor: 'rgba(185, 28, 28, 0.75)',
            }}
          >
            <div className="font-display-horror text-xl sm:text-2xl md:text-3xl font-bold text-[#fca5a5] leading-snug">
              {getDay5StoryCaption(hud.day5CutsceneProgress)}
            </div>
          </div>
        </div>
      )}

      {/* Day Transition Overlay when caught on Days 1-4 */}
      {hud.dayTransitionActive && (
        <div
          className="fixed inset-0 z-30 flex items-center justify-center pointer-events-auto"
          style={{ backgroundColor: 'rgba(8, 3, 3, 0.92)' }}
        >
          <div className="text-center px-6">
            <div className="font-display-horror text-3xl sm:text-4xl md:text-5xl font-bold text-[#dc2626] mb-3">
              {hud.dayTransitionMessage}
            </div>
            <div className="text-xs sm:text-sm font-bold text-[#c7baa3]">
              أقفال الباب والمهام التي أنجزتها ستبقى مفتوحة...
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
