import { useCallback, useEffect, useRef, useState } from 'react';
import { GameHud } from './components/GameHud';
import { OnlineLobbyModal } from './components/OnlineLobbyModal';
import { OfflineIndicator } from './components/PWAControls';
import { ShopModal } from './components/ShopModal';
import { StatusModals } from './components/StatusModals';
import { TitleScreen } from './components/TitleScreen';
import { QUICK_PING_META } from './game/houseLayout';
import { HorrorSceneManager, type OnlinePeerPose } from './game/sceneManager';
import type {
  Difficulty,
  EscapeRouteId,
  GameModeId,
  HudSnapshot,
  QuickPingId,
  ShopItemId,
} from './game/types';
import { testFirestoreConnection } from './services/firebase';
import {
  createOnlineRoom,
  ensureGoogleUserProfile,
  getPerksFromProfile,
  hasChosenAccountMode,
  joinOnlineRoom,
  leaveOnlineRoom,
  loadGuestProfile,
  markAccountModeChosen,
  purchaseShopItem,
  pushHostWorldSnapshot,
  pushLocalPlayerPose,
  recordEscapeVictory,
  roomRecordToHostSnapshot,
  sendOnlineRoomEvent,
  setRoomMicEnabled,
  signInWithGoogleAccount,
  signOutGoogleAccount,
  startOnlineMatch,
  subscribeAuthUser,
  subscribeRoom,
  subscribeRoomEvents,
  subscribeRoomPlayers,
  toggleShopEquip,
  type OnlineRoomRecord,
  type PlayerCloudProfile,
} from './services/gameCloud';
import { VoiceChatManager, type VoiceStateSnapshot } from './services/voiceChat';

const INITIAL_HUD: HudSnapshot = {
  gameState: 'title',
  difficulty: 'normal',
  gameMode: 'classic',
  day: 1,
  maxDays: 5,
  elapsedSeconds: 0,
  outcome: 'none',
  escapeRouteUsed: 'none',
  preferredRoute: 'door',
  onlineMode: false,
  isCaged: false,
  cagedRemaining: 0,
  isDowned: false,
  anyTeammateCaged: false,
  jumpscareActive: false,
  day5CutsceneActive: false,
  day5CutsceneProgress: 0,
  dayTransitionActive: false,
  dayTransitionMessage: '',
  readingLore: false,
  playerFloor: 1,
  heldItem: null,
  secondaryItem: null,
  extraSlotEnabled: false,
  speedBoostEnabled: false,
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
  car: {
    batteryInstalled: false,
    fueled: false,
    keyInserted: false,
    garageDoorOpen: false,
  },
  missions: {
    fuseInstalled: false,
    safeOpened: false,
    crateOpened: false,
    clockFixed: false,
    boilerFixed: false,
    chestMelted: false,
    loreFound: false,
    easterPortrait: false,
    easterBellCount: 0,
    easterCompleted: false,
    grannyStunCount: 0,
  },
  missionChecklist: [],
  activeMissionHintAr: '',
  interactPrompt: null,
  bannerMessage: null,
  bestTimeSeconds: null,
};

