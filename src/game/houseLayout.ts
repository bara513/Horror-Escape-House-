import type {
  AABB,
  BearTrap,
  Difficulty,
  DifficultyConfig,
  DoorDef,
  HidingSpotDef,
  ItemId,
  Vec2,
  WorldItem,
} from './types';

export const HOUSE_HALF_SIZE = 12;
export const WALL_HEIGHT = 3.5;
export const PLAYER_RADIUS = 0.36;
export const GRANNY_RADIUS = 0.4;

export const DIFFICULTY_CONFIGS: Record<Difficulty, DifficultyConfig> = {
  easy: {
    id: 'easy',
    labelAr: 'سهل',
    grannyPatrolSpeed: 2.0,
    grannyChaseSpeed: 3.15,
    sightRange: 10.5,
    sightFovCos: 0.45,
    hearingMultiplier: 0.78,
    trapCount: 1,
  },
  normal: {
    id: 'normal',
    labelAr: 'عادي',
    grannyPatrolSpeed: 2.45,
    grannyChaseSpeed: 3.75,
    sightRange: 13.0,
    sightFovCos: 0.38,
    hearingMultiplier: 1.0,
    trapCount: 2,
  },
  hard: {
    id: 'hard',
    labelAr: 'صعب',
    grannyPatrolSpeed: 2.85,
    grannyChaseSpeed: 4.3,
    sightRange: 15.5,
    sightFovCos: 0.3,
    hearingMultiplier: 1.25,
    trapCount: 3,
  },
};

export const ITEM_CATALOG: Record<ItemId, { nameAr: string; hintAr: string }> = {
  hammer: {
    nameAr: 'المطرقة',
    hintAr: 'تُستخدم لكسر اللوح الخشبي على الباب الرئيسي',
  },
  wire_cutters: {
    nameAr: 'قاطع الأسلاك',
    hintAr: 'يُستخدم لقطع القفل الكهربائي على الباب الرئيسي',
  },
  padlock_key: {
    nameAr: 'مفتاح القفل النحاسي',
    hintAr: 'يفتح القفل النحاسي الثقيل على الباب الرئيسي',
  },
  master_key: {
    nameAr: 'المفتاح الرئيسي',
    hintAr: 'يفتح الترباس الأخير للهروب من المنزل',
  },
  decoy_vase: {
    nameAr: 'مزهرية قديمة',
    hintAr: 'ألقِها لإحداث ضجيج يشتت انتباه الجدة',
  },
};

