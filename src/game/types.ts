export type GameState = 'title' | 'playing' | 'paused' | 'gameover';

export type Difficulty = 'peaceful' | 'easy' | 'normal' | 'hard' | 'nightmare';

export type GameModeId = 'classic' | 'blackout' | 'turbo' | 'one_day';

export type ItemId =
  | 'hammer'
  | 'wire_cutters'
  | 'padlock_key'
  | 'master_key'
  | 'decoy_vase'
  | 'fuse'
  | 'crowbar'
  | 'clock_cog'
  | 'stun_bow'
  | 'steam_valve'
  | 'chemical_acid'
  | 'car_fuel'
  | 'car_key'
  | 'car_battery'
  | 'cursed_idol';

export type LockId = 'plank' | 'wire' | 'padlock' | 'master';

export type EscapeRouteId = 'door' | 'car';

export type PlayerSkinId = 'classic' | 'crimson' | 'hazmat' | 'shadow';

export type ShopItemId =
  | 'hijab'
  | 'perk_speed'
  | 'perk_backpack'
  | 'perk_starter_vase'
  | 'skin_crimson'
  | 'skin_hazmat'
  | 'skin_shadow';

export interface PlayerPerks {
  speedBoost: boolean;
  extraSlot: boolean;
  starterVase: boolean;
}

export type QuickPingId = 'granny_here' | 'found_key' | 'need_help' | 'rescue_me';

export type MissionTargetId =
  | 'breaker_box'
  | 'electronic_safe'
  | 'nailed_crate'
  | 'grandfather_clock'
  | 'boiler_unit'
  | 'rusted_chest'
  | 'lore_note'
  | 'escape_car'
  | 'garage_switch'
  | 'prison_cage'
  | 'easter_portrait'
  | 'easter_bell'
  | 'easter_altar';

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
  floor: -1 | 0 | 1;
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
  floor: -1 | 0 | 1;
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
  revealed: boolean;
}

export interface MissionInteractableDef {
  id: MissionTargetId;
  nameAr: string;
  floor: -1 | 0 | 1;
  x: number;
  y: number;
  z: number;
}

export interface MissionProgress {
  fuseInstalled: boolean;
  safeOpened: boolean;
  crateOpened: boolean;
  clockFixed: boolean;
  boilerFixed: boolean;
  chestMelted: boolean;
  loreFound: boolean;
  easterPortrait: boolean;
  easterBellCount: number;
  easterCompleted: boolean;
  grannyStunCount: number;
}

export interface CarEscapeProgress {
  batteryInstalled: boolean;
  fueled: boolean;
  keyInserted: boolean;
  garageDoorOpen: boolean;
}

export interface BearTrap {
  id: string;
  floor: -1 | 0 | 1;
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
  secondaryItem: ItemId | null;
  flashlightOn: boolean;
  bowCooldown: number;
  trappedTimer: number;
  isCaged: boolean;
  cagedTimer: number;
  isDowned: boolean;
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
  lastChaseX: number;
  lastChaseY: number;
  lastChaseZ: number;
  hasChaseTrail: boolean;
  trapCooldown: number;
  stuckTimer: number;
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
  gameMode: GameModeId;
  day: number;
  maxDays: number;
  elapsedSeconds: number;
  outcome: 'none' | 'escaped' | 'caught_final';
  escapeRouteUsed: 'none' | EscapeRouteId;
  preferredRoute: EscapeRouteId;
  onlineMode: boolean;
  anyTeammateCaged: boolean;
  activePerks: PlayerPerks;
  jumpscareTimer: number;
  day5CutsceneTimer: number;
  dayTransitionTimer: number;
  dayTransitionMessage: string;
  readingLore: boolean;
  player: PlayerState;
  granny: GrannyState;
  locks: LockStatus;
  car: CarEscapeProgress;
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
  gameMode: GameModeId;
  day: number;
  maxDays: number;
  elapsedSeconds: number;
  outcome: 'none' | 'escaped' | 'caught_final';
  escapeRouteUsed: 'none' | EscapeRouteId;
  preferredRoute: EscapeRouteId;
  onlineMode: boolean;
  isCaged: boolean;
  cagedRemaining: number;
  isDowned: boolean;
  anyTeammateCaged: boolean;
  jumpscareActive: boolean;
  day5CutsceneActive: boolean;
  day5CutsceneProgress: number; // 0..1
  dayTransitionActive: boolean;
  dayTransitionMessage: string;
  readingLore: boolean;
  playerFloor: -1 | 1 | 2;
  heldItem: ItemId | null;
  secondaryItem: ItemId | null;
  extraSlotEnabled: boolean;
  speedBoostEnabled: boolean;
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
  car: CarEscapeProgress;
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
    | 'swap'
    | 'door'
    | 'unlock'
    | 'lock_rattle'
    | 'hide_enter'
    | 'hide_exit'
    | 'trap_snap'
    | 'trap_place'
    | 'granny_alert'
    | 'granny_stun'
    | 'bow_shot'
    | 'mission_step'
    | 'easter_bell'
    | 'car_step'
    | 'caged'
    | 'rescue'
    | 'lore_open'
    | 'jumpscare'
    | 'escape'
    | 'flashlight';
  x?: number;
  y?: number;
  z?: number;
  lockId?: LockId;
  itemId?: ItemId;
  missionId?: MissionTargetId;
  carStepId?: 'battery' | 'fuel' | 'key' | 'garage_door';
  route?: EscapeRouteId;
}
