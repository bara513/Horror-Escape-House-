import type {
  AABB,
  BearTrap,
  Difficulty,
  DifficultyConfig,
  DoorDef,
  HidingSpotDef,
  ItemId,
  MissionInteractableDef,
  Vec3,
  WorldItem,
} from './types';

export const HOUSE_HALF_SIZE = 12;
export const FLOOR_HEIGHT = 3.8; // Floor 0 at y=0, Floor 1 at y=3.8
export const WALL_HEIGHT = 3.5;
export const CEILING_TOP_Y = 7.4;
export const PLAYER_RADIUS = 0.36;
export const GRANNY_RADIUS = 0.4;

// Grand Wooden Staircase connecting Floor 0 (z=-4.2, y=0) to Floor 1 (z=-9.4, y=3.8)
export const STAIR_BOUNDS = {
  minX: -1.35,
  maxX: 1.35,
  startZ: -4.2, // Bottom (y = 0)
  endZ: -9.4,   // Top (y = 3.8)
};

export function getStairElevationAtZ(z: number): number {
  const t = (STAIR_BOUNDS.startZ - z) / (STAIR_BOUNDS.startZ - STAIR_BOUNDS.endZ);
  const clamped = Math.max(0, Math.min(1, t));
  return clamped * FLOOR_HEIGHT;
}

export function resolveActorElevation(
  x: number,
  z: number,
  currentFeetY: number,
): number {
  const inStairX = x >= STAIR_BOUNDS.minX && x <= STAIR_BOUNDS.maxX;
  const inStairZ = z <= STAIR_BOUNDS.startZ + 0.35 && z >= STAIR_BOUNDS.endZ - 0.35;

  if (inStairX && inStairZ) {
    const sy = getStairElevationAtZ(z);
    // Attach smoothly if near stair surface (from floor 0 bottom, floor 1 top, or already on stairs)
    if (Math.abs(currentFeetY - sy) < 1.25) {
      return sy;
    }
  }

  return currentFeetY >= FLOOR_HEIGHT * 0.5 ? FLOOR_HEIGHT : 0;
}

export const DIFFICULTY_CONFIGS: Record<Difficulty, DifficultyConfig> = {
  easy: {
    id: 'easy',
    labelAr: 'سهل',
    grannyPatrolSpeed: 2.0,
    grannyChaseSpeed: 3.1,
    sightRange: 10.5,
    sightFovCos: 0.45,
    hearingMultiplier: 0.78,
    trapCount: 2,
  },
  normal: {
    id: 'normal',
    labelAr: 'عادي',
    grannyPatrolSpeed: 2.45,
    grannyChaseSpeed: 3.7,
    sightRange: 13.0,
    sightFovCos: 0.38,
    hearingMultiplier: 1.0,
    trapCount: 3,
  },
  hard: {
    id: 'hard',
    labelAr: 'صعب',
    grannyPatrolSpeed: 2.85,
    grannyChaseSpeed: 4.25,
    sightRange: 15.5,
    sightFovCos: 0.3,
    hearingMultiplier: 1.25,
    trapCount: 4,
  },
};

export const ITEM_CATALOG: Record<ItemId, { nameAr: string; hintAr: string }> = {
  hammer: {
    nameAr: 'المطرقة',
    hintAr: 'تكسر اللوح الخشبي على الباب الرئيسي',
  },
  wire_cutters: {
    nameAr: 'قاطع الأسلاك',
    hintAr: 'يقطع القفل الكهربائي على الباب الرئيسي',
  },
  padlock_key: {
    nameAr: 'مفتاح القفل النحاسي',
    hintAr: 'يفتح القفل النحاسي الثقيل على الباب الرئيسي',
  },
  master_key: {
    nameAr: 'المفتاح الرئيسي',
    hintAr: 'يفتح الترباس الأخير للهروب من المنزل',
  },
  fuse: {
    nameAr: 'فيوز الكهرباء',
    hintAr: 'ركّبه في لوحة الكهرباء بالطابق الثاني لفتح الخزنة',
  },
  crowbar: {
    nameAr: 'العتلة الحديدية',
    hintAr: 'تفتح الصندوق الخشبي المغلق في المكتبة بالطابق الثاني',
  },
  clock_cog: {
    nameAr: 'ترس الساعة',
    hintAr: 'ركّبه في ساعة الجد بالرواق الأرضي لفتح الدرج السري',
  },
  stun_bow: {
    nameAr: 'قوس التخدير',
    hintAr: 'أطلق به سهم تخدير لإسقاط الجدة لمدة ٢٢ ثانية!',
  },
  decoy_vase: {
    nameAr: 'مزهرية قديمة',
    hintAr: 'ألقِها لإحداث ضجيج يشتت انتباه الجدة',
  },
};

const F0_MIN = 0;
const F0_MAX = WALL_HEIGHT;
const F1_MIN = FLOOR_HEIGHT;
const F1_MAX = FLOOR_HEIGHT + WALL_HEIGHT;