// Static walls & solid furniture colliders (all corridors/doors >= 2.2m wide)
export const STATIC_COLLIDERS: AABB[] = [
  // Outer Perimeter Walls
  { id: 'wall_n', minX: -12.2, maxX: 12.2, minZ: -12.2, maxZ: -11.8, height: WALL_HEIGHT, materialType: 'wall', blocksSight: true },
  { id: 'wall_w', minX: -12.2, maxX: -11.8, minZ: -12.0, maxZ: 12.0, height: WALL_HEIGHT, materialType: 'wall', blocksSight: true },
  { id: 'wall_e', minX: 11.8, maxX: 12.2, minZ: -12.0, maxZ: 12.0, height: WALL_HEIGHT, materialType: 'wall', blocksSight: true },
  // South outer wall split for Front Exit doorway [-1.3, 1.3]
  { id: 'wall_s_w', minX: -12.2, maxX: -1.3, minZ: 11.8, maxZ: 12.2, height: WALL_HEIGHT, materialType: 'wall', blocksSight: true },
  { id: 'wall_s_e', minX: 1.3, maxX: 12.2, minZ: 11.8, maxZ: 12.2, height: WALL_HEIGHT, materialType: 'wall', blocksSight: true },

  // West Spine Wall (x = -3.6) separating Bedroom/Living/Study from Main Hallway
  // Doorways: Bedroom [-9.6, -7.4], Living [-1.1, 1.1], Study [6.4, 8.6]
  { id: 'wall_west_1', minX: -3.75, maxX: -3.45, minZ: -11.8, maxZ: -9.6, height: WALL_HEIGHT, materialType: 'wall', blocksSight: true },
  { id: 'wall_west_2', minX: -3.75, maxX: -3.45, minZ: -7.4, maxZ: -1.1, height: WALL_HEIGHT, materialType: 'wall', blocksSight: true },
  { id: 'wall_west_3', minX: -3.75, maxX: -3.45, minZ: 1.1, maxZ: 6.4, height: WALL_HEIGHT, materialType: 'wall', blocksSight: true },
  { id: 'wall_west_4', minX: -3.75, maxX: -3.45, minZ: 8.6, maxZ: 11.8, height: WALL_HEIGHT, materialType: 'wall', blocksSight: true },

  // West Wing Room Dividers
  // Bedroom / Living divider at z = -4.0 (solid)
  { id: 'div_bed_liv', minX: -11.8, maxX: -3.75, minZ: -4.15, maxZ: -3.85, height: WALL_HEIGHT, materialType: 'wall', blocksSight: true },
  // Living / Study divider at z = 4.0 with doorway [-8.6, -6.4]
  { id: 'div_liv_stu_1', minX: -11.8, maxX: -8.6, minZ: 3.85, maxZ: 4.15, height: WALL_HEIGHT, materialType: 'wall', blocksSight: true },
  { id: 'div_liv_stu_2', minX: -6.4, maxX: -3.75, minZ: 3.85, maxZ: 4.15, height: WALL_HEIGHT, materialType: 'wall', blocksSight: true },

  // East Spine Wall (x = 3.6) separating Kitchen/Storage/FuseRoom from Main Hallway
  // Doorways: Kitchen [-8.6, -6.4], Storage [-0.5, 1.7], FuseRoom [6.8, 9.0]
  { id: 'wall_east_1', minX: 3.45, maxX: 3.75, minZ: -11.8, maxZ: -8.6, height: WALL_HEIGHT, materialType: 'wall', blocksSight: true },
  { id: 'wall_east_2', minX: 3.45, maxX: 3.75, minZ: -6.4, maxZ: -0.5, height: WALL_HEIGHT, materialType: 'wall', blocksSight: true },
  { id: 'wall_east_3', minX: 3.45, maxX: 3.75, minZ: 1.7, maxZ: 6.8, height: WALL_HEIGHT, materialType: 'wall', blocksSight: true },
  { id: 'wall_east_4', minX: 3.45, maxX: 3.75, minZ: 9.0, maxZ: 11.8, height: WALL_HEIGHT, materialType: 'wall', blocksSight: true },

  // East Wing Room Dividers
  // Kitchen / Storage divider at z = -3.0 with doorway [6.5, 8.7]
  { id: 'div_kit_sto_1', minX: 3.75, maxX: 6.5, minZ: -3.15, maxZ: -2.85, height: WALL_HEIGHT, materialType: 'wall', blocksSight: true },
  { id: 'div_kit_sto_2', minX: 8.7, maxX: 11.8, minZ: -3.15, maxZ: -2.85, height: WALL_HEIGHT, materialType: 'wall', blocksSight: true },
  // Storage / FuseRoom divider at z = 4.5 with doorway [6.5, 8.7]
  { id: 'div_sto_fus_1', minX: 3.75, maxX: 6.5, minZ: 4.35, maxZ: 4.65, height: WALL_HEIGHT, materialType: 'wall', blocksSight: true },
  { id: 'div_sto_fus_2', minX: 8.7, maxX: 11.8, minZ: 4.35, maxZ: 4.65, height: WALL_HEIGHT, materialType: 'wall', blocksSight: true },

  // Furniture Colliders (solid props grounded on y=0)
  // Bedroom: Bed (north wall), Nightstand
  { id: 'furn_bed_1', minX: -11.3, maxX: -9.0, minZ: -11.6, maxZ: -10.1, height: 0.9, materialType: 'furniture', blocksSight: false },
  { id: 'furn_nightstand', minX: -7.5, maxX: -6.4, minZ: -11.7, maxZ: -10.8, height: 0.78, materialType: 'wood', blocksSight: false },

  // Living Room: Fireplace (west wall), Sofa, Closet
  { id: 'furn_fireplace', minX: -11.8, maxX: -10.7, minZ: -1.4, maxZ: 1.4, height: 2.3, materialType: 'stone', blocksSight: true },
  { id: 'furn_sofa', minX: -8.3, maxX: -7.1, minZ: -1.4, maxZ: 1.4, height: 0.95, materialType: 'furniture', blocksSight: false },
  { id: 'furn_closet_liv', minX: -11.6, maxX: -10.2, minZ: 2.3, maxZ: 3.6, height: 2.2, materialType: 'wood', blocksSight: true },
  { id: 'furn_coffee_table', minX: -6.4, maxX: -5.1, minZ: 2.0, maxZ: 3.2, height: 0.72, materialType: 'wood', blocksSight: false },

  // Study: Desk
  { id: 'furn_study_desk', minX: -9.7, maxX: -7.3, minZ: 8.8, maxZ: 10.1, height: 0.8, materialType: 'wood', blocksSight: false },
  { id: 'furn_bookshelf', minX: -11.7, maxX: -10.8, minZ: 6.2, maxZ: 9.8, height: 2.3, materialType: 'wood', blocksSight: true },

  // Kitchen: Dining Table & East Counter
  { id: 'furn_kitchen_table', minX: 6.6, maxX: 8.6, minZ: -8.3, maxZ: -6.5, height: 0.8, materialType: 'wood', blocksSight: false },
  { id: 'furn_kitchen_counter', minX: 10.7, maxX: 11.7, minZ: -10.8, maxZ: -4.4, height: 0.95, materialType: 'wood', blocksSight: false },

  // Storage: Crates & Closet
  { id: 'furn_storage_crates', minX: 8.6, maxX: 10.8, minZ: -2.0, maxZ: -0.3, height: 0.92, materialType: 'wood', blocksSight: false },
  { id: 'furn_closet_sto', minX: 10.2, maxX: 11.6, minZ: 2.5, maxZ: 4.1, height: 2.2, materialType: 'wood', blocksSight: true },

  // Fuse Room: Workbench & Cot Bed
  { id: 'furn_workbench', minX: 6.8, maxX: 9.2, minZ: 10.4, maxZ: 11.6, height: 0.84, materialType: 'wood', blocksSight: false },
  { id: 'furn_bed_2', minX: 9.8, maxX: 11.6, minZ: 8.8, maxZ: 11.2, height: 0.85, materialType: 'furniture', blocksSight: false },

  // Main Hallway: Grandfather Clock & Side Table
  { id: 'furn_hall_clock', minX: -3.3, maxX: -2.5, minZ: -11.5, maxZ: -10.7, height: 2.35, materialType: 'wood', blocksSight: true },
  { id: 'furn_hall_table', minX: -3.4, maxX: -2.4, minZ: -2.7, maxZ: -1.3, height: 0.8, materialType: 'wood', blocksSight: false },
];

