import { useEffect, useRef, useState } from 'react';
import { GameHud } from './components/GameHud';
import { StatusModals } from './components/StatusModals';
import { TitleScreen } from './components/TitleScreen';
import { HorrorSceneManager } from './game/sceneManager';
import type { Difficulty, HudSnapshot } from './game/types';

const INITIAL_HUD: HudSnapshot = {
  gameState: 'title',
  difficulty: 'normal',
  day: 1,
  maxDays: 5,
  elapsedSeconds: 0,
  outcome: 'none',
  jumpscareActive: false,
  day5CutsceneActive: false,
  day5CutsceneProgress: 0,
  dayTransitionActive: false,
  dayTransitionMessage: '',
  readingLore: false,
  playerFloor: 1,
  heldItem: null,
  bowReady: false,
  bowCooldown: 0,
  isCrouching: false,
  isHidden: false,
  flashlightOn: true,
  trapped: false,
  noiseLevel: 0,
  grannyAlertState: 'patrol',
  grannyStunSeconds: 0,
  grannyDistance: 15,
  locks: { plank: true, wire: true, padlock: true, master: true },
  locksUnlockedCount: 0,
  missions: {
    fuseInstalled: false,
    safeOpened: false,
    crateOpened: false,
    clockFixed: false,
    boilerFixed: false,
    chestMelted: false,
    loreFound: false,
    grannyStunCount: 0,
  },
  missionChecklist: [],
  activeMissionHintAr: '',
  interactPrompt: null,
  bannerMessage: null,
  bestTimeSeconds: null,
};

function detectTouchOrMobile(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia?.('(pointer: coarse)')?.matches ||
    window.innerWidth < 1024 ||
    'ontouchstart' in window
  );
}

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const managerRef = useRef<HorrorSceneManager | null>(null);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [muted, setMuted] = useState(false);
  const [showMobileControls, setShowMobileControls] = useState<boolean>(detectTouchOrMobile);

  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth < 1024) {
        setShowMobileControls(true);
      }
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const params = new URLSearchParams(window.location.search);
    const autostart = params.get('autostart') === '1';

    const mgr = new HorrorSceneManager(
      mount,
      (snapshot) => setHud(snapshot),
      autostart,
    );
    managerRef.current = mgr;

    const onGlobalKey = (e: KeyboardEvent) => {
      if (e.code === 'KeyM') {
        setMuted(mgr.toggleMute());
      }
    };
    window.addEventListener('keydown', onGlobalKey);

    return () => {
      window.removeEventListener('keydown', onGlobalKey);
      mgr.dispose();
      managerRef.current = null;
    };
  }, []);

  const handleStart = () => {
    managerRef.current?.startNewGame(hud.difficulty);
  };

  const handleSelectDifficulty = (d: Difficulty) => {
    managerRef.current?.setDifficulty(d);
  };

  const handleToggleMute = () => {
    if (managerRef.current) {
      setMuted(managerRef.current.toggleMute());
    }
  };

  return (
    <main className="relative w-full h-full overflow-hidden bg-[#090a0e]">
      {/* Isolated WebGL Canvas Container (never unmounted by HUD updates) */}
      <div
        ref={canvasMountRef}
        data-testid="game-canvas-container"
        className="fixed inset-0 w-full h-full touch-none"
      />

      {hud.gameState === 'title' && (
        <TitleScreen
          difficulty={hud.difficulty}
          bestTimeSeconds={hud.bestTimeSeconds}
          onSelectDifficulty={handleSelectDifficulty}
          onStart={handleStart}
        />
      )}

      {(hud.gameState === 'playing' || hud.gameState === 'paused') && (
        <GameHud
          hud={hud}
          isMuted={muted}
          showMobileControls={showMobileControls}
          onToggleMobileControls={() => setShowMobileControls((prev) => !prev)}
          onToggleMute={handleToggleMute}
          onPause={() => managerRef.current?.togglePause()}
          onRestart={() => managerRef.current?.startNewGame(hud.difficulty)}
          onVirtualMove={(f, r) => managerRef.current?.setVirtualMove(f, r)}
          onTouchAction={(code) => managerRef.current?.triggerActionFromTouch(code)}
          onCloseLore={() => managerRef.current?.closeLoreReading()}
          onSkipCutscene={() => managerRef.current?.skipDay5Cutscene()}
        />
      )}

      {(hud.gameState === 'paused' || hud.gameState === 'gameover') && (
        <StatusModals
          hud={hud}
          onResume={() => managerRef.current?.setGameState('playing')}
          onRestart={() => managerRef.current?.startNewGame(hud.difficulty)}
          onTitle={() => managerRef.current?.setGameState('title')}
        />
      )}
    </main>
  );
}