export const STATIC_COLLIDERS: AABB[] = [
  // ================= OUTER PERIMETER (BOTH FLOORS) =================
  { id: 'wall_n', minX: -12.2, maxX: 12.2, minY: 0, maxY: CEILING_TOP_Y, minZ: -12.2, maxZ: -11.8, materialType: 'wall', blocksSight: true },
  { id: 'wall_w', minX: -12.2, maxX: -11.8, minY: 0, maxY: CEILING_TOP_Y, minZ: -12.0, maxZ: 12.0, materialType: 'wall', blocksSight: true },
  { id: 'wall_e', minX: 11.8, maxX: 12.2, minY: 0, maxY: CEILING_TOP_Y, minZ: -12.0, maxZ: 12.0, materialType: 'wall', blocksSight: true },
  // South wall Floor 0 split for Front Exit doorway [-1.3, 1.3]
  { id: 'wall_s_w_f0', minX: -12.2, maxX: -1.3, minY: F0_MIN, maxY: F0_MAX, minZ: 11.8, maxZ: 12.2, materialType: 'wall', blocksSight: true },
  { id: 'wall_s_e_f0', minX: 1.3, maxX: 12.2, minY: F0_MIN, maxY: F0_MAX, minZ: 11.8, maxZ: 12.2, materialType: 'wall', blocksSight: true },
  // South wall Floor 1 solid
  { id: 'wall_s_f1', minX: -12.2, maxX: 12.2, minY: F1_MIN, maxY: F1_MAX, minZ: 11.8, maxZ: 12.2, materialType: 'wall', blocksSight: true },

  // ================= STAIRCASE SIDE GUARD WALLS & RAILINGS =================
  // Keep actors from falling through the side of stairs or stairwell opening on Floor 1
  { id: 'stair_rail_w', minX: -1.52, maxX: -1.35, minY: F0_MIN, maxY: F1_MIN + 1.15, minZ: -9.5, maxZ: -4.2, materialType: 'wood', blocksSight: false },
  { id: 'stair_rail_e', minX: 1.35, maxX: 1.52, minY: F0_MIN, maxY: F1_MIN + 1.15, minZ: -9.5, maxZ: -4.2, materialType: 'wood', blocksSight: false },
  { id: 'stair_rail_s_f1', minX: -1.52, maxX: 1.52, minY: F1_MIN, maxY: F1_MIN + 1.15, minZ: -4.2, maxZ: -3.98, materialType: 'wood', blocksSight: false },

  // ================= FLOOR 0 INTERIOR WALLS =================
  // West Spine Wall (x = -3.6): Doorways Bedroom [-9.6, -7.4], Living [-1.1, 1.1], Study [6.4, 8.6]
  { id: 'f0_west_1', minX: -3.75, maxX: -3.45, minY: F0_MIN, maxY: F0_MAX, minZ: -11.8, maxZ: -9.6, materialType: 'wall', blocksSight: true },
  { id: 'f0_west_2', minX: -3.75, maxX: -3.45, minY: F0_MIN, maxY: F0_MAX, minZ: -7.4, maxZ: -1.1, materialType: 'wall', blocksSight: true },
  { id: 'f0_west_3', minX: -3.75, maxX: -3.45, minY: F0_MIN, maxY: F0_MAX, minZ: 1.1, maxZ: 6.4, materialType: 'wall', blocksSight: true },
  { id: 'f0_west_4', minX: -3.75, maxX: -3.45, minY: F0_MIN, maxY: F0_MAX, minZ: 8.6, maxZ: 11.8, materialType: 'wall', blocksSight: true },

  // Floor 0 West Wing Dividers
  { id: 'f0_div_bed_liv', minX: -11.8, maxX: -3.75, minY: F0_MIN, maxY: F0_MAX, minZ: -4.15, maxZ: -3.85, materialType: 'wall', blocksSight: true },
  { id: 'f0_div_liv_stu_1', minX: -11.8, maxX: -8.6, minY: F0_MIN, maxY: F0_MAX, minZ: 3.85, maxZ: 4.15, materialType: 'wall', blocksSight: true },
  { id: 'f0_div_liv_stu_2', minX: -6.4, maxX: -3.75, minY: F0_MIN, maxY: F0_MAX, minZ: 3.85, maxZ: 4.15, materialType: 'wall', blocksSight: true },

  // East Spine Wall (x = 3.6): Doorways Kitchen [-8.6, -6.4], Storage [-0.5, 1.7], FuseRoom [6.8, 9.0]
  { id: 'f0_east_1', minX: 3.45, maxX: 3.75, minY: F0_MIN, maxY: F0_MAX, minZ: -11.8, maxZ: -8.6, materialType: 'wall', blocksSight: true },
  { id: 'f0_east_2', minX: 3.45, maxX: 3.75, minY: F0_MIN, maxY: F0_MAX, minZ: -6.4, maxZ: -0.5, materialType: 'wall', blocksSight: true },
  { id: 'f0_east_3', minX: 3.45, maxX: 3.75, minY: F0_MIN, maxY: F0_MAX, minZ: 1.7, maxZ: 6.8, materialType: 'wall', blocksSight: true },
  { id: 'f0_east_4', minX: 3.45, maxX: 3.75, minY: F0_MIN, maxY: F0_MAX, minZ: 9.0, maxZ: 11.8, materialType: 'wall', blocksSight: true },

  // Floor 0 East Wing Dividers
  { id: 'f0_div_kit_sto_1', minX: 3.75, maxX: 6.5, minY: F0_MIN, maxY: F0_MAX, minZ: -3.15, maxZ: -2.85, materialType: 'wall', blocksSight: true },
  { id: 'f0_div_kit_sto_2', minX: 8.7, maxX: 11.8, minY: F0_MIN, maxY: F0_MAX, minZ: -3.15, maxZ: -2.85, materialType: 'wall', blocksSight: true },
  { id: 'f0_div_sto_fus_1', minX: 3.75, maxX: 6.5, minY: F0_MIN, maxY: F0_MAX, minZ: 4.35, maxZ: 4.65, materialType: 'wall', blocksSight: true },
  { id: 'f0_div_sto_fus_2', minX: 8.7, maxX: 11.8, minY: F0_MIN, maxY: F0_MAX, minZ: 4.35, maxZ: 4.65, materialType: 'wall', blocksSight: true },

  // ================= FLOOR 1 INTERIOR WALLS =================
  // West Spine Wall Floor 1 (x = -3.6): Doorways Attic [-7.5, -5.3], MasterSuite [3.5, 5.7]
  { id: 'f1_west_1', minX: -3.75, maxX: -3.45, minY: F1_MIN, maxY: F1_MAX, minZ: -11.8, maxZ: -7.5, materialType: 'wall', blocksSight: true },
  { id: 'f1_west_2', minX: -3.75, maxX: -3.45, minY: F1_MIN, maxY: F1_MAX, minZ: -5.3, maxZ: 3.5, materialType: 'wall', blocksSight: true },
  { id: 'f1_west_3', minX: -3.75, maxX: -3.45, minY: F1_MIN, maxY: F1_MAX, minZ: 5.7, maxZ: 11.8, materialType: 'wall', blocksSight: true },

  // Attic / MasterSuite Divider at z = -1.5 with doorway [-8.6, -6.4]
  { id: 'f1_div_att_mas_1', minX: -11.8, maxX: -8.6, minY: F1_MIN, maxY: F1_MAX, minZ: -1.65, maxZ: -1.35, materialType: 'wall', blocksSight: true },
  { id: 'f1_div_att_mas_2', minX: -6.4, maxX: -3.75, minY: F1_MIN, maxY: F1_MAX, minZ: -1.65, maxZ: -1.35, materialType: 'wall', blocksSight: true },

  // East Spine Wall Floor 1 (x = 3.6): Doorways Library [-7.5, -5.3], Armory [5.5, 7.7]
  { id: 'f1_east_1', minX: 3.45, maxX: 3.75, minY: F1_MIN, maxY: F1_MAX, minZ: -11.8, maxZ: -7.5, materialType: 'wall', blocksSight: true },
  { id: 'f1_east_2', minX: 3.45, maxX: 3.75, minY: F1_MIN, maxY: F1_MAX, minZ: -5.3, maxZ: 5.5, materialType: 'wall', blocksSight: true },
  { id: 'f1_east_3', minX: 3.45, maxX: 3.75, minY: F1_MIN, maxY: F1_MAX, minZ: 7.7, maxZ: 11.8, materialType: 'wall', blocksSight: true },

  // Library / Armory Divider at z = 1.5 with doorway [6.5, 8.7]
  { id: 'f1_div_lib_arm_1', minX: 3.75, maxX: 6.5, minY: F1_MIN, maxY: F1_MAX, minZ: 1.35, maxZ: 1.65, materialType: 'wall', blocksSight: true },
  { id: 'f1_div_lib_arm_2', minX: 8.7, maxX: 11.8, minY: F1_MIN, maxY: F1_MAX, minZ: 1.35, maxZ: 1.65, materialType: 'wall', blocksSight: true },

  // ================= FLOOR 0 FURNITURE =================
  { id: 'furn_bed_1', minX: -11.3, maxX: -9.0, minY: F0_MIN, maxY: 0.9, minZ: -11.6, maxZ: -10.1, materialType: 'furniture', blocksSight: false },
  { id: 'furn_nightstand', minX: -7.5, maxX: -6.4, minY: F0_MIN, maxY: 0.78, minZ: -11.7, maxZ: -10.8, materialType: 'wood', blocksSight: false },
  { id: 'furn_fireplace', minX: -11.8, maxX: -10.7, minY: F0_MIN, maxY: 2.3, minZ: -1.4, maxZ: 1.4, materialType: 'stone', blocksSight: true },
  { id: 'furn_sofa', minX: -8.3, maxX: -7.1, minY: F0_MIN, maxY: 0.95, minZ: -1.4, maxZ: 1.4, materialType: 'furniture', blocksSight: false },
  { id: 'furn_closet_liv', minX: -11.6, maxX: -10.2, minY: F0_MIN, maxY: 2.2, minZ: 2.3, maxZ: 3.6, materialType: 'wood', blocksSight: true },
  { id: 'furn_coffee_table', minX: -6.4, maxX: -5.1, minY: F0_MIN, maxY: 0.72, minZ: 2.0, maxZ: 3.2, materialType: 'wood', blocksSight: false },
  { id: 'furn_study_desk', minX: -9.7, maxX: -7.3, minY: F0_MIN, maxY: 0.8, minZ: 8.8, maxZ: 10.1, materialType: 'wood', blocksSight: false },
  { id: 'furn_bookshelf', minX: -11.7, maxX: -10.8, minY: F0_MIN, maxY: 2.3, minZ: 6.2, maxZ: 9.8, materialType: 'wood', blocksSight: true },
  { id: 'furn_kitchen_table', minX: 6.6, maxX: 8.6, minY: F0_MIN, maxY: 0.8, minZ: -8.3, maxZ: -6.5, materialType: 'wood', blocksSight: false },
  { id: 'furn_kitchen_counter', minX: 10.7, maxX: 11.7, minY: F0_MIN, maxY: 0.95, minZ: -10.8, maxZ: -4.4, materialType: 'wood', blocksSight: false },
  { id: 'furn_storage_crates', minX: 8.6, maxX: 10.8, minY: F0_MIN, maxY: 0.92, minZ: -2.0, maxZ: -0.3, materialType: 'wood', blocksSight: false },
  { id: 'furn_closet_sto', minX: 10.2, maxX: 11.6, minY: F0_MIN, maxY: 2.2, minZ: 2.5, maxZ: 4.1, materialType: 'wood', blocksSight: true },
  { id: 'furn_workbench', minX: 6.8, maxX: 9.2, minY: F0_MIN, maxY: 0.84, minZ: 10.4, maxZ: 11.6, materialType: 'wood', blocksSight: false },
  { id: 'furn_bed_2', minX: 9.8, maxX: 11.6, minY: F0_MIN, maxY: 0.85, minZ: 8.8, maxZ: 11.2, materialType: 'furniture', blocksSight: false },
  { id: 'furn_hall_clock', minX: -3.3, maxX: -2.4, minY: F0_MIN, maxY: 2.4, minZ: -11.5, maxZ: -10.6, materialType: 'wood', blocksSight: true },
  { id: 'furn_hall_table', minX: -3.4, maxX: -2.4, minY: F0_MIN, maxY: 0.8, minZ: -2.7, maxZ: -1.3, materialType: 'wood', blocksSight: false },

  // ================= FLOOR 1 FURNITURE & MISSION OBJECTS =================
  // Attic: Closet + Breaker Box wall unit
  { id: 'f1_closet_attic', minX: -11.6, maxX: -10.2, minY: F1_MIN, maxY: F1_MIN + 2.2, minZ: -10.6, maxZ: -9.2, materialType: 'wood', blocksSight: true },
  { id: 'f1_breaker_box', minX: -11.75, maxX: -10.9, minY: F1_MIN, maxY: F1_MIN + 2.1, minZ: -4.4, maxZ: -3.0, materialType: 'metal', blocksSight: false },

  // Master Suite: Master Bed, Vanity Table, Electronic Safe
  { id: 'f1_master_bed', minX: -11.4, maxX: -9.1, minY: F1_MIN, maxY: F1_MIN + 0.9, minZ: 8.8, maxZ: 10.3, materialType: 'furniture', blocksSight: false },
  { id: 'f1_vanity_table', minX: -10.6, maxX: -9.0, minY: F1_MIN, maxY: F1_MIN + 0.82, minZ: 5.7, maxZ: 7.3, materialType: 'wood', blocksSight: false },
  { id: 'f1_electronic_safe', minX: -11.6, maxX: -10.4, minY: F1_MIN, maxY: F1_MIN + 1.35, minZ: 1.8, maxZ: 3.1, materialType: 'metal', blocksSight: true },

  // Secret Library: Bookshelves + Nailed Mission Crate
  { id: 'f1_lib_shelf_1', minX: 10.7, maxX: 11.7, minY: F1_MIN, maxY: F1_MIN + 2.4, minZ: -10.5, maxZ: -6.5, materialType: 'wood', blocksSight: true },
  { id: 'f1_nailed_crate', minX: 8.2, maxX: 9.7, minY: F1_MIN, maxY: F1_MIN + 1.0, minZ: -3.8, maxZ: -2.3, materialType: 'wood', blocksSight: false },

  // Armory: Weapon Table + Closet
  { id: 'f1_armory_table', minX: 7.8, maxX: 9.8, minY: F1_MIN, maxY: F1_MIN + 0.84, minZ: 7.5, maxZ: 9.0, materialType: 'wood', blocksSight: false },
  { id: 'f1_closet_armory', minX: 10.2, maxX: 11.6, minY: F1_MIN, maxY: F1_MIN + 2.2, minZ: 10.1, maxZ: 11.5, materialType: 'wood', blocksSight: true },
];

