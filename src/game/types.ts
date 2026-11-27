export type GameState = 'title' | 'playing' | 'paused' | 'gameover';

export type Difficulty = 'easy' | 'normal' | 'hard';

export type ItemId =
  | 'hammer'
  | 'wire_cutters'
  | 'padlock_key'
  | 'master_key'
  | 'decoy_vase'
  | 'fuse'
  | 'crowbar'
  | 'clock_cog'
  | 'stun_bow';

export type LockId = 'plank' | 'wire' | 'padlock' | 'master';

export type MissionTargetId =
  | 'breaker_box'
  | 'electronic_safe'
  | 'nailed_crate'
  | 'grandfather_clock';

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

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface AABB {
  id: string;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
  materialType: 'wall' | 'wood' | 'stone' | 'metal' | 'furniture';
  blocksSight: boolean;
}

export interface DoorDef {
  id: string;
  labelAr: string;
  floor: 0 | 1;
  x: number;
  y: number;
  z: number;
  axis: 'x' | 'z';
  width: number;
  hingeSign: 1 | -1;
  isOpen: boolean;
  openProgress: number;
  isFrontExit?: boolean;
}

export interface HidingSpotDef {
  id: string;
  type: 'closet' | 'bed';
  labelAr: string;
  floor: 0 | 1;
  x: number;
  y: number;
  z: number;
  exitX: number;
  exitY: number;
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
  revealed: boolean; // false when hidden inside safe/crate/clock until unlocked
}

export interface MissionInteractableDef {
  id: MissionTargetId;
  nameAr: string;
  floor: 0 | 1;
  x: number;
  y: number;
  z: number;
}

export interface MissionProgress {
  fuseInstalled: boolean;
  safeOpened: boolean;
  crateOpened: boolean;
  clockFixed: boolean;
  grannyStunCount: number;
}

export interface BearTrap {
  id: string;
  floor: 0 | 1;
  x: number;
  y: number;
  z: number;
  triggered: boolean;
  cooldown: number;
}

export interface NoiseEvent {
  x: number;
  y: number;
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
  plank: boolean;
  wire: boolean;
  padlock: boolean;
  master: boolean;
}

export interface PlayerState {
  x: number;
  feetY: number;
  y: number; // camera eye world Y
  z: number;
  yaw: number;
  pitch: number;
  isCrouching: boolean;
  isHidden: boolean;
  hiddenSpotId: string | null;
  heldItem: ItemId | null;
  flashlightOn: boolean;
  bowCooldown: number;
  trappedTimer: number;
  bobPhase: number;
  noiseLevel: number;
}

export interface GrannyState {
  x: number;
  y: number;
  z: number;
  yaw: number;
  state: GrannyBehaviorState;
  targetX: number;
  targetY: number;
  targetZ: number;
  patrolIndex: number;
  pathQueue: Vec3[];
  stateTimer: number;
  windupTimer: number;
  stunTimer: number;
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
  missions: MissionProgress;
  doors: DoorDef[];
  items: WorldItem[];
  traps: BearTrap[];
  recentNoise: NoiseEvent | null;
  hitstopTimer: number;
  trauma: number;
  bannerMessage: string;
  bannerTimer: number;
}

export interface MissionStepSummary {
  id: string;
  titleAr: string;
  completed: boolean;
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
  playerFloor: 1 | 2;
  heldItem: ItemId | null;
  bowReady: boolean;
  bowCooldown: number;
  isCrouching: boolean;
  isHidden: boolean;
  flashlightOn: boolean;
  trapped: boolean;
  noiseLevel: number;
  grannyAlertState: GrannyBehaviorState;
  grannyStunSeconds: number;
  grannyDistance: number;
  locks: LockStatus;
  locksUnlockedCount: number;
  missions: MissionProgress;
  missionChecklist: MissionStepSummary[];
  activeMissionHintAr: string;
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
    | 'granny_stun'
    | 'bow_shot'
    | 'mission_step'
    | 'jumpscare'
    | 'escape'
    | 'flashlight';
  x?: number;
  y?: number;
  z?: number;
  lockId?: LockId;
  itemId?: ItemId;
}
