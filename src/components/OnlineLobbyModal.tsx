import { useEffect, useState } from 'react';
import {
  CAGE_TIMER_SECONDS,
  DIFFICULTY_CONFIGS,
  GAME_MODE_CONFIGS,
  ONE_DAY_CAGE_TIMER_SECONDS,
} from '../game/houseLayout';
import type { OnlinePeerPose } from '../game/sceneManager';
import type { Difficulty, GameModeId, PlayerSkinId } from '../game/types';
import type { OnlineRoomRecord, PlayerCloudProfile } from '../services/gameCloud';
import { subscribeWaitingRooms } from '../services/gameCloud';
import type { VoiceStateSnapshot } from '../services/voiceChat';

const SKIN_LABELS_AR: Record<PlayerSkinId, string> = {
  classic: 'كلاسيكي',
  crimson: 'الصياد القرمزي',
  hazmat: 'باحث القبو',
  shadow: 'شبح الليل',
};

interface OnlineLobbyModalProps {
  profile: PlayerCloudProfile;
  difficulty: Difficulty;
  gameMode: GameModeId;
  activeRoom: OnlineRoomRecord | null;
  roomPeers: OnlinePeerPose[];
  voiceState: VoiceStateSnapshot;
  onClose: () => void;
  onGoogleLogin: () => Promise<void>;
  onCreateRoom: (diff: Difficulty, micEnabled: boolean, gameMode: GameModeId) => Promise<void>;
  onJoinRoom: (code: string) => Promise<void>;
  onToggleRoomMic: (enabled: boolean) => Promise<void>;
  onStartRoomGame: () => Promise<void>;
  onLeaveRoom: () => Promise<void>;
}