export const HIDING_SPOTS: HidingSpotDef[] = [
  {
    id: 'hide_bed_bedroom',
    type: 'bed',
    labelAr: 'تحت سرير غرفة النوم',
    floor: 0,
    x: -10.1,
    y: 0,
    z: -10.8,
    exitX: -8.3,
    exitY: 0,
    exitZ: -10.4,
    lookYaw: -Math.PI * 0.65,
  },
  {
    id: 'hide_closet_living',
    type: 'closet',
    labelAr: 'خزانة المعيشة',
    floor: 0,
    x: -10.9,
    y: 0,
    z: 2.95,
    exitX: -9.3,
    exitY: 0,
    exitZ: 2.95,
    lookYaw: -Math.PI / 2,
  },
  {
    id: 'hide_closet_storage',
    type: 'closet',
    labelAr: 'خزانة المخزن',
    floor: 0,
    x: 10.9,
    y: 0,
    z: 3.3,
    exitX: 9.2,
    exitY: 0,
    exitZ: 3.3,
    lookYaw: Math.PI / 2,
  },
  {
    id: 'hide_bed_fuse',
    type: 'bed',
    labelAr: 'تحت السرير الحديدي',
    floor: 0,
    x: 10.7,
    y: 0,
    z: 10.0,
    exitX: 9.0,
    exitY: 0,
    exitZ: 9.6,
    lookYaw: Math.PI * 0.65,
  },
  {
    id: 'hide_closet_attic',
    type: 'closet',
    labelAr: 'خزانة العلية',
    floor: 1,
    x: -10.9,
    y: FLOOR_HEIGHT,
    z: -9.9,
    exitX: -9.2,
    exitY: FLOOR_HEIGHT,
    exitZ: -9.9,
    lookYaw: -Math.PI / 2,
  },
  {
    id: 'hide_bed_master',
    type: 'bed',
    labelAr: 'تحت سرير الجناح',
    floor: 1,
    x: -10.2,
    y: FLOOR_HEIGHT,
    z: 9.55,
    exitX: -8.3,
    exitY: FLOOR_HEIGHT,
    exitZ: 9.55,
    lookYaw: -Math.PI / 2,
  },
  {
    id: 'hide_closet_armory',
    type: 'closet',
    labelAr: 'خزانة غرفة الأسلحة',
    floor: 1,
    x: 10.9,
    y: FLOOR_HEIGHT,
    z: 10.8,
    exitX: 9.2,
    exitY: FLOOR_HEIGHT,
    exitZ: 10.8,
    lookYaw: Math.PI / 2,
  },
];