export const HIDING_SPOTS: HidingSpotDef[] = [
  {
    id: 'hide_bed_bedroom',
    type: 'bed',
    labelAr: 'تحت السرير',
    x: -10.1,
    z: -10.8,
    exitX: -8.3,
    exitZ: -10.4,
    lookYaw: -Math.PI * 0.65,
  },
  {
    id: 'hide_closet_living',
    type: 'closet',
    labelAr: 'خزانة المعيشة',
    x: -10.9,
    z: 2.95,
    exitX: -9.3,
    exitZ: 2.95,
    lookYaw: -Math.PI / 2,
  },
  {
    id: 'hide_closet_storage',
    type: 'closet',
    labelAr: 'خزانة المخزن',
    x: 10.9,
    z: 3.3,
    exitX: 9.2,
    exitZ: 3.3,
    lookYaw: Math.PI / 2,
  },
  {
    id: 'hide_bed_fuse',
    type: 'bed',
    labelAr: 'تحت السرير الحديدي',
    x: 10.7,
    z: 10.0,
    exitX: 9.0,
    exitZ: 9.6,
    lookYaw: Math.PI * 0.65,
  },
];

export function createInitialDoors(): DoorDef[] {
  return [
    {
      id: 'door_bedroom',
      labelAr: 'باب غرفة النوم',
      x: -3.6,
      z: -8.5,
      axis: 'z',
      width: 2.2,
      hingeSign: 1,
      isOpen: false,
      openProgress: 0,
    },
    {
      id: 'door_living',
      labelAr: 'باب غرفة المعيشة',
      x: -3.6,
      z: 0.0,
      axis: 'z',
      width: 2.2,
      hingeSign: 1,
      isOpen: false,
      openProgress: 0,
    },
    {
      id: 'door_study',
      labelAr: 'باب غرفة الدراسة',
      x: -3.6,
      z: 7.5,
      axis: 'z',
      width: 2.2,
      hingeSign: 1,
      isOpen: false,
      openProgress: 0,
    },
    {
      id: 'door_kitchen',
      labelAr: 'باب المطبخ',
      x: 3.6,
      z: -7.5,
      axis: 'z',
      width: 2.2,
      hingeSign: -1,
      isOpen: false,
      openProgress: 0,
    },
    {
      id: 'door_storage',
      labelAr: 'باب المخزن',
      x: 3.6,
      z: 0.6,
      axis: 'z',
      width: 2.2,
      hingeSign: -1,
      isOpen: false,
      openProgress: 0,
    },
    {
      id: 'door_fuse',
      labelAr: 'باب جناح القبو',
      x: 3.6,
      z: 7.9,
      axis: 'z',
      width: 2.2,
      hingeSign: -1,
      isOpen: false,
      openProgress: 0,
    },
    {
      id: 'door_front_exit',
      labelAr: 'الباب الرئيسي للهروب',
      x: 0.0,
      z: 11.9,
      axis: 'x',
      width: 2.6,
      hingeSign: 1,
      isOpen: false,
      openProgress: 0,
      isFrontExit: true,
    },
  ];
}