const INITIAL_VOICE: VoiceStateSnapshot = {
  status: 'off',
  roomMicEnabled: false,
  micMutedByUser: false,
  activePeers: 0,
  errorAr: null,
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
  const voiceRef = useRef<VoiceChatManager | null>(null);
  const pingTimeoutRef = useRef<number | null>(null);

  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [muted, setMuted] = useState(false);
  const [showMobileControls, setShowMobileControls] = useState<boolean>(detectTouchOrMobile);

  // Account & Cloud Profile State
  const [profile, setProfile] = useState<PlayerCloudProfile>(loadGuestProfile);
  const [accountChosen, setAccountChosen] = useState<boolean>(hasChosenAccountMode);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Modals
  const [shopOpen, setShopOpen] = useState(false);
  const [onlineOpen, setOnlineOpen] = useState(false);

  // Online Co-op Room State + Voice + Pings
  const [activeRoom, setActiveRoom] = useState<OnlineRoomRecord | null>(null);
  const [roomPeers, setRoomPeers] = useState<OnlinePeerPose[]>([]);
  const [voiceState, setVoiceState] = useState<VoiceStateSnapshot>(INITIAL_VOICE);
  const [remotePingAlert, setRemotePingAlert] = useState<{
    senderName: string;
    labelAr: string;
    colorHex: string;
  } | null>(null);

  const onlineStartedRef = useRef<string | null>(null);
  const escapeRecordedRef = useRef(false);

  const showPingToast = useCallback((senderName: string, pingId: QuickPingId) => {
    const meta = QUICK_PING_META[pingId];
    if (!meta) return;
    setRemotePingAlert({
      senderName,
      labelAr: meta.labelAr,
      colorHex: meta.colorHex,
    });
    if (pingTimeoutRef.current !== null) {
      window.clearTimeout(pingTimeoutRef.current);
    }
    pingTimeoutRef.current = window.setTimeout(() => {
      setRemotePingAlert(null);
    }, 4500);
  }, []);

  useEffect(() => {
    const onResize = () => {
      if (window.innerWidth < 1024) {
        setShowMobileControls(true);
      }
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Initialize Scene + VoiceChatManager + Firebase Startup Probe + Auth Listener
  useEffect(() => {
    void testFirestoreConnection();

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

    const voice = new VoiceChatManager((snap) => setVoiceState(snap));
    voiceRef.current = voice;

    const unsubAuth = subscribeAuthUser((user) => {
      if (user) {
        void ensureGoogleUserProfile(user)
          .then((cloudProf) => {
            setProfile(cloudProf);
            setAccountChosen(true);
            markAccountModeChosen();
          })
          .catch((err) => {
            console.error(err);
          });
      } else {
        setProfile(loadGuestProfile());
      }
    });

    const onGlobalKey = (e: KeyboardEvent) => {
      if (e.code === 'KeyM') {
        setMuted(mgr.toggleMute());
      }
    };
    window.addEventListener('keydown', onGlobalKey);

    return () => {
      window.removeEventListener('keydown', onGlobalKey);
      if (pingTimeoutRef.current !== null) {
        window.clearTimeout(pingTimeoutRef.current);
      }
      unsubAuth();
      voice.dispose();
      voiceRef.current = null;
      mgr.dispose();
      managerRef.current = null;
    };
  }, []);

  // Sync Shop Perks & Granny Hijab Cosmetic in real time
  useEffect(() => {
    const useHijab = activeRoom
      ? activeRoom.hostHijabEquipped
      : profile.equippedHijab;
    managerRef.current?.setGrannyHijab(useHijab);
    managerRef.current?.setLocalPerks(getPerksFromProfile(profile));
  }, [profile, activeRoom]);

  // Quick-Ping keyboard hotkeys (1-4) during online play
  const activeRoomId = activeRoom?.roomId ?? null;
  useEffect(() => {
    if (!activeRoomId || hud.gameState !== 'playing' || hud.readingLore) return;
    const onPingKey = (e: KeyboardEvent) => {
      const tag = (document.activeElement?.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea') return;
      let pid: QuickPingId | null = null;
      if (e.code === 'Digit1') pid = 'granny_here';
      else if (e.code === 'Digit2') pid = 'found_key';
      else if (e.code === 'Digit3') pid = 'need_help';
      else if (e.code === 'Digit4') pid = 'rescue_me';
      if (pid) {
        managerRef.current?.triggerQuickPing(pid);
        showPingToast(profile.displayName, pid);
      }
    };
    window.addEventListener('keydown', onPingKey);
    return () => window.removeEventListener('keydown', onPingKey);
  }, [activeRoomId, hud.gameState, hud.readingLore, profile.displayName, showPingToast]);

  // Reward +1 تختيمة whenever the player escapes (disabled in peaceful practice mode)
  useEffect(() => {
    if (hud.gameState === 'playing') {
      escapeRecordedRef.current = false;
      return;
    }
    if (
      hud.gameState === 'gameover' &&
      hud.outcome === 'escaped' &&
      hud.difficulty !== 'peaceful' &&
      !escapeRecordedRef.current
    ) {
      escapeRecordedRef.current = true;
      void recordEscapeVictory(profile, hud.elapsedSeconds)
        .then((updated) => setProfile(updated))
        .catch((err) => console.error(err));
    }
  }, [hud.gameState, hud.outcome, hud.difficulty, hud.elapsedSeconds, profile]);

  // Configure WebRTC Voice Chat Manager reactively whenever room / micEnabled / peers change
  useEffect(() => {
    const voice = voiceRef.current;
    if (!voice) return;
    if (!activeRoom || profile.mode !== 'google') {
      void voice.configureSession({
        roomId: null,
        localUid: null,
        roomMicEnabled: false,
        peerUids: [],
      });
      return;
    }
    void voice.configureSession({
      roomId: activeRoom.roomId,
      localUid: profile.uid,
      roomMicEnabled: activeRoom.micEnabled,
      peerUids: roomPeers.map((p) => p.uid),
    });
  }, [activeRoom, roomPeers, profile.mode, profile.uid]);

  // Subscribe to Active Online Room, Peers, & Events
  const isHost = Boolean(activeRoom && activeRoom.hostUid === profile.uid);

  useEffect(() => {
    if (!activeRoomId || profile.mode !== 'google') return;

    const unsubRoom = subscribeRoom(activeRoomId, (room) => {
      if (!room) {
        setActiveRoom(null);
        setRoomPeers([]);
        managerRef.current?.clearOnlinePeers();
        return;
      }
      setActiveRoom(room);

      if (room.status === 'playing' && onlineStartedRef.current !== room.roomId) {
        onlineStartedRef.current = room.roomId;
        setOnlineOpen(false);
        const role = room.hostUid === profile.uid ? 'host' : 'client';
        managerRef.current?.startNewGame(
          room.difficulty,
          role,
          getPerksFromProfile(profile),
          room.gameMode ?? 'classic',
        );
      }

      if (room.status === 'playing' && room.hostUid !== profile.uid) {
        managerRef.current?.applyHostRoomSnapshot(roomRecordToHostSnapshot(room));
      }
    });

    const unsubPlayers = subscribeRoomPlayers(activeRoomId, (players) => {
      setRoomPeers(players);
      const others = players.filter((p) => p.uid !== profile.uid);
      managerRef.current?.syncOnlinePeers(others);
    });

    const unsubEvents = subscribeRoomEvents(activeRoomId, (ev) => {
      if (ev.senderUid !== profile.uid) {
        managerRef.current?.applyRemoteRoomEvent(ev.action, ev.senderName);
        if (ev.action.type === 'ping') {
          showPingToast(ev.senderName, ev.action.targetId as QuickPingId);
        }
      }
    });

    return () => {
      unsubRoom();
      unsubPlayers();
      unsubEvents();
    };
  }, [activeRoomId, profile, showPingToast]);

  // High-frequency Co-op Sync (Player Pose + Host Authoritative World Snapshot + Outgoing Actions)
  useEffect(() => {
    if (!activeRoomId || activeRoom?.status !== 'playing' || profile.mode !== 'google') {
      managerRef.current?.setWorldActionListener(null);
      return;
    }

    managerRef.current?.setWorldActionListener((act) => {
      void sendOnlineRoomEvent(activeRoomId, profile, act).catch(() => {});
    });

    const poseInterval = window.setInterval(() => {
      const mgr = managerRef.current;
      if (!mgr) return;
      const pose = mgr.getLocalPeerPose();
      void pushLocalPlayerPose(activeRoomId, profile, pose, hud.heldItem);
    }, 180);

    let hostInterval: number | null = null;
    if (isHost) {
      hostInterval = window.setInterval(() => {
        const mgr = managerRef.current;
        if (!mgr) return;
        const snap = mgr.getHostRoomSnapshot();
        void pushHostWorldSnapshot(activeRoomId, snap).catch(() => {});
      }, 240);
    }

    return () => {
      window.clearInterval(poseInterval);
      if (hostInterval !== null) window.clearInterval(hostInterval);
      managerRef.current?.setWorldActionListener(null);
    };
  }, [activeRoomId, activeRoom?.status, isHost, profile, hud.heldItem]);

  const handleGoogleLogin = async () => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setAuthError('أنت بدون إنترنت حالياً — اختر المتابعة بدون حساب للعب محلياً.');
      return;
    }
    setAuthError(null);
    setAuthBusy(true);
    try {
      const cloudProf = await signInWithGoogleAccount();
      setProfile(cloudProf);
      setAccountChosen(true);
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? err.message.includes('popup-closed')
            ? 'أُغلقت نافذة تسجيل الدخول قبل الإتمام.'
            : 'تعذر تسجيل الدخول بجوجل — يمكنك المتابعة بدون حساب أو المحاولة مجدداً.'
          : 'تعذر تسجيل الدخول بجوجل.',
      );
    } finally {
      setAuthBusy(false);
    }
  };

  const handleContinueGuest = () => {
    markAccountModeChosen();
    setAccountChosen(true);
    setAuthError(null);
  };

  const leaveCurrentRoom = async () => {
    if (activeRoom) {
      await leaveOnlineRoom(activeRoom.roomId, profile.uid, activeRoom);
    }
    onlineStartedRef.current = null;
    setActiveRoom(null);
    setRoomPeers([]);
    managerRef.current?.clearOnlinePeers();
  };

  const handleSignOut = async () => {
    await leaveCurrentRoom();
    await signOutGoogleAccount();
    setProfile(loadGuestProfile());
  };

  const handleStartSolo = () => {
    markAccountModeChosen();
    setAccountChosen(true);
    void leaveCurrentRoom();
    managerRef.current?.startNewGame(
      hud.difficulty,
      'solo',
      getPerksFromProfile(profile),
      hud.gameMode,
    );
  };

  const handleSelectDifficulty = (d: Difficulty) => {
    managerRef.current?.setDifficulty(d);
  };

  const handleSelectGameMode = (m: GameModeId) => {
    managerRef.current?.setGameMode(m);
  };

  const handleToggleMute = () => {
    if (managerRef.current) {
      setMuted(managerRef.current.toggleMute());
    }
  };

  const handleCreateRoom = async (
    diff: Difficulty,
    micEnabled: boolean,
    mode: GameModeId,
  ) => {
    const mgr = managerRef.current;
    if (!mgr) return;
    mgr.setDifficulty(diff);
    mgr.setGameMode(mode);
    const snap = mgr.getHostRoomSnapshot();
    const room = await createOnlineRoom(profile, diff, snap, micEnabled, mode);
    setActiveRoom(room);
  };

  const handleJoinRoom = async (code: string) => {
    const room = await joinOnlineRoom(profile, code);
    setActiveRoom(room);
  };

  const handleToggleRoomMic = async (enabled: boolean) => {
    if (!activeRoom || activeRoom.hostUid !== profile.uid) return;
    await setRoomMicEnabled(activeRoom.roomId, enabled);
  };

  const handleToggleLocalMicMute = () => {
    const voice = voiceRef.current;
    if (!voice) return;
    void voice.setUserMuted(!voiceState.micMutedByUser);
  };

  const handleStartRoomGame = async () => {
    if (!activeRoom) return;
    await startOnlineMatch(activeRoom.roomId);
  };

  const handleQuickPing = (pingId: QuickPingId) => {
    managerRef.current?.triggerQuickPing(pingId);
    showPingToast(profile.displayName, pingId);
  };

  const handleSelectRoute = (route: EscapeRouteId) => {
    managerRef.current?.setPreferredRoute(route);
  };

  return (
    <main className="relative w-full h-full overflow-hidden bg-[#090a0e]">
      {/* Isolated WebGL Canvas Container */}
      <div
        ref={canvasMountRef}
        data-testid="game-canvas-container"
        className="fixed inset-0 w-full h-full touch-none"
      />

      {hud.gameState === 'title' && (
        <TitleScreen
          difficulty={hud.difficulty}
          gameMode={hud.gameMode}
          bestTimeSeconds={hud.bestTimeSeconds}
          profile={profile}
          accountChosen={accountChosen}
          authBusy={authBusy}
          authError={authError}
          onSelectDifficulty={handleSelectDifficulty}
          onSelectGameMode={handleSelectGameMode}
          onStart={handleStartSolo}
          onGoogleLogin={handleGoogleLogin}
          onContinueGuest={handleContinueGuest}
          onSignOut={handleSignOut}
          onOpenShop={() => setShopOpen(true)}
          onOpenOnline={() => setOnlineOpen(true)}
        />
      )}

      {(hud.gameState === 'playing' || hud.gameState === 'paused') && (
        <GameHud
          hud={hud}
          isMuted={muted}
          showMobileControls={showMobileControls}
          onlineRoomCode={activeRoom?.roomCode ?? null}
          onlinePeerCount={Math.max(1, roomPeers.length)}
          isRoomHost={isHost}
          roomMicEnabled={Boolean(activeRoom?.micEnabled)}
          voiceState={voiceState}
          remotePingAlert={remotePingAlert}
          onToggleMobileControls={() => setShowMobileControls((prev) => !prev)}
          onToggleMute={handleToggleMute}
          onToggleRoomMic={() => {
            if (activeRoom) {
              void handleToggleRoomMic(!activeRoom.micEnabled);
            }
          }}
          onToggleLocalMicMute={handleToggleLocalMicMute}
          onQuickPing={handleQuickPing}
          onSelectRoute={handleSelectRoute}
          onPause={() => managerRef.current?.togglePause()}
          onRestart={() =>
            managerRef.current?.startNewGame(
              hud.difficulty,
              activeRoom ? (isHost ? 'host' : 'client') : 'solo',
              getPerksFromProfile(profile),
              hud.gameMode,
            )
          }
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
          onRestart={() => {
            if (activeRoom) {
              void leaveCurrentRoom();
            }
            managerRef.current?.startNewGame(
              hud.difficulty,
              'solo',
              getPerksFromProfile(profile),
              hud.gameMode,
            );
          }}
          onTitle={() => {
            void leaveCurrentRoom();
            managerRef.current?.setGameState('title');
          }}
          onOpenShop={() => {
            void leaveCurrentRoom();
            managerRef.current?.setGameState('title');
            setShopOpen(true);
          }}
        />
      )}

      {shopOpen && (
        <ShopModal
          profile={profile}
          onClose={() => setShopOpen(false)}
          onBuyItem={async (itemId: ShopItemId) => {
            const updated = await purchaseShopItem(profile, itemId);
            setProfile(updated);
          }}
          onToggleItem={async (itemId: ShopItemId) => {
            const updated = await toggleShopEquip(profile, itemId);
            setProfile(updated);
          }}
        />
      )}

      {onlineOpen && (
        <OnlineLobbyModal
          profile={profile}
          difficulty={hud.difficulty}
          gameMode={hud.gameMode}
          activeRoom={activeRoom}
          roomPeers={roomPeers}
          voiceState={voiceState}
          onClose={() => setOnlineOpen(false)}
          onGoogleLogin={handleGoogleLogin}
          onCreateRoom={handleCreateRoom}
          onJoinRoom={handleJoinRoom}
          onToggleRoomMic={handleToggleRoomMic}
          onStartRoomGame={handleStartRoomGame}
          onLeaveRoom={async () => {
            await leaveCurrentRoom();
            setOnlineOpen(false);
          }}
        />
      )}

      <OfflineIndicator
        raiseAboveTouchControls={
          hud.gameState === 'playing' && showMobileControls
        }
      />
    </main>
  );
}
