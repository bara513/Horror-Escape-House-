export type GameState = 'title' | 'playing' | 'paused' | 'gameover';

export type Difficulty = 'easy' | 'normal' | 'hard';

export type ItemId =
  | 'hammer'
  | 'wire_cutters'
  | 'padlock_key'
  | 'master_key'
  | 'decoy_vase';

export type LockId = 'plank' | 'wire' | 'padlock' | 'master';

export type GrannyBehaviorState =
  | 'patrol'
  | 'investigate'
  | 'chase'
  | 'attack_windup'
  | 'stunned';

export interface Vec2 {
  x: number;
  z: number;
}

export interface AABB {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  height: number;
  materialType: 'wall' | 'wood' | 'stone' | 'metal' | 'furniture';
  blocksSight: boolean;
}

export interface DoorDef {
  id: string;
  labelAr: string;
  x: number;
  z: number;
  axis: 'x' | 'z'; // 'x' means door spans along X (wall runs E-W), 'z' means spans along Z (wall runs N-S)
  width: number;
  hingeSign: 1 | -1;
  isOpen: boolean;
  openProgress: number; // 0 = closed, 1 = open (90 deg)
  isFrontExit?: boolean;
}

export interface HidingSpotDef {
  id: string;
  type: 'closet' | 'bed';
  labelAr: string;
  x: number;
  z: number;
  exitX: number;
  exitZ: number;
  lookYaw: number;
}

export interface WorldItem {
  uid: string;
  itemId: ItemId;
  nameAr: string;
  hintAr: string;
  x: number;
  y: number;
  z: number;
  pickedUp: boolean;
}

export interface BearTrap {
  id: string;
  x: number;
  z: number;
  triggered: boolean;
  cooldown: number;
}

export interface NoiseEvent {
  x: number;
  z: number;
  radius: number;
  age: number;
  labelAr: string;
}

export interface DifficultyConfig {
  id: Difficulty;
  labelAr: string;
  grannyPatrolSpeed: number;
  grannyChaseSpeed: number;
  sightRange: number;
  sightFovCos: number;
  hearingMultiplier: number;
  trapCount: number;
}

export interface LockStatus {
  plank: boolean;   // true = still locked
  wire: boolean;    // true = still locked
  padlock: boolean; // true = still locked
  master: boolean;  // true = still locked
}

export interface PlayerState {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  isCrouching: boolean;
  isHidden: boolean;
  hiddenSpotId: string | null;
  heldItem: ItemId | null;
  flashlightOn: boolean;
  trappedTimer: number;
  bobPhase: number;
  noiseLevel: number; // 0..1 instantaneous noise for HUD
}

export interface GrannyState {
  x: number;
  z: number;
  yaw: number;
  state: GrannyBehaviorState;
  targetX: number;
  targetZ: number;
  patrolIndex: number;
  pathQueue: Vec2[];
  stateTimer: number;
  windupTimer: number;
  walkPhase: number;
  lastAlertTime: number;
  sawPlayerHide: boolean;
}

export interface SimulationState {
  gameState: GameState;
  difficulty: Difficulty;
  day: number;
  maxDays: number;
  elapsedSeconds: number;
  outcome: 'none' | 'escaped' | 'caught_final';
  dayTransitionTimer: number;
  dayTransitionMessage: string;
  player: PlayerState;
  granny: GrannyState;
  locks: LockStatus;
  doors: DoorDef[];
  items: WorldItem[];
  traps: BearTrap[];
  recentNoise: NoiseEvent | null;
  hitstopTimer: number;
  trauma: number;
  bannerMessage: string;
  bannerTimer: number;
}

export interface HudSnapshot {
  gameState: GameState;
  difficulty: Difficulty;
  day: number;
  maxDays: number;
  elapsedSeconds: number;
  outcome: 'none' | 'escaped' | 'caught_final';
  dayTransitionActive: boolean;
  dayTransitionMessage: string;
  heldItem: ItemId | null;
  isCrouching: boolean;
  isHidden: boolean;
  flashlightOn: boolean;
  trapped: boolean;
  noiseLevel: number;
  grannyAlertState: GrannyBehaviorState;
  grannyDistance: number;
  locks: LockStatus;
  locksUnlockedCount: number;
  interactPrompt: string | null;
  bannerMessage: string | null;
  bestTimeSeconds: number | null;
}

export interface SimEvent {
  type:
    | 'footstep'
    | 'pickup'
    | 'drop'
    | 'door'
    | 'unlock'
    | 'lock_rattle'
    | 'hide_enter'
    | 'hide_exit'
    | 'trap_snap'
    | 'granny_alert'
    | 'jumpscare'
    | 'escape'
    | 'flashlight';
  x?: number;
  z?: number;
  lockId?: LockId;
  itemId?: ItemId;
}