export function createInitialItems(): WorldItem[] {
  return [
    {
      uid: 'item_hammer',
      itemId: 'hammer',
      nameAr: ITEM_CATALOG.hammer.nameAr,
      hintAr: ITEM_CATALOG.hammer.hintAr,
      x: 9.3,
      y: 0.94,
      z: -1.1,
      pickedUp: false,
    },
    {
      uid: 'item_wire_cutters',
      itemId: 'wire_cutters',
      nameAr: ITEM_CATALOG.wire_cutters.nameAr,
      hintAr: ITEM_CATALOG.wire_cutters.hintAr,
      x: 7.6,
      y: 0.82,
      z: -7.4,
      pickedUp: false,
    },
    {
      uid: 'item_padlock_key',
      itemId: 'padlock_key',
      nameAr: ITEM_CATALOG.padlock_key.nameAr,
      hintAr: ITEM_CATALOG.padlock_key.hintAr,
      x: -8.5,
      y: 0.82,
      z: 9.4,
      pickedUp: false,
    },
    {
      uid: 'item_master_key',
      itemId: 'master_key',
      nameAr: ITEM_CATALOG.master_key.nameAr,
      hintAr: ITEM_CATALOG.master_key.hintAr,
      x: 8.0,
      y: 0.86,
      z: 10.9,
      pickedUp: false,
    },
    {
      uid: 'item_vase_hall',
      itemId: 'decoy_vase',
      nameAr: ITEM_CATALOG.decoy_vase.nameAr,
      hintAr: ITEM_CATALOG.decoy_vase.hintAr,
      x: -2.9,
      y: 0.82,
      z: -2.0,
      pickedUp: false,
    },
    {
      uid: 'item_vase_living',
      itemId: 'decoy_vase',
      nameAr: ITEM_CATALOG.decoy_vase.nameAr,
      hintAr: ITEM_CATALOG.decoy_vase.hintAr,
      x: -5.8,
      y: 0.74,
      z: 2.6,
      pickedUp: false,
    },
  ];
}

export function createInitialTraps(difficulty: Difficulty): BearTrap[] {
  const count = DIFFICULTY_CONFIGS[difficulty].trapCount;
  const candidates: BearTrap[] = [
    { id: 'trap_1', x: 0.8, z: 3.0, triggered: false, cooldown: 0 },
    { id: 'trap_2', x: 7.6, z: 2.5, triggered: false, cooldown: 0 },
    { id: 'trap_3', x: -7.5, z: 5.5, triggered: false, cooldown: 0 },
  ];
  return candidates.slice(0, count);
}

// Navigation Waypoints for Granny's BFS/A* pathfinding across every room & doorway
export interface NavNode {
  id: string;
  x: number;
  z: number;
  neighbors: string[];
}