export const MISSION_INTERACTABLES: MissionInteractableDef[] = [
  {
    id: 'breaker_box',
    nameAr: 'لوحة الكهرباء',
    floor: 1,
    x: -11.2,
    y: FLOOR_HEIGHT + 1.3,
    z: -3.7,
  },
  {
    id: 'electronic_safe',
    nameAr: 'الخزنة الإلكترونية',
    floor: 1,
    x: -10.9,
    y: FLOOR_HEIGHT + 0.8,
    z: 2.45,
  },
  {
    id: 'nailed_crate',
    nameAr: 'الصندوق المغلق',
    floor: 1,
    x: 8.95,
    y: FLOOR_HEIGHT + 0.55,
    z: -3.05,
  },
  {
    id: 'grandfather_clock',
    nameAr: 'ساعة الجد',
    floor: 0,
    x: -2.85,
    y: 1.1,
    z: -11.0,
  },
];

export function createInitialDoors(): DoorDef[] {
  return [
    // Floor 0 doors
    { id: 'door_bedroom', labelAr: 'باب غرفة النوم', floor: 0, x: -3.6, y: 0, z: -8.5, axis: 'z', width: 2.2, hingeSign: 1, isOpen: false, openProgress: 0 },
    { id: 'door_living', labelAr: 'باب غرفة المعيشة', floor: 0, x: -3.6, y: 0, z: 0.0, axis: 'z', width: 2.2, hingeSign: 1, isOpen: false, openProgress: 0 },
    { id: 'door_study', labelAr: 'باب غرفة الدراسة', floor: 0, x: -3.6, y: 0, z: 7.5, axis: 'z', width: 2.2, hingeSign: 1, isOpen: false, openProgress: 0 },
    { id: 'door_kitchen', labelAr: 'باب المطبخ', floor: 0, x: 3.6, y: 0, z: -7.5, axis: 'z', width: 2.2, hingeSign: -1, isOpen: false, openProgress: 0 },
    { id: 'door_storage', labelAr: 'باب المخزن', floor: 0, x: 3.6, y: 0, z: 0.6, axis: 'z', width: 2.2, hingeSign: -1, isOpen: false, openProgress: 0 },
    { id: 'door_fuse', labelAr: 'باب جناح القبو', floor: 0, x: 3.6, y: 0, z: 7.9, axis: 'z', width: 2.2, hingeSign: -1, isOpen: false, openProgress: 0 },
    { id: 'door_front_exit', labelAr: 'الباب الرئيسي للهروب', floor: 0, x: 0.0, y: 0, z: 11.9, axis: 'x', width: 2.6, hingeSign: 1, isOpen: false, openProgress: 0, isFrontExit: true },

    // Floor 1 doors
    { id: 'door_f1_attic', labelAr: 'باب العلية', floor: 1, x: -3.6, y: FLOOR_HEIGHT, z: -6.4, axis: 'z', width: 2.2, hingeSign: 1, isOpen: false, openProgress: 0 },
    { id: 'door_f1_master', labelAr: 'باب جناح الجدة', floor: 1, x: -3.6, y: FLOOR_HEIGHT, z: 4.6, axis: 'z', width: 2.2, hingeSign: 1, isOpen: false, openProgress: 0 },
    { id: 'door_f1_library', labelAr: 'باب المكتبة السرية', floor: 1, x: 3.6, y: FLOOR_HEIGHT, z: -6.4, axis: 'z', width: 2.2, hingeSign: -1, isOpen: false, openProgress: 0 },
    { id: 'door_f1_armory', labelAr: 'باب غرفة الأسلحة', floor: 1, x: 3.6, y: FLOOR_HEIGHT, z: 6.6, axis: 'z', width: 2.2, hingeSign: -1, isOpen: false, openProgress: 0 },
  ];
}

