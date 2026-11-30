import { DIFFICULTY_CONFIGS, GAME_MODE_CONFIGS } from '../game/houseLayout';
import type { HudSnapshot } from '../game/types';

interface StatusModalsProps {
  hud: HudSnapshot;
  onResume: () => void;
  onRestart: () => void;
  onTitle: () => void;
  onOpenShop?: () => void;
}

export function StatusModals({
  hud,
  onResume,
  onRestart,
  onTitle,
  onOpenShop,
}: StatusModalsProps) {
  const completedMissions = hud.missionChecklist.filter((m) => m.completed).length;

  if (hud.gameState === 'paused') {
    return (
      <div
        className="fixed inset-0 z-30 flex items-center justify-center p-4"
        style={{ backgroundColor: 'rgba(6, 7, 10, 0.78)' }}
      >
        <div
          className="w-full max-w-sm max-h-[90dvh] overflow-y-auto rounded-lg border p-5 sm:p-6 text-center shadow-[0_18px_50px_rgba(0,0,0,0.9)]"
          style={{
            backgroundColor: '#16110e',
            borderColor: 'rgba(212, 162, 76, 0.45)',
          }}
        >
          <h2 className="font-display-horror text-2xl sm:text-3xl font-bold text-[#f3e9d6] mb-1">
            اللعبة متوقفة
          </h2>
          <p className="text-xs font-semibold text-[#a99880] mb-5">
            {DIFFICULTY_CONFIGS[hud.difficulty].labelAr} ·{' '}
            {GAME_MODE_CONFIGS[hud.gameMode].labelAr} · اليوم {hud.day} من {hud.maxDays} ·
            الأقفال <span dir="ltr">{hud.locksUnlockedCount}/4</span> · المهام{' '}
            <span dir="ltr">{completedMissions}/{hud.missionChecklist.length || 7}</span>
          </p>

          <div className="flex flex-col gap-2.5">
            <button
              type="button"
              onClick={onResume}
              className="w-full py-2.5 rounded border text-base font-extrabold cursor-pointer"
              style={{
                backgroundColor: '#8a1c1c',
                borderColor: '#d4a24c',
                color: '#fdf6ea',
              }}
            >
              استئناف اللعب
            </button>
            <button
              type="button"
              onClick={onRestart}
              className="w-full py-2.5 rounded border text-sm font-bold cursor-pointer"
              style={{
                backgroundColor: '#241c17',
                borderColor: 'rgba(130, 108, 86, 0.45)',
                color: '#e7decb',
              }}
            >
              إعادة المحاولة
            </button>
            <button
              type="button"
              onClick={onTitle}
              className="w-full py-2.5 rounded border text-sm font-bold cursor-pointer"
              style={{
                backgroundColor: '#1a1411',
                borderColor: 'rgba(130, 108, 86, 0.3)',
                color: '#b8a890',
              }}
            >
              القائمة الرئيسية
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (hud.gameState === 'gameover') {
    const escaped = hud.outcome === 'escaped';
    const viaCar = hud.escapeRouteUsed === 'car';
    return (
      <div
        className="fixed inset-0 z-30 flex items-center justify-center p-4"
        style={{
          backgroundColor: escaped
            ? 'rgba(8, 16, 12, 0.84)'
            : 'rgba(18, 6, 6, 0.88)',
        }}
      >
        <div
          className="w-full max-w-md max-h-[92dvh] overflow-y-auto rounded-lg border p-5 sm:p-7 text-center shadow-[0_20px_60px_rgba(0,0,0,0.95)]"
          style={{
            backgroundColor: '#16110e',
            borderColor: escaped ? '#4ade80' : '#b91c1c',
          }}
        >
          <h2
            className="font-display-horror text-3xl sm:text-4xl font-bold mb-2"
            style={{ color: escaped ? '#86efac' : '#f87171' }}
          >
            {escaped
              ? viaCar
                ? 'هروب مذهل بسيارة الكراج!'
                : 'نجحت في الهروب!'
              : 'انتهت المحاولة'}
          </h2>
          <p className="text-xs sm:text-sm font-semibold text-[#c7baa3] mb-3">
            {escaped
              ? viaCar
                ? 'ركّبت البطارية والبنزين والمفتاح وفتحت بوابة الكراج لتنطلق بعيداً عن بيت الجدة!'
                : 'أكملت المهام وفتحت جميع أقفال الباب الرئيسي وخرجت حياً من بيت الجدة.'
              : hud.onlineMode
                ? 'أمسكت بك الجدة أو سقط جميع الناجين قبل تحريرهم.'
                : 'أمسكت بك الجدة للمرة الأخيرة ولم تتمكن من الهروب.'}
          </p>

          {escaped && hud.difficulty === 'peaceful' && (
            <div
              data-testid="gameover-peaceful-note"
              className="mb-3 px-3 py-2 rounded border text-xs font-extrabold"
              style={{
                backgroundColor: 'rgba(16, 62, 42, 0.35)',
                borderColor: '#34d399',
                color: '#a7f3d0',
              }}
            >
              أنهيت الجولة في النمط المسالم — هذا النمط للاستكشاف والتدريب ولا يمنح تختيمة.
            </div>
          )}

          {escaped && hud.difficulty !== 'peaceful' && (
            <div
              className="mb-3 px-3 py-2 rounded border text-xs font-extrabold"
              style={{
                backgroundColor: 'rgba(22, 101, 52, 0.3)',
                borderColor: '#4ade80',
                color: '#fef08a',
              }}
            >
              +١ تختيمة أُضيفت لرصيدك — افتح المتجر لشراء القدرات والسكنات والحجاب!
            </div>
          )}

          {hud.missions.easterCompleted && (
            <div
              data-testid="gameover-easter-badge"
              className="mb-4 px-3 py-2 rounded border text-xs font-extrabold"
              style={{
                backgroundColor: 'rgba(62, 18, 74, 0.45)',
                borderColor: '#d4a24c',
                color: '#f5d0fe',
              }}
            >
              ★ إنجاز نادر: حللت اللغز السري الأصعب وفككت ختم المذبح الملعون!
            </div>
          )}

          {/* 4 Tabular-Nums Stat Tiles */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-5">
            <div
              className="p-2.5 rounded border"
              style={{
                backgroundColor: '#1e1713',
                borderColor: 'rgba(130, 108, 86, 0.35)',
              }}
            >
              <div className="text-[11px] font-bold text-[#a99880]">الأيام</div>
              <div className="text-lg font-black tabular-nums text-[#f3e9d6]" dir="ltr">
                {hud.day}/{hud.maxDays}
              </div>
            </div>
            <div
              className="p-2.5 rounded border"
              style={{
                backgroundColor: '#1e1713',
                borderColor: 'rgba(130, 108, 86, 0.35)',
              }}
            >
              <div className="text-[11px] font-bold text-[#a99880]">الزمن</div>
              <div className="text-lg font-black tabular-nums text-[#d9b87c]">
                {Math.round(hud.elapsedSeconds)}ث
              </div>
            </div>
            <div
              className="p-2.5 rounded border"
              style={{
                backgroundColor: '#1e1713',
                borderColor: 'rgba(130, 108, 86, 0.35)',
              }}
            >
              <div className="text-[11px] font-bold text-[#a99880]">طريق الفرار</div>
              <div className="text-sm font-black text-[#f3e9d6]">
                {escaped ? (viaCar ? 'الكراج' : 'الباب') : '—'}
              </div>
            </div>
            <div
              className="p-2.5 rounded border"
              style={{
                backgroundColor: '#1e1713',
                borderColor: 'rgba(130, 108, 86, 0.35)',
              }}
            >
              <div className="text-[11px] font-bold text-[#a99880]">المهام</div>
              <div className="text-lg font-black tabular-nums text-[#86efac]" dir="ltr">
                {completedMissions}/{hud.missionChecklist.length || 7}
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2.5">
            {escaped && onOpenShop && (
              <button
                type="button"
                onClick={onOpenShop}
                className="w-full py-2.5 rounded border text-sm font-extrabold cursor-pointer"
                style={{
                  backgroundColor: '#7c2d12',
                  borderColor: '#d4a24c',
                  color: '#fef08a',
                }}
              >
                متجر الجدة والناجين (قدرات، سكنات، وحجاب)
              </button>
            )}
            <button
              type="button"
              data-start="true"
              onClick={onRestart}
              className="w-full py-2.5 sm:py-3 rounded border text-base font-extrabold cursor-pointer"
              style={{
                backgroundColor: escaped ? '#166534' : '#8a1c1c',
                borderColor: '#d4a24c',
                color: '#fdf6ea',
              }}
            >
              العب مرة أخرى
            </button>
            <button
              type="button"
              onClick={onTitle}
              className="w-full py-2.5 rounded border text-sm font-bold cursor-pointer"
              style={{
                backgroundColor: '#1a1411',
                borderColor: 'rgba(130, 108, 86, 0.35)',
                color: '#c7baa3',
              }}
            >
              العودة للقائمة
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
}