export const NAV_GRAPH: NavNode[] = [
  { id: 'hall_n', x: 0, z: -8.5, neighbors: ['hall_m1', 'door_bed_e', 'door_kit_w'] },
  { id: 'hall_m1', x: 0, z: -4.2, neighbors: ['hall_n', 'hall_c'] },
  { id: 'hall_c', x: 0, z: 0.2, neighbors: ['hall_m1', 'hall_s1', 'door_liv_e', 'door_sto_w'] },
  { id: 'hall_s1', x: 0, z: 4.5, neighbors: ['hall_c', 'hall_s2'] },
  { id: 'hall_s2', x: 0, z: 8.2, neighbors: ['hall_s1', 'door_stu_e', 'door_fus_w'] },

  // Bedroom wing
  { id: 'door_bed_e', x: -2.4, z: -8.5, neighbors: ['hall_n', 'bed_c'] },
  { id: 'bed_c', x: -6.2, z: -8.5, neighbors: ['door_bed_e', 'bed_w'] },
  { id: 'bed_w', x: -9.2, z: -7.2, neighbors: ['bed_c'] },

  // Living wing
  { id: 'door_liv_e', x: -2.4, z: 0.0, neighbors: ['hall_c', 'liv_c'] },
  { id: 'liv_c', x: -6.2, z: 0.0, neighbors: ['door_liv_e', 'liv_s', 'liv_n'] },
  { id: 'liv_n', x: -9.5, z: -2.2, neighbors: ['liv_c'] },
  { id: 'liv_s', x: -7.5, z: 3.0, neighbors: ['liv_c', 'stu_n'] },

  // Study wing
  { id: 'door_stu_e', x: -2.4, z: 7.5, neighbors: ['hall_s2', 'stu_c'] },
  { id: 'stu_n', x: -7.5, z: 5.2, neighbors: ['liv_s', 'stu_c'] },
  { id: 'stu_c', x: -6.4, z: 7.5, neighbors: ['door_stu_e', 'stu_n', 'stu_s'] },
  { id: 'stu_s', x: -6.2, z: 10.2, neighbors: ['stu_c'] },

  // Kitchen wing
  { id: 'door_kit_w', x: 2.4, z: -7.5, neighbors: ['hall_n', 'kit_c'] },
  { id: 'kit_c', x: 5.4, z: -7.5, neighbors: ['door_kit_w', 'kit_n', 'kit_s'] },
  { id: 'kit_n', x: 8.5, z: -9.8, neighbors: ['kit_c'] },
  { id: 'kit_s', x: 7.6, z: -4.2, neighbors: ['kit_c', 'sto_n'] },

  // Storage wing
  { id: 'door_sto_w', x: 2.4, z: 0.6, neighbors: ['hall_c', 'sto_c'] },
  { id: 'sto_n', x: 7.6, z: -1.8, neighbors: ['kit_s', 'sto_c'] },
  { id: 'sto_c', x: 6.4, z: 1.2, neighbors: ['door_sto_w', 'sto_n', 'sto_s'] },
  { id: 'sto_s', x: 7.6, z: 3.3, neighbors: ['sto_c', 'fus_n'] },

  // Fuse wing
  { id: 'door_fus_w', x: 2.4, z: 7.9, neighbors: ['hall_s2', 'fus_c'] },
  { id: 'fus_n', x: 7.6, z: 5.8, neighbors: ['sto_s', 'fus_c'] },
  { id: 'fus_c', x: 6.2, z: 7.9, neighbors: ['door_fus_w', 'fus_n', 'fus_s'] },
  { id: 'fus_s', x: 5.8, z: 10.2, neighbors: ['fus_c'] },
];

export const PATROL_ROUTE: string[] = [
  'hall_c',
  'hall_s2',
  'door_fus_w',
  'fus_c',
  'sto_s',
  'sto_c',
  'kit_s',
  'kit_c',
  'hall_n',
  'hall_c',
  'door_liv_e',
  'liv_c',
  'stu_n',
  'stu_c',
  'hall_s2',
  'hall_s1',
];

export const PLAYER_SPAWN: { x: number; z: number; yaw: number } = {
  x: -8.5,
  z: -8.5,
  yaw: -Math.PI / 2, // Facing +X directly toward Bedroom doorway!
};

export const GRANNY_SPAWN: { x: number; z: number; yaw: number } = {
  x: 0.0,
  z: 7.5,
  yaw: 0, // Facing -Z up the Main Hallway, safely far from player spawn
};

export const FRONT_DOOR_LOCK_NAMES: Record<
  'plank' | 'wire' | 'padlock' | 'master',
  { nameAr: string; requiredItem: ItemId }
> = {
  plank: { nameAr: 'اللوح الخشبي', requiredItem: 'hammer' },
  wire: { nameAr: 'القفل الكهربائي', requiredItem: 'wire_cutters' },
  padlock: { nameAr: 'القفل النحاسي', requiredItem: 'padlock_key' },
  master: { nameAr: 'الترباس الرئيسي', requiredItem: 'master_key' },
};

export const VEC2_ZERO: Vec2 = { x: 0, z: 0 };