export function OnlineLobbyModal({
  profile,
  difficulty,
  gameMode,
  activeRoom,
  roomPeers,
  voiceState,
  onClose,
  onGoogleLogin,
  onCreateRoom,
  onJoinRoom,
  onToggleRoomMic,
  onStartRoomGame,
  onLeaveRoom,
}: OnlineLobbyModalProps) {
  const [selectedDiff, setSelectedDiff] = useState<Difficulty>(difficulty);
  const [selectedMode, setSelectedMode] = useState<GameModeId>(gameMode);
  const [createMicEnabled, setCreateMicEnabled] = useState(true);
  const [joinCode, setJoinCode] = useState('');
  const [waitingRooms, setWaitingRooms] = useState<OnlineRoomRecord[]>([]);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const isGoogleUser = profile.mode === 'google';

  useEffect(() => {
    if (!isGoogleUser || activeRoom) return;
    const unsub = subscribeWaitingRooms((rooms) => {
      setWaitingRooms(rooms);
    });
    return () => unsub();
  }, [isGoogleUser, activeRoom]);

  const handleAction = async (fn: () => Promise<void>) => {
    setErrorMsg(null);
    setBusy(true);
    try {
      await fn();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'حدث خطأ أثناء الاتصال بالخادم.',
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      data-testid="online-lobby-modal"
      className="fixed inset-0 z-40 flex items-center justify-center p-4 pointer-events-auto"
      style={{ backgroundColor: 'rgba(6, 7, 10, 0.86)' }}
    >
      <div
        className="w-full max-w-lg max-h-[90dvh] overflow-y-auto rounded-lg border p-5 sm:p-6 shadow-[0_24px_64px_rgba(0,0,0,0.95)]"
        style={{
          backgroundColor: '#16110e',
          borderColor: 'rgba(212, 162, 76, 0.55)',
          color: '#f3e9d6',
        }}
      >
        <div className="flex items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="font-display-horror text-2xl sm:text-3xl font-bold text-[#f3e9d6]">
              اللعب الجماعي أونلاين
            </h2>
            <p className="text-xs font-semibold text-[#bba98e]">
              تعاونوا للهروب، حرّروا المحبوسين في القبو، وتواصلوا بالمايك أو الإشارات
            </p>
          </div>
          <button
            type="button"
            data-testid="online-close-btn"
            onClick={activeRoom ? () => handleAction(onLeaveRoom) : onClose}
            className="px-3 py-1.5 rounded border text-xs font-bold cursor-pointer"
            style={{
              backgroundColor: '#241c17',
              borderColor: 'rgba(130, 108, 86, 0.45)',
              color: '#e7decb',
            }}
          >
            {activeRoom ? 'مغادرة' : 'إغلاق'}
          </button>
        </div>

        {errorMsg && (
          <div className="mb-3 text-xs font-bold text-[#fca5a5] bg-[#3b1212] border border-[#b91c1c] rounded px-3 py-2">
            {errorMsg}
          </div>
        )}

        {!isGoogleUser ? (
          <div
            className="rounded-lg border p-5 text-center flex flex-col items-center gap-3"
            style={{
              backgroundColor: '#1d1512',
              borderColor: 'rgba(212, 162, 76, 0.4)',
            }}
          >
            <div className="text-base font-extrabold text-[#f7eedc]">
              يلزم تسجيل الدخول بحساب جوجل للعب أونلاين
            </div>
            <p className="text-xs font-medium text-[#c7baa3] leading-relaxed max-w-sm">
              أنت تلعب حالياً بدون حساب (وضع الضيف). سجّل الدخول بجوجل لإنشاء غرف
              جماعية، تفعيل المايك الصوتي مع أصدقائك، والظهور بسكناتك الخاصة.
            </p>
            <button
              type="button"
              data-testid="online-google-login-btn"
              disabled={busy}
              onClick={() => handleAction(onGoogleLogin)}
              className="px-5 py-2.5 rounded border text-sm font-extrabold cursor-pointer flex items-center gap-2"
              style={{
                backgroundColor: '#8a1c1c',
                borderColor: '#d4a24c',
                color: '#fdf6ea',
              }}
            >
              <span>{busy ? 'جاري تسجيل الدخول...' : 'تسجيل الدخول بجوجل الآن'}</span>
            </button>
          </div>
        ) : activeRoom ? (
          <div className="flex flex-col gap-3.5">
            <div
              className="rounded-lg border p-4 flex items-center justify-between"
              style={{
                backgroundColor: '#1f1814',
                borderColor: 'rgba(212, 162, 76, 0.5)',
              }}
            >
              <div>
                <div className="text-xs font-bold text-[#bba98e]">كود الغرفة</div>
                <div
                  data-testid="online-room-code"
                  className="text-2xl font-black tracking-widest text-[#f4c44e]"
                  dir="ltr"
                >
                  {activeRoom.roomCode}
                </div>
              </div>
              <div className="text-left">
                <div className="text-xs font-bold text-[#bba98e]">الصعوبة والنمط</div>
                <div className="text-sm font-extrabold text-[#f3e9d6]">
                  {DIFFICULTY_CONFIGS[activeRoom.difficulty].labelAr} ·{' '}
                  {GAME_MODE_CONFIGS[activeRoom.gameMode ?? 'classic'].labelAr}
                </div>
              </div>
            </div>

            {/* Voice Mic Room Status + Host Live Toggle */}
            <div
              className="rounded-lg border px-3.5 py-2.5 flex items-center justify-between gap-2"
              style={{
                backgroundColor: activeRoom.micEnabled ? '#13221a' : '#211614',
                borderColor: activeRoom.micEnabled
                  ? 'rgba(74, 222, 128, 0.45)'
                  : 'rgba(248, 113, 113, 0.35)',
              }}
            >
              <div className="min-w-0">
                <div className="text-xs font-extrabold text-[#f3e9d6]">
                  {activeRoom.micEnabled
                    ? 'المايك الصوتي المباشر: مُفعّل للغرفة'
                    : 'المايك الصوتي المباشر: ملغي من صاحب الروم'}
                </div>
                {voiceState.errorAr && (
                  <div className="text-[11px] font-semibold text-[#fca5a5] mt-0.5">
                    {voiceState.errorAr}
                  </div>
                )}
              </div>

              {activeRoom.hostUid === profile.uid && (
                <button
                  type="button"
                  data-testid="lobby-host-mic-btn"
                  disabled={busy}
                  onClick={() =>
                    handleAction(() => onToggleRoomMic(!activeRoom.micEnabled))
                  }
                  className="px-3 py-1.5 rounded border text-xs font-extrabold cursor-pointer shrink-0"
                  style={{
                    backgroundColor: activeRoom.micEnabled ? '#7f1d1d' : '#166534',
                    borderColor: '#d4a24c',
                    color: '#fdf6ea',
                  }}
                >
                  {activeRoom.micEnabled ? 'إلغاء المايك' : 'تفعيل المايك'}
                </button>
              )}
            </div>

            <div
              className="rounded-lg border p-3.5"
              style={{
                backgroundColor: '#1b1411',
                borderColor: 'rgba(130, 108, 86, 0.35)',
              }}
            >
              <div className="text-xs font-bold text-[#e5c17b] mb-2">
                اللاعبون المتصلون ({roomPeers.length}/{activeRoom.maxPlayers})
              </div>
              <ul className="flex flex-col gap-1.5">
                {roomPeers.map((peer) => (
                  <li
                    key={peer.uid}
                    className="flex items-center justify-between px-3 py-1.5 rounded bg-[#261d18] text-xs font-bold"
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-[#f3e9d6]">{peer.displayName}</span>
                      <span className="px-1.5 py-0.5 rounded bg-[#16110e] text-[10px] text-[#bba98e]">
                        {SKIN_LABELS_AR[peer.skinId ?? 'classic']}
                      </span>
                    </div>
                    <span className="text-[#d4a24c]">
                      {peer.uid === activeRoom.hostUid ? 'صاحب الروم' : 'شريك هروب'}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="text-[11px] font-semibold text-[#c7baa3] bg-[#1a1410] border border-[#3d3126] rounded px-3 py-2 leading-relaxed">
              قواعد الأونلاين:{' '}
              {activeRoom.difficulty === 'peaceful'
                ? 'النمط المسالم — استكشاف وتعاون حر دون الجدة (لا يمنح تختيمة).'
                : `إذا أمسكت الجدة بأحدكم يُحبس في زنزانة القبو ${
                    (activeRoom.gameMode ?? 'classic') === 'one_day'
                      ? ONE_DAY_CAGE_TIMER_SECONDS
                      : CAGE_TIMER_SECONDS
                  } ثانية ليحرره زملاؤه بالضغط على [E].`}
              {' '}استخدم أزرار 1–4 لإرسال إشارات سريعة!
            </div>

            {activeRoom.hostUid === profile.uid ? (
              <button
                type="button"
                data-testid="online-start-match-btn"
                disabled={busy}
                onClick={() => handleAction(onStartRoomGame)}
                className="w-full py-3 rounded border text-base font-extrabold cursor-pointer"
                style={{
                  backgroundColor: '#8a1c1c',
                  borderColor: '#d4a24c',
                  color: '#fdf6ea',
                }}
              >
                {busy ? 'جاري البدء...' : 'ابدأ اللعب الجماعي الآن'}
              </button>
            ) : (
              <div className="text-center py-3 px-4 rounded border border-[#5c4935] bg-[#1e1714] text-xs sm:text-sm font-bold text-[#e5c17b]">
                في انتظار صاحب الروم ({activeRoom.hostName}) لبدء المباراة...
              </div>
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {/* Create New Room */}
            <div
              className="rounded-lg border p-3.5 flex flex-col gap-2.5"
              style={{
                backgroundColor: '#1d1612',
                borderColor: 'rgba(212, 162, 76, 0.4)',
              }}
            >
              <div className="text-xs font-extrabold text-[#e5c17b]">
                إنشاء غرفة جديدة (أنت صاحب الروم)
              </div>
              <div className="text-[11px] font-bold text-[#bba98e]">الصعوبة</div>
              <div className="flex flex-wrap gap-1.5">
                {(['peaceful', 'easy', 'normal', 'hard', 'nightmare'] as Difficulty[]).map((d) => (
                  <button
                    key={d}
                    type="button"
                    data-testid={`online-diff-${d}`}
                    onClick={() => setSelectedDiff(d)}
                    className="px-2.5 py-1 rounded border text-xs font-bold cursor-pointer"
                    style={{
                      backgroundColor:
                        selectedDiff === d
                          ? d === 'peaceful'
                            ? '#14532d'
                            : '#8a1c1c'
                          : '#241c17',
                      borderColor:
                        selectedDiff === d
                          ? d === 'peaceful'
                            ? '#34d399'
                            : '#d4a24c'
                          : 'rgba(130, 108, 86, 0.35)',
                      color: '#f3e9d6',
                    }}
                  >
                    {DIFFICULTY_CONFIGS[d].labelAr}
                  </button>
                ))}
              </div>

              <div className="text-[11px] font-bold text-[#bba98e]">مود اللعب</div>
              <div className="flex flex-wrap gap-1.5">
                {(['classic', 'blackout', 'turbo', 'one_day'] as GameModeId[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    data-testid={`online-mode-${m}`}
                    onClick={() => setSelectedMode(m)}
                    className="px-2.5 py-1 rounded border text-xs font-bold cursor-pointer"
                    style={{
                      backgroundColor:
                        selectedMode === m ? '#4a3114' : '#241c17',
                      borderColor:
                        selectedMode === m
                          ? '#f4c44e'
                          : 'rgba(130, 108, 86, 0.35)',
                      color: '#f3e9d6',
                    }}
                  >
                    {GAME_MODE_CONFIGS[m].labelAr}
                  </button>
                ))}
              </div>
              <div className="text-[10px] font-semibold text-[#d9b87c]">
                {GAME_MODE_CONFIGS[selectedMode].shortDescAr}
              </div>

              {/* Host Mic Preference before creating room */}
              <div
                className="flex items-center justify-between gap-2 px-3 py-2 rounded border"
                style={{
                  backgroundColor: '#16110e',
                  borderColor: createMicEnabled
                    ? 'rgba(74, 222, 128, 0.45)'
                    : 'rgba(130, 108, 86, 0.35)',
                }}
              >
                <span className="text-xs font-bold text-[#e7decb]">
                  السماح بالمايك الصوتي داخل الغرفة
                </span>
                <button
                  type="button"
                  data-testid="create-room-mic-toggle"
                  onClick={() => setCreateMicEnabled((prev) => !prev)}
                  className="px-3 py-1 rounded border text-[11px] font-extrabold cursor-pointer"
                  style={{
                    backgroundColor: createMicEnabled ? '#166534' : '#3a231c',
                    borderColor: createMicEnabled ? '#4ade80' : '#b91c1c',
                    color: '#fdf6ea',
                  }}
                >
                  {createMicEnabled ? 'مايك مُفعّل ✓' : 'مايك ملغي ✕'}
                </button>
              </div>

              <button
                type="button"
                data-testid="online-create-room-btn"
                disabled={busy}
                onClick={() =>
                  handleAction(() => onCreateRoom(selectedDiff, createMicEnabled, selectedMode))
                }
                className="w-full py-2.5 rounded border text-sm font-extrabold cursor-pointer"
                style={{
                  backgroundColor: '#8a1c1c',
                  borderColor: '#d4a24c',
                  color: '#fdf6ea',
                }}
              >
                {busy ? 'جاري الإنشاء...' : 'إنشاء غرفة أونلاين'}
              </button>
            </div>

            {/* Join by Code */}
            <div
              className="rounded-lg border p-3.5 flex flex-col gap-2"
              style={{
                backgroundColor: '#1b1411',
                borderColor: 'rgba(130, 108, 86, 0.38)',
              }}
            >
              <div className="text-xs font-extrabold text-[#d9c9b2]">
                الانضمام بكود الغرفة
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  placeholder="مثال: G7X4KP"
                  maxLength={12}
                  dir="ltr"
                  className="flex-1 px-3 py-2 rounded border bg-[#110d0b] border-[#5c4935] text-sm font-bold text-[#f3e9d6] outline-none"
                />
                <button
                  type="button"
                  disabled={busy || joinCode.trim().length < 4}
                  onClick={() => handleAction(() => onJoinRoom(joinCode))}
                  className="px-4 py-2 rounded border text-xs font-extrabold cursor-pointer disabled:opacity-50"
                  style={{
                    backgroundColor: '#2c221c',
                    borderColor: '#d4a24c',
                    color: '#fdf6ea',
                  }}
                >
                  انضمام
                </button>
              </div>
            </div>

            {/* Active Waiting Rooms */}
            <div
              className="rounded-lg border p-3.5"
              style={{
                backgroundColor: '#18120f',
                borderColor: 'rgba(130, 108, 86, 0.3)',
              }}
            >
              <div className="text-xs font-extrabold text-[#bba98e] mb-2">
                الغرف المتاحة حالياً
              </div>
              {waitingRooms.length === 0 ? (
                <div className="text-xs font-medium text-[#8d7c68] py-2 text-center">
                  لا توجد غرف متاحة حالياً — أنشئ غرفة وشارك كودها مع أصدقائك!
                </div>
              ) : (
                <ul className="flex flex-col gap-1.5">
                  {waitingRooms.map((room) => (
                    <li
                      key={room.roomId}
                      className="flex items-center justify-between gap-2 px-3 py-2 rounded border bg-[#221915] border-[#463a2e]"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-extrabold text-[#f3e9d6] truncate">
                          غرفة {room.hostName}
                        </div>
                        <div className="text-[11px] font-semibold text-[#bba98e]">
                          {DIFFICULTY_CONFIGS[room.difficulty].labelAr} ·{' '}
                          {GAME_MODE_CONFIGS[room.gameMode ?? 'classic'].labelAr} ·{' '}
                          <span dir="ltr">
                            {room.playerCount}/{room.maxPlayers}
                          </span>
                          {' · '}
                          {room.micEnabled ? 'مايك مفعل' : 'بدون مايك'}
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={busy || room.playerCount >= room.maxPlayers}
                        onClick={() => handleAction(() => onJoinRoom(room.roomId))}
                        className="px-3 py-1.5 rounded border text-xs font-extrabold cursor-pointer shrink-0"
                        style={{
                          backgroundColor: '#7c2d12',
                          borderColor: '#d4a24c',
                          color: '#fdf6ea',
                        }}
                      >
                        دخول
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