export function createInitialItems(): WorldItem[] {
  return [
    // Direct pickup tools & mission starter items
    {
      uid: 'item_hammer',
      itemId: 'hammer',
      nameAr: ITEM_CATALOG.hammer.nameAr,
      hintAr: ITEM_CATALOG.hammer.hintAr,
      x: 9.3,
      y: 0.94,
      z: -1.1,
      pickedUp: false,
      revealed: true,
    },
    {
      uid: 'item_crowbar',
      itemId: 'crowbar',
      nameAr: ITEM_CATALOG.crowbar.nameAr,
      hintAr: ITEM_CATALOG.crowbar.hintAr,
      x: -8.5,
      y: 0.84,
      z: 9.4,
      pickedUp: false,
      revealed: true,
    },
    {
      uid: 'item_fuse',
      itemId: 'fuse',
      nameAr: ITEM_CATALOG.fuse.nameAr,
      hintAr: ITEM_CATALOG.fuse.hintAr,
      x: 7.6,
      y: 0.84,
      z: -7.4,
      pickedUp: false,
      revealed: true,
    },
    {
      uid: 'item_clock_cog',
      itemId: 'clock_cog',
      nameAr: ITEM_CATALOG.clock_cog.nameAr,
      hintAr: ITEM_CATALOG.clock_cog.hintAr,
      x: -9.8,
      y: FLOOR_HEIGHT + 0.86,
      z: 6.5,
      pickedUp: false,
      revealed: true,
    },
    {
      uid: 'item_stun_bow',
      itemId: 'stun_bow',
      nameAr: ITEM_CATALOG.stun_bow.nameAr,
      hintAr: ITEM_CATALOG.stun_bow.hintAr,
      x: 8.8,
      y: FLOOR_HEIGHT + 0.88,
      z: 8.2,
      pickedUp: false,
      revealed: true,
    },
    // Reward items unlocked inside mission objectives
    {
      uid: 'item_wire_cutters',
      itemId: 'wire_cutters',
      nameAr: ITEM_CATALOG.wire_cutters.nameAr,
      hintAr: ITEM_CATALOG.wire_cutters.hintAr,
      x: 8.95,
      y: FLOOR_HEIGHT + 1.06,
      z: -3.05,
      pickedUp: false,
      revealed: false, // Revealed when nailed_crate is opened with crowbar
    },
    {
      uid: 'item_master_key',
      itemId: 'master_key',
      nameAr: ITEM_CATALOG.master_key.nameAr,
      hintAr: ITEM_CATALOG.master_key.hintAr,
      x: -10.1,
      y: FLOOR_HEIGHT + 0.72,
      z: 2.45,
      pickedUp: false,
      revealed: false, // Revealed when electronic_safe unlocks after fuse is installed
    },
    {
      uid: 'item_padlock_key',
      itemId: 'padlock_key',
      nameAr: ITEM_CATALOG.padlock_key.nameAr,
      hintAr: ITEM_CATALOG.padlock_key.hintAr,
      x: -2.15,
      y: 0.65,
      z: -11.0,
      pickedUp: false,
      revealed: false, // Revealed when clock_cog is installed in grandfather_clock
    },
    // Decoys
    {
      uid: 'item_vase_hall',
      itemId: 'decoy_vase',
      nameAr: ITEM_CATALOG.decoy_vase.nameAr,
      hintAr: ITEM_CATALOG.decoy_vase.hintAr,
      x: -2.9,
      y: 0.82,
      z: -2.0,
      pickedUp: false,
      revealed: true,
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
      revealed: true,
    },
  ];
}

export function createInitialTraps(difficulty: Difficulty): BearTrap[] {
  const count = DIFFICULTY_CONFIGS[difficulty].trapCount;
  const candidates: BearTrap[] = [
    { id: 'trap_1', floor: 0, x: 0.8, y: 0, z: 3.0, triggered: false, cooldown: 0 },
    { id: 'trap_2', floor: 1, x: 0.0, y: FLOOR_HEIGHT, z: 2.0, triggered: false, cooldown: 0 },
    { id: 'trap_3', floor: 0, x: 7.6, y: 0, z: 2.5, triggered: false, cooldown: 0 },
    { id: 'trap_4', floor: 1, x: -7.5, y: FLOOR_HEIGHT, z: 2.5, triggered: false, cooldown: 0 },
  ];
  return candidates.slice(0, count);
}

// 3D Navigation Graph spanning Floor 0, Staircase, and Floor 1
export interface NavNode {
  id: string;
  x: number;
  y: number;
  z: number;
  neighbors: string[];
}

export const NAV_GRAPH: NavNode[] = [
  // Floor 0 Hallway & Stair Approach
  { id: 'f0_hall_north_pass', x: 0.0, y: 0, z: -10.5, neighbors: ['f0_hall_n', 'f0_hall_nw'] },
  { id: 'f0_hall_n', x: -2.4, y: 0, z: -8.5, neighbors: ['f0_hall_north_pass', 'f0_door_bed_e', 'f0_stair_approach'] },
  { id: 'f0_hall_nw', x: 2.4, y: 0, z: -7.5, neighbors: ['f0_hall_north_pass', 'f0_door_kit_w', 'f0_stair_approach'] },
  { id: 'f0_stair_approach', x: 0, y: 0, z: -3.2, neighbors: ['f0_hall_n', 'f0_hall_nw', 'f0_hall_c', 'stair_bot'] },
  { id: 'f0_hall_c', x: 0, y: 0, z: 0.5, neighbors: ['f0_stair_approach', 'f0_hall_s1', 'f0_door_liv_e', 'f0_door_sto_w'] },
  { id: 'f0_hall_s1', x: 0, y: 0, z: 4.5, neighbors: ['f0_hall_c', 'f0_hall_s2'] },
  { id: 'f0_hall_s2', x: 0, y: 0, z: 8.2, neighbors: ['f0_hall_s1', 'f0_door_stu_e', 'f0_door_fus_w'] },

  // Floor 0 Rooms
  { id: 'f0_door_bed_e', x: -2.4, y: 0, z: -8.5, neighbors: ['f0_hall_n', 'f0_bed_c'] },
  { id: 'f0_bed_c', x: -6.2, y: 0, z: -8.5, neighbors: ['f0_door_bed_e', 'f0_bed_w'] },
  { id: 'f0_bed_w', x: -9.2, y: 0, z: -7.2, neighbors: ['f0_bed_c'] },

  { id: 'f0_door_liv_e', x: -2.4, y: 0, z: 0.0, neighbors: ['f0_hall_c', 'f0_liv_c'] },
  { id: 'f0_liv_c', x: -6.2, y: 0, z: 0.0, neighbors: ['f0_door_liv_e', 'f0_liv_s', 'f0_liv_n'] },
  { id: 'f0_liv_n', x: -9.5, y: 0, z: -2.2, neighbors: ['f0_liv_c'] },
  { id: 'f0_liv_s', x: -7.5, y: 0, z: 3.0, neighbors: ['f0_liv_c', 'f0_stu_n'] },

  { id: 'f0_door_stu_e', x: -2.4, y: 0, z: 7.5, neighbors: ['f0_hall_s2', 'f0_stu_c'] },
  { id: 'f0_stu_n', x: -7.5, y: 0, z: 5.2, neighbors: ['f0_liv_s', 'f0_stu_c'] },
  { id: 'f0_stu_c', x: -6.4, y: 0, z: 7.5, neighbors: ['f0_door_stu_e', 'f0_stu_n', 'f0_stu_s'] },
  { id: 'f0_stu_s', x: -6.2, y: 0, z: 10.2, neighbors: ['f0_stu_c'] },

  { id: 'f0_door_kit_w', x: 2.4, y: 0, z: -7.5, neighbors: ['f0_hall_nw', 'f0_kit_c'] },
  { id: 'f0_kit_c', x: 5.4, y: 0, z: -7.5, neighbors: ['f0_door_kit_w', 'f0_kit_n', 'f0_kit_s'] },
  { id: 'f0_kit_n', x: 8.5, y: 0, z: -9.8, neighbors: ['f0_kit_c'] },
  { id: 'f0_kit_s', x: 7.6, y: 0, z: -4.2, neighbors: ['f0_kit_c', 'f0_sto_n'] },

  { id: 'f0_door_sto_w', x: 2.4, y: 0, z: 0.6, neighbors: ['f0_hall_c', 'f0_sto_c'] },
  { id: 'f0_sto_n', x: 7.6, y: 0, z: -1.8, neighbors: ['f0_kit_s', 'f0_sto_c'] },
  { id: 'f0_sto_c', x: 6.4, y: 0, z: 1.2, neighbors: ['f0_door_sto_w', 'f0_sto_n', 'f0_sto_s'] },
  { id: 'f0_sto_s', x: 7.6, y: 0, z: 3.3, neighbors: ['f0_sto_c', 'f0_fus_n'] },

  { id: 'f0_door_fus_w', x: 2.4, y: 0, z: 7.9, neighbors: ['f0_hall_s2', 'f0_fus_c'] },
  { id: 'f0_fus_n', x: 7.6, y: 0, z: 5.8, neighbors: ['f0_sto_s', 'f0_fus_c'] },
  { id: 'f0_fus_c', x: 6.2, y: 0, z: 7.9, neighbors: ['f0_door_fus_w', 'f0_fus_n', 'f0_fus_s'] },
  { id: 'f0_fus_s', x: 5.8, y: 0, z: 10.2, neighbors: ['f0_fus_c'] },

  // Staircase Spine
  { id: 'stair_bot', x: 0, y: 0.2, z: -4.4, neighbors: ['f0_stair_approach', 'stair_mid'] },
  { id: 'stair_mid', x: 0, y: FLOOR_HEIGHT * 0.5, z: -6.8, neighbors: ['stair_bot', 'stair_top'] },
  { id: 'stair_top', x: 0, y: FLOOR_HEIGHT, z: -9.8, neighbors: ['stair_mid', 'f1_landing'] },

  // Floor 1 Upper Hallway & Galleries (walk on sides around stairwell [-1.5, 1.5])
  { id: 'f1_landing', x: 0, y: FLOOR_HEIGHT, z: -10.6, neighbors: ['stair_top', 'f1_hall_nw', 'f1_hall_ne'] },
  { id: 'f1_hall_nw', x: -2.4, y: FLOOR_HEIGHT, z: -6.4, neighbors: ['f1_landing', 'f1_hall_c', 'f1_door_attic'] },
  { id: 'f1_hall_ne', x: 2.4, y: FLOOR_HEIGHT, z: -6.4, neighbors: ['f1_landing', 'f1_hall_c', 'f1_door_library'] },
  { id: 'f1_hall_c', x: 0, y: FLOOR_HEIGHT, z: -1.5, neighbors: ['f1_hall_nw', 'f1_hall_ne', 'f1_hall_s'] },
  { id: 'f1_hall_s', x: 0, y: FLOOR_HEIGHT, z: 5.6, neighbors: ['f1_hall_c', 'f1_door_master', 'f1_door_armory'] },

  // Floor 1 Rooms
  { id: 'f1_door_attic', x: -4.6, y: FLOOR_HEIGHT, z: -6.4, neighbors: ['f1_hall_nw', 'f1_attic_c'] },
  { id: 'f1_attic_c', x: -7.5, y: FLOOR_HEIGHT, z: -6.0, neighbors: ['f1_door_attic', 'f1_attic_s'] },
  { id: 'f1_attic_s', x: -7.5, y: FLOOR_HEIGHT, z: -3.2, neighbors: ['f1_attic_c', 'f1_master_n'] },

  { id: 'f1_door_master', x: -4.6, y: FLOOR_HEIGHT, z: 4.6, neighbors: ['f1_hall_s', 'f1_master_c'] },
  { id: 'f1_master_n', x: -7.5, y: FLOOR_HEIGHT, z: 0.4, neighbors: ['f1_attic_s', 'f1_master_c'] },
  { id: 'f1_master_c', x: -7.2, y: FLOOR_HEIGHT, z: 4.6, neighbors: ['f1_door_master', 'f1_master_n', 'f1_master_s'] },
  { id: 'f1_master_s', x: -7.2, y: FLOOR_HEIGHT, z: 8.5, neighbors: ['f1_master_c'] },

  { id: 'f1_door_library', x: 4.6, y: FLOOR_HEIGHT, z: -6.4, neighbors: ['f1_hall_ne', 'f1_lib_c'] },
  { id: 'f1_lib_c', x: 7.6, y: FLOOR_HEIGHT, z: -5.5, neighbors: ['f1_door_library', 'f1_lib_s'] },
  { id: 'f1_lib_s', x: 7.6, y: FLOOR_HEIGHT, z: -0.5, neighbors: ['f1_lib_c', 'f1_arm_n'] },

  { id: 'f1_door_armory', x: 4.6, y: FLOOR_HEIGHT, z: 6.6, neighbors: ['f1_hall_s', 'f1_arm_c'] },
  { id: 'f1_arm_n', x: 7.6, y: FLOOR_HEIGHT, z: 3.5, neighbors: ['f1_lib_s', 'f1_arm_c'] },
  { id: 'f1_arm_c', x: 6.8, y: FLOOR_HEIGHT, z: 6.6, neighbors: ['f1_door_armory', 'f1_arm_n', 'f1_arm_s'] },
  { id: 'f1_arm_s', x: 7.5, y: FLOOR_HEIGHT, z: 9.8, neighbors: ['f1_arm_c'] },
];

export const PATROL_ROUTE: string[] = [
  'f0_hall_c',
  'f0_hall_s2',
  'f0_door_fus_w',
  'f0_fus_c',
  'f0_sto_c',
  'f0_kit_c',
  'f0_stair_approach',
  'stair_top',
  'f1_hall_nw',
  'f1_attic_c',
  'f1_master_c',
  'f1_hall_s',
  'f1_arm_c',
  'f1_lib_c',
  'f1_landing',
  'stair_bot',
  'f0_liv_c',
  'f0_stu_c',
];

export const PLAYER_SPAWN: { x: number; y: number; z: number; yaw: number } = {
  x: -8.5,
  y: 0,
  z: -8.5,
  yaw: -Math.PI / 2,
};

export const GRANNY_SPAWN: { x: number; y: number; z: number; yaw: number } = {
  x: 0.0,
  y: 0,
  z: 7.5,
  yaw: 0,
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

export const VEC3_ZERO: Vec3 = { x: 0, y: 0, z: 0 };
