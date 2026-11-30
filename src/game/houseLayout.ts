import type {
  AABB,
  BearTrap,
  Difficulty,
  DifficultyConfig,
  DoorDef,
  GameModeId,
  HidingSpotDef,
  ItemId,
  MissionInteractableDef,
  PlayerSkinId,
  QuickPingId,
  ShopItemId,
  Vec3,
  WorldItem,
} from './types';

export const HOUSE_HALF_SIZE = 12;
export const BASEMENT_Y = -3.8;   // Basement floor at y = -3.8
export const FLOOR_HEIGHT = 3.8;  // Floor 0 at y = 0, Floor 1 at y = 3.8
export const WALL_HEIGHT = 3.5;
export const CEILING_TOP_Y = 7.4;
export const PLAYER_RADIUS = 0.36;
export const GRANNY_RADIUS = 0.36;

export const CAGE_TIMER_SECONDS = 45;
export const ONE_DAY_CAGE_TIMER_SECONDS = 22;
export const TURBO_STUN_SECONDS = 12;

export const PRISON_CAGE_SPAWN = {
  x: -10.85,
  y: BASEMENT_Y,
  z: 5.5,
  yaw: -Math.PI / 2,
};

export const PRISON_CAGE_RESCUE_EXIT = {
  x: -9.1,
  y: BASEMENT_Y,
  z: 5.5,
};

export const PRISON_CAGE_GATE_COLLIDER: AABB = {
  id: 'b1_cage_gate',
  minX: -9.98,
  maxX: -9.72,
  minY: BASEMENT_Y,
  maxY: BASEMENT_Y + 3.0,
  minZ: 4.35,
  maxZ: 6.65,
  materialType: 'metal',
  blocksSight: false,
};

export const GARAGE_SHUTTER_COLLIDER: AABB = {
  id: 'garage_shutter_door',
  minX: 13.9,
  maxX: 18.5,
  minY: 0,
  maxY: 3.1,
  minZ: 11.65,
  maxZ: 12.05,
  materialType: 'metal',
  blocksSight: true,
};

// Grand Wooden Staircase connecting Floor 0 (z=-4.2, y=0) to Floor 1 (z=-9.4, y=3.8)
export const STAIR_BOUNDS = {
  minX: -1.35,
  maxX: 1.35,
  startZ: -4.2, // Bottom (y = 0)
  endZ: -9.4,   // Top (y = 3.8)
};

// Basement Stone Staircase connecting Floor 0 (x=5.0, y=0) to Basement (x=10.2, y=-3.8)
export const BASEMENT_STAIR_BOUNDS = {
  minZ: 5.05,
  maxZ: 6.95,
  startX: 5.0,  // Top at Floor 0 (y = 0)
  endX: 10.2,   // Bottom at Basement (y = -3.8)
};

export function getStairElevationAtZ(z: number): number {
  const t = (STAIR_BOUNDS.startZ - z) / (STAIR_BOUNDS.startZ - STAIR_BOUNDS.endZ);
  const clamped = Math.max(0, Math.min(1, t));
  return clamped * FLOOR_HEIGHT;
}

export function getBasementStairElevationAtX(x: number): number {
  const t = (x - BASEMENT_STAIR_BOUNDS.startX) / (BASEMENT_STAIR_BOUNDS.endX - BASEMENT_STAIR_BOUNDS.startX);
  const clamped = Math.max(0, Math.min(1, t));
  return clamped * BASEMENT_Y;
}

export function isOnUpperStairs(x: number, z: number, y: number): boolean {
  return (
    y > -0.6 &&
    x >= STAIR_BOUNDS.minX - 0.1 &&
    x <= STAIR_BOUNDS.maxX + 0.1 &&
    z <= STAIR_BOUNDS.startZ + 0.25 &&
    z >= STAIR_BOUNDS.endZ - 0.25
  );
}

export function isOnBasementStairs(x: number, z: number, y: number): boolean {
  return (
    y < 0.6 &&
    z >= BASEMENT_STAIR_BOUNDS.minZ - 0.1 &&
    z <= BASEMENT_STAIR_BOUNDS.maxZ + 0.1 &&
    x >= BASEMENT_STAIR_BOUNDS.startX - 0.25 &&
    x <= BASEMENT_STAIR_BOUNDS.endX + 0.25
  );
}

export function resolveActorElevation(
  x: number,
  z: number,
  currentFeetY: number,
): number {
  // Check Floor 0 <-> Floor 1 Grand Wooden Staircase
  if (currentFeetY >= -0.9) {
    const inUpperX = x >= STAIR_BOUNDS.minX && x <= STAIR_BOUNDS.maxX;
    const inUpperZ = z <= STAIR_BOUNDS.startZ + 0.35 && z >= STAIR_BOUNDS.endZ - 0.35;
    if (inUpperX && inUpperZ) {
      const sy = getStairElevationAtZ(z);
      if (Math.abs(currentFeetY - sy) < 0.72) {
        return sy;
      }
    }
  }

  // Check Floor 0 <-> Basement Stone Staircase
  if (currentFeetY <= 0.9) {
    const inBaseZ = z >= BASEMENT_STAIR_BOUNDS.minZ && z <= BASEMENT_STAIR_BOUNDS.maxZ;
    const inBaseX =
      x >= BASEMENT_STAIR_BOUNDS.startX - 0.35 && x <= BASEMENT_STAIR_BOUNDS.endX + 0.35;
    if (inBaseZ && inBaseX) {
      const by = getBasementStairElevationAtX(x);
      if (Math.abs(currentFeetY - by) < 1.35) {
        return by;
      }
    }
  }

  if (currentFeetY >= FLOOR_HEIGHT * 0.5) return FLOOR_HEIGHT;
  if (currentFeetY <= BASEMENT_Y * 0.5) return BASEMENT_Y;
  return 0;
}

export const DIFFICULTY_CONFIGS: Record<Difficulty, DifficultyConfig> = {
  peaceful: {
    id: 'peaceful',
    labelAr: 'مسالم',
    grannyPatrolSpeed: 0,
    grannyChaseSpeed: 0,
    sightRange: 0,
    sightFovCos: 1,
    hearingMultiplier: 0,
    trapCount: 0,
  },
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
  nightmare: {
    id: 'nightmare',
    labelAr: 'كابوس',
    grannyPatrolSpeed: 3.25,
    grannyChaseSpeed: 4.75,
    sightRange: 17.5,
    sightFovCos: 0.22,
    hearingMultiplier: 1.5,
    trapCount: 6,
  },
};

export interface GameModeMeta {
  id: GameModeId;
  labelAr: string;
  shortDescAr: string;
}

export const GAME_MODE_CONFIGS: Record<GameModeId, GameModeMeta> = {
  classic: {
    id: 'classic',
    labelAr: 'الكلاسيكي',
    shortDescAr: '٥ أيام كاملة، إضاءة اعتيادية وتحدٍ متوازن',
  },
  blackout: {
    id: 'blackout',
    labelAr: 'الظلام الدامس',
    shortDescAr: 'انقطاع تام للكهرباء — كشافك هو مصدر ضوئك الوحيد!',
  },
  turbo: {
    id: 'turbo',
    labelAr: 'المطاردة السريعة',
    shortDescAr: 'سرعة عالية لك وللجدة وتخدير أقصر (١٢ث)',
  },
  one_day: {
    id: 'one_day',
    labelAr: 'الفرصة الواحدة',
    shortDescAr: 'يوم واحد فقط فردي أو سجن سريع (٢٢ث) أونلاين!',
  },
};

export interface ShopCatalogEntry {
  id: ShopItemId;
  category: 'granny' | 'perks' | 'skins';
  nameAr: string;
  descAr: string;
  price: number;
  skinId?: PlayerSkinId;
}

export const SHOP_CATALOG: ShopCatalogEntry[] = [
  {
    id: 'hijab',
    category: 'granny',
    nameAr: 'حجاب الجدة المحتشم',
    descAr: 'وشاح وخمار عنابي مطرّز بالذهبي ترتديه الجدة في القائمة الرئيسية وأثناء المطاردة.',
    price: 1,
  },
  {
    id: 'perk_speed',
    category: 'perks',
    nameAr: 'حذاء التسلل السريع',
    descAr: 'قدرة خفيفة تزيد سرعة المشي والانحناء بنسبة +١٤٪ للهروب من مطاردة الجدة.',
    price: 2,
  },
  {
    id: 'perk_backpack',
    category: 'perks',
    nameAr: 'حقيبة الظهر المزدوجة',
    descAr: 'تسمح لك بحمل أداتين معاً والتبديل بينهما بضغطة زر [Q] بدل حمل أداة واحدة!',
    price: 3,
  },
  {
    id: 'perk_starter_vase',
    category: 'perks',
    nameAr: 'مزهرية التشتيت المبدئية',
    descAr: 'تبدأ كل جولة ومعك مزهرية إضافية لتشتيت انتباه الجدة منذ اللحظة الأولى.',
    price: 1,
  },
  {
    id: 'skin_crimson',
    category: 'skins',
    nameAr: 'سكن الصياد القرمزي',
    descAr: 'معطف قرمزي قاتم بياقة ذهبية يظهر لزملائك أثناء اللعب الجماعي أونلاين.',
    price: 1,
    skinId: 'crimson',
  },
  {
    id: 'skin_hazmat',
    category: 'skins',
    nameAr: 'سكن باحث القبو',
    descAr: 'بدلة وقاية صفراء بقناع ضوئي لافت يميز شخصيتك في الطوابق المظلمة أونلاين.',
    price: 2,
    skinId: 'hazmat',
  },
  {
    id: 'skin_shadow',
    category: 'skins',
    nameAr: 'سكن شبح الليل',
    descAr: 'رداء داكن بقناع فضي غامض يرتديه الناجون المحترفون في اللعب الأونلاين.',
    price: 2,
    skinId: 'shadow',
  },
];

export const QUICK_PING_META: Record<
  QuickPingId,
  { labelAr: string; shortAr: string; colorHex: string; urgent: boolean }
> = {
  granny_here: {
    labelAr: 'الجدة عندي!',
    shortAr: 'الجدة عندي!',
    colorHex: '#ef4444',
    urgent: true,
  },
  found_key: {
    labelAr: 'لقيت المفتاح!',
    shortAr: 'لقيت المفتاح!',
    colorHex: '#f4c44e',
    urgent: false,
  },
  need_help: {
    labelAr: 'أحتاج مساعدة!',
    shortAr: 'أحتاج مساعدة!',
    colorHex: '#60a5fa',
    urgent: false,
  },
  rescue_me: {
    labelAr: 'تعالوا للإنقاذ!',
    shortAr: 'تعالوا للإنقاذ!',
    colorHex: '#fb923c',
    urgent: true,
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
    hintAr: 'ركّبه في لوحة الكهرباء بالعلية لفتح الخزنة',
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
  steam_valve: {
    nameAr: 'صمام البخار',
    hintAr: 'ركّبه على المرجل الحديدي بالطابق السفلي لإغلاق تسرب البخار',
  },
  chemical_acid: {
    nameAr: 'الأسيد الكيميائي',
    hintAr: 'يُذيب قفل الصندوق الفولاذي الصدئ في غرفة التعذيب بالقبو',
  },
  car_battery: {
    nameAr: 'بطارية السيارة',
    hintAr: 'ركّبها في سيارة الهروب داخل الكراج الشرقي',
  },
  car_fuel: {
    nameAr: 'جالون البنزين',
    hintAr: 'املأ به خزان وقود سيارة الهروب داخل الكراج الشرقي',
  },
  car_key: {
    nameAr: 'مفتاح السيارة',
    hintAr: 'شغّل به سيارة الهروب في الكراج للهرب بديلاً عن الباب الرئيسي',
  },
  cursed_idol: {
    nameAr: 'التمثال الملعون',
    hintAr: 'أثر قديم سقط تحت الدرج — ضعه على مذبح الختم في مختبر القبو!',
  },
  decoy_vase: {
    nameAr: 'مزهرية قديمة',
    hintAr: 'ألقِها لإحداث ضجيج يشتت انتباه الجدة',
  },
};

const B1_MIN = BASEMENT_Y;
const B1_MAX = -0.3;
const F0_MIN = 0;
const F0_MAX = WALL_HEIGHT;
const F1_MIN = FLOOR_HEIGHT;
const F1_MAX = FLOOR_HEIGHT + WALL_HEIGHT;

export const STATIC_COLLIDERS: AABB[] = [
  // ================= OUTER PERIMETER (ALL 3 FLOORS: BASEMENT -> FLOOR 1) =================
  { id: 'wall_n', minX: -12.2, maxX: 12.2, minY: B1_MIN, maxY: CEILING_TOP_Y, minZ: -12.2, maxZ: -11.8, materialType: 'wall', blocksSight: true },
  { id: 'wall_w', minX: -12.2, maxX: -11.8, minY: B1_MIN, maxY: CEILING_TOP_Y, minZ: -12.0, maxZ: 12.0, materialType: 'wall', blocksSight: true },

  // East outer wall: solid on Basement & Floor 1, split on Floor 0 for Garage Wing doorway [z: 0.0, 2.2]
  { id: 'wall_e_b1', minX: 11.8, maxX: 12.2, minY: B1_MIN, maxY: B1_MAX, minZ: -12.0, maxZ: 12.0, materialType: 'wall', blocksSight: true },
  { id: 'wall_e_f1', minX: 11.8, maxX: 12.2, minY: F1_MIN, maxY: CEILING_TOP_Y, minZ: -12.0, maxZ: 12.0, materialType: 'wall', blocksSight: true },
  { id: 'wall_e_f0_n', minX: 11.8, maxX: 12.2, minY: F0_MIN, maxY: F0_MAX, minZ: -12.0, maxZ: 0.0, materialType: 'wall', blocksSight: true },
  { id: 'wall_e_f0_s', minX: 11.8, maxX: 12.2, minY: F0_MIN, maxY: F0_MAX, minZ: 2.2, maxZ: 12.0, materialType: 'wall', blocksSight: true },

  // ================= ATTACHED EAST GARAGE WING (FLOOR 0, x: 12..20, z: -3..12) =================
  { id: 'garage_wall_n', minX: 12.0, maxX: 20.2, minY: F0_MIN, maxY: F0_MAX, minZ: -3.2, maxZ: -2.8, materialType: 'wall', blocksSight: true },
  { id: 'garage_wall_e', minX: 19.8, maxX: 20.2, minY: F0_MIN, maxY: F0_MAX, minZ: -3.0, maxZ: 12.0, materialType: 'wall', blocksSight: true },
  // South garage wall split around Shutter Doorway [13.9, 18.5]
  { id: 'garage_wall_s_w', minX: 12.0, maxX: 13.9, minY: F0_MIN, maxY: F0_MAX, minZ: 11.65, maxZ: 12.05, materialType: 'wall', blocksSight: true },
  { id: 'garage_wall_s_e', minX: 18.5, maxX: 20.2, minY: F0_MIN, maxY: F0_MAX, minZ: 11.65, maxZ: 12.05, materialType: 'wall', blocksSight: true },
  // Escape Car Body & Mechanics Workbench inside Garage
  { id: 'garage_car', minX: 15.0, maxX: 17.4, minY: F0_MIN, maxY: 1.65, minZ: 3.1, maxZ: 7.7, materialType: 'metal', blocksSight: true },
  { id: 'furn_garage_bench', minX: 18.6, maxX: 19.75, minY: F0_MIN, maxY: 0.92, minZ: -1.8, maxZ: 1.8, materialType: 'wood', blocksSight: false },

  // South wall Basement solid
  { id: 'wall_s_b1', minX: -12.2, maxX: 12.2, minY: B1_MIN, maxY: B1_MAX, minZ: 11.8, maxZ: 12.2, materialType: 'wall', blocksSight: true },
  // South wall Floor 0 split for Front Exit doorway [-1.3, 1.3]
  { id: 'wall_s_w_f0', minX: -12.2, maxX: -1.3, minY: F0_MIN, maxY: F0_MAX, minZ: 11.8, maxZ: 12.2, materialType: 'wall', blocksSight: true },
  { id: 'wall_s_e_f0', minX: 1.3, maxX: 12.2, minY: F0_MIN, maxY: F0_MAX, minZ: 11.8, maxZ: 12.2, materialType: 'wall', blocksSight: true },
  // South wall Floor 1 solid
  { id: 'wall_s_f1', minX: -12.2, maxX: 12.2, minY: F1_MIN, maxY: F1_MAX, minZ: 11.8, maxZ: 12.2, materialType: 'wall', blocksSight: true },

  // ================= UPPER STAIRCASE GUARD RAILS (FLOOR 1 GALLERY BALUSTRADE) =================
  { id: 'stair_rail_w', minX: -1.52, maxX: -1.35, minY: F1_MIN, maxY: F1_MIN + 1.15, minZ: -9.5, maxZ: -4.2, materialType: 'wood', blocksSight: false },
  { id: 'stair_rail_e', minX: 1.35, maxX: 1.52, minY: F1_MIN, maxY: F1_MIN + 1.15, minZ: -9.5, maxZ: -4.2, materialType: 'wood', blocksSight: false },
  { id: 'stair_rail_s_f1', minX: -1.52, maxX: 1.52, minY: F1_MIN, maxY: F1_MIN + 1.15, minZ: -4.2, maxZ: -3.98, materialType: 'wood', blocksSight: false },

  // ================= BASEMENT STAIRCASE GUARD RAILS (BASEMENT <-> FLOOR 0) =================
  { id: 'bstair_rail_n', minX: 4.95, maxX: 10.4, minY: B1_MIN, maxY: F0_MIN + 1.1, minZ: 4.88, maxZ: 5.05, materialType: 'stone', blocksSight: false },
  { id: 'bstair_rail_s', minX: 4.95, maxX: 10.4, minY: B1_MIN, maxY: F0_MIN + 1.1, minZ: 6.95, maxZ: 7.12, materialType: 'stone', blocksSight: false },
  { id: 'bstair_rail_e_f0', minX: 10.25, maxX: 10.45, minY: F0_MIN, maxY: F0_MIN + 1.1, minZ: 4.9, maxZ: 7.1, materialType: 'stone', blocksSight: false },

  // ================= BASEMENT INTERIOR WALLS (y = -3.8..-0.3) =================
  { id: 'b1_west_1', minX: -3.75, maxX: -3.45, minY: B1_MIN, maxY: B1_MAX, minZ: -11.8, maxZ: -7.5, materialType: 'wall', blocksSight: true },
  { id: 'b1_west_2', minX: -3.75, maxX: -3.45, minY: B1_MIN, maxY: B1_MAX, minZ: -5.3, maxZ: 4.5, materialType: 'wall', blocksSight: true },
  { id: 'b1_west_3', minX: -3.75, maxX: -3.45, minY: B1_MIN, maxY: B1_MAX, minZ: 6.7, maxZ: 11.8, materialType: 'wall', blocksSight: true },

  { id: 'b1_div_lab_1', minX: -11.8, maxX: -8.6, minY: B1_MIN, maxY: B1_MAX, minZ: 0.35, maxZ: 0.65, materialType: 'wall', blocksSight: true },
  { id: 'b1_div_lab_2', minX: -6.4, maxX: -3.75, minY: B1_MIN, maxY: B1_MAX, minZ: 0.35, maxZ: 0.65, materialType: 'wall', blocksSight: true },

  { id: 'b1_east_1', minX: 3.45, maxX: 3.75, minY: B1_MIN, maxY: B1_MAX, minZ: -11.8, maxZ: -8.0, materialType: 'wall', blocksSight: true },
  { id: 'b1_east_2', minX: 3.45, maxX: 3.75, minY: B1_MIN, maxY: B1_MAX, minZ: -5.8, maxZ: 7.5, materialType: 'wall', blocksSight: true },
  { id: 'b1_east_3', minX: 3.45, maxX: 3.75, minY: B1_MIN, maxY: B1_MAX, minZ: 9.7, maxZ: 11.8, materialType: 'wall', blocksSight: true },

  { id: 'b1_div_boil_1', minX: 3.75, maxX: 6.5, minY: B1_MIN, maxY: B1_MAX, minZ: 1.85, maxZ: 2.15, materialType: 'wall', blocksSight: true },
  { id: 'b1_div_boil_2', minX: 8.7, maxX: 11.8, minY: B1_MIN, maxY: B1_MAX, minZ: 1.85, maxZ: 2.15, materialType: 'wall', blocksSight: true },

  // Prisoner Cage Iron Side Rails in SW Basement (gate side is dynamic when locked)
  { id: 'b1_cage_rail_n', minX: -11.8, maxX: -9.8, minY: B1_MIN, maxY: B1_MIN + 3.0, minZ: 4.12, maxZ: 4.35, materialType: 'metal', blocksSight: false },
  { id: 'b1_cage_rail_s', minX: -11.8, maxX: -9.8, minY: B1_MIN, maxY: B1_MIN + 3.0, minZ: 6.65, maxZ: 6.88, materialType: 'metal', blocksSight: false },

  // ================= FLOOR 0 INTERIOR WALLS =================
  { id: 'f0_west_1', minX: -3.75, maxX: -3.45, minY: F0_MIN, maxY: F0_MAX, minZ: -11.8, maxZ: -9.6, materialType: 'wall', blocksSight: true },
  { id: 'f0_west_2', minX: -3.75, maxX: -3.45, minY: F0_MIN, maxY: F0_MAX, minZ: -7.4, maxZ: -1.1, materialType: 'wall', blocksSight: true },
  { id: 'f0_west_3', minX: -3.75, maxX: -3.45, minY: F0_MIN, maxY: F0_MAX, minZ: 1.1, maxZ: 6.4, materialType: 'wall', blocksSight: true },
  { id: 'f0_west_4', minX: -3.75, maxX: -3.45, minY: F0_MIN, maxY: F0_MAX, minZ: 8.6, maxZ: 11.8, materialType: 'wall', blocksSight: true },

  { id: 'f0_div_bed_liv', minX: -11.8, maxX: -3.75, minY: F0_MIN, maxY: F0_MAX, minZ: -4.15, maxZ: -3.85, materialType: 'wall', blocksSight: true },
  { id: 'f0_div_liv_stu_1', minX: -11.8, maxX: -8.6, minY: F0_MIN, maxY: F0_MAX, minZ: 3.85, maxZ: 4.15, materialType: 'wall', blocksSight: true },
  { id: 'f0_div_liv_stu_2', minX: -6.4, maxX: -3.75, minY: F0_MIN, maxY: F0_MAX, minZ: 3.85, maxZ: 4.15, materialType: 'wall', blocksSight: true },

  { id: 'f0_east_1', minX: 3.45, maxX: 3.75, minY: F0_MIN, maxY: F0_MAX, minZ: -11.8, maxZ: -8.6, materialType: 'wall', blocksSight: true },
  { id: 'f0_east_2', minX: 3.45, maxX: 3.75, minY: F0_MIN, maxY: F0_MAX, minZ: -6.4, maxZ: -0.5, materialType: 'wall', blocksSight: true },
  { id: 'f0_east_3', minX: 3.45, maxX: 3.75, minY: F0_MIN, maxY: F0_MAX, minZ: 1.7, maxZ: 6.8, materialType: 'wall', blocksSight: true },
  { id: 'f0_east_4', minX: 3.45, maxX: 3.75, minY: F0_MIN, maxY: F0_MAX, minZ: 9.0, maxZ: 11.8, materialType: 'wall', blocksSight: true },

  { id: 'f0_div_kit_sto_1', minX: 3.75, maxX: 6.5, minY: F0_MIN, maxY: F0_MAX, minZ: -3.15, maxZ: -2.85, materialType: 'wall', blocksSight: true },
  { id: 'f0_div_kit_sto_2', minX: 8.7, maxX: 11.8, minY: F0_MIN, maxY: F0_MAX, minZ: -3.15, maxZ: -2.85, materialType: 'wall', blocksSight: true },
  { id: 'f0_div_sto_fus_1', minX: 3.75, maxX: 6.5, minY: F0_MIN, maxY: F0_MAX, minZ: 4.35, maxZ: 4.65, materialType: 'wall', blocksSight: true },
  { id: 'f0_div_sto_fus_2', minX: 8.7, maxX: 11.8, minY: F0_MIN, maxY: F0_MAX, minZ: 4.35, maxZ: 4.65, materialType: 'wall', blocksSight: true },

  // ================= FLOOR 1 INTERIOR WALLS =================
  { id: 'f1_west_1', minX: -3.75, maxX: -3.45, minY: F1_MIN, maxY: F1_MAX, minZ: -11.8, maxZ: -7.5, materialType: 'wall', blocksSight: true },
  { id: 'f1_west_2', minX: -3.75, maxX: -3.45, minY: F1_MIN, maxY: F1_MAX, minZ: -5.3, maxZ: 3.5, materialType: 'wall', blocksSight: true },
  { id: 'f1_west_3', minX: -3.75, maxX: -3.45, minY: F1_MIN, maxY: F1_MAX, minZ: 5.7, maxZ: 11.8, materialType: 'wall', blocksSight: true },

  { id: 'f1_div_att_mas_1', minX: -11.8, maxX: -8.6, minY: F1_MIN, maxY: F1_MAX, minZ: -1.65, maxZ: -1.35, materialType: 'wall', blocksSight: true },
  { id: 'f1_div_att_mas_2', minX: -6.4, maxX: -3.75, minY: F1_MIN, maxY: F1_MAX, minZ: -1.65, maxZ: -1.35, materialType: 'wall', blocksSight: true },

  { id: 'f1_east_1', minX: 3.45, maxX: 3.75, minY: F1_MIN, maxY: F1_MAX, minZ: -11.8, maxZ: -7.5, materialType: 'wall', blocksSight: true },
  { id: 'f1_east_2', minX: 3.45, maxX: 3.75, minY: F1_MIN, maxY: F1_MAX, minZ: -5.3, maxZ: 5.5, materialType: 'wall', blocksSight: true },
  { id: 'f1_east_3', minX: 3.45, maxX: 3.75, minY: F1_MIN, maxY: F1_MAX, minZ: 7.7, maxZ: 11.8, materialType: 'wall', blocksSight: true },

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
  { id: 'f1_closet_attic', minX: -11.6, maxX: -10.2, minY: F1_MIN, maxY: F1_MIN + 2.2, minZ: -10.6, maxZ: -9.2, materialType: 'wood', blocksSight: true },
  { id: 'f1_breaker_box', minX: -11.75, maxX: -10.9, minY: F1_MIN, maxY: F1_MIN + 2.1, minZ: -4.4, maxZ: -3.0, materialType: 'metal', blocksSight: false },
  { id: 'f1_master_bed', minX: -11.4, maxX: -9.1, minY: F1_MIN, maxY: F1_MIN + 0.9, minZ: 8.8, maxZ: 10.3, materialType: 'furniture', blocksSight: false },
  { id: 'f1_vanity_table', minX: -10.6, maxX: -9.0, minY: F1_MIN, maxY: F1_MIN + 0.82, minZ: 5.7, maxZ: 7.3, materialType: 'wood', blocksSight: false },
  { id: 'f1_electronic_safe', minX: -11.6, maxX: -10.4, minY: F1_MIN, maxY: F1_MIN + 1.35, minZ: 1.8, maxZ: 3.1, materialType: 'metal', blocksSight: true },
  { id: 'f1_lib_shelf_1', minX: 10.7, maxX: 11.7, minY: F1_MIN, maxY: F1_MIN + 2.4, minZ: -10.5, maxZ: -6.5, materialType: 'wood', blocksSight: true },
  { id: 'f1_nailed_crate', minX: 8.2, maxX: 9.7, minY: F1_MIN, maxY: F1_MIN + 1.0, minZ: -3.8, maxZ: -2.3, materialType: 'wood', blocksSight: false },
  { id: 'f1_armory_table', minX: 7.8, maxX: 9.8, minY: F1_MIN, maxY: F1_MIN + 0.84, minZ: 7.5, maxZ: 9.0, materialType: 'wood', blocksSight: false },
  { id: 'f1_closet_armory', minX: 10.2, maxX: 11.6, minY: F1_MIN, maxY: F1_MIN + 2.2, minZ: 10.1, maxZ: 11.5, materialType: 'wood', blocksSight: true },

  // ================= BASEMENT FURNITURE & MISSION OBJECTS =================
  { id: 'b1_lab_table', minX: -10.5, maxX: -8.6, minY: B1_MIN, maxY: B1_MIN + 0.95, minZ: -9.8, maxZ: -7.6, materialType: 'metal', blocksSight: false },
  { id: 'b1_closet_lab', minX: -11.6, maxX: -10.2, minY: B1_MIN, maxY: B1_MIN + 2.2, minZ: -3.6, maxZ: -2.1, materialType: 'wood', blocksSight: true },
  { id: 'b1_lore_desk', minX: -8.2, maxX: -6.2, minY: B1_MIN, maxY: B1_MIN + 0.85, minZ: 4.5, maxZ: 5.9, materialType: 'wood', blocksSight: false },
  { id: 'b1_rusted_chest', minX: -10.8, maxX: -9.2, minY: B1_MIN, maxY: B1_MIN + 0.95, minZ: 8.5, maxZ: 9.9, materialType: 'metal', blocksSight: false },
  { id: 'b1_boiler_unit', minX: 9.6, maxX: 11.6, minY: B1_MIN, maxY: B1_MIN + 2.2, minZ: -8.2, maxZ: -5.6, materialType: 'metal', blocksSight: true },
  { id: 'b1_closet_boiler', minX: 10.2, maxX: 11.6, minY: B1_MIN, maxY: B1_MIN + 2.2, minZ: -1.8, maxZ: -0.4, materialType: 'wood', blocksSight: true },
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
  {
    id: 'hide_closet_lab',
    type: 'closet',
    labelAr: 'خزانة المختبر',
    floor: -1,
    x: -10.9,
    y: BASEMENT_Y,
    z: -2.85,
    exitX: -9.2,
    exitY: BASEMENT_Y,
    exitZ: -2.85,
    lookYaw: -Math.PI / 2,
  },
  {
    id: 'hide_closet_boiler',
    type: 'closet',
    labelAr: 'خزانة غرفة المرجل',
    floor: -1,
    x: 10.9,
    y: BASEMENT_Y,
    z: -1.1,
    exitX: 9.2,
    exitY: BASEMENT_Y,
    exitZ: -1.1,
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
  {
    id: 'boiler_unit',
    nameAr: 'مرجل البخار الحديدي',
    floor: -1,
    x: 10.2,
    y: BASEMENT_Y + 1.1,
    z: -6.9,
  },
  {
    id: 'rusted_chest',
    nameAr: 'الصندوق الفولاذي الصدئ',
    floor: -1,
    x: -10.0,
    y: BASEMENT_Y + 0.55,
    z: 9.2,
  },
  {
    id: 'lore_note',
    nameAr: 'المذكرة السرية (قصة المنزل)',
    floor: -1,
    x: -7.2,
    y: BASEMENT_Y + 0.9,
    z: 5.2,
  },
  {
    id: 'escape_car',
    nameAr: 'سيارة الهروب (الكراج)',
    floor: 0,
    x: 16.2,
    y: 0.95,
    z: 5.4,
  },
  {
    id: 'garage_switch',
    nameAr: 'مفتاح باب الكراج',
    floor: 0,
    x: 13.3,
    y: 1.25,
    z: 11.45,
  },
  {
    id: 'prison_cage',
    nameAr: 'زنزانة الأسر بالقبو',
    floor: -1,
    x: -9.85,
    y: BASEMENT_Y + 1.1,
    z: 5.5,
  },
  {
    id: 'easter_portrait',
    nameAr: 'اللوحة الملعونة',
    floor: 1,
    x: -11.2,
    y: FLOOR_HEIGHT + 1.35,
    z: 7.75,
  },
  {
    id: 'easter_bell',
    nameAr: 'جرس العلية الصدئ',
    floor: 1,
    x: -11.45,
    y: FLOOR_HEIGHT + 1.35,
    z: -7.5,
  },
  {
    id: 'easter_altar',
    nameAr: 'مذبح الختم المحرّم',
    floor: -1,
    x: -11.15,
    y: BASEMENT_Y + 0.9,
    z: -10.9,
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
    { id: 'door_garage', labelAr: 'باب الكراج الشرقي', floor: 0, x: 12.0, y: 0, z: 1.1, axis: 'z', width: 2.2, hingeSign: -1, isOpen: false, openProgress: 0 },
    { id: 'door_front_exit', labelAr: 'الباب الرئيسي للهروب', floor: 0, x: 0.0, y: 0, z: 11.9, axis: 'x', width: 2.6, hingeSign: 1, isOpen: false, openProgress: 0, isFrontExit: true },

    // Floor 1 doors
    { id: 'door_f1_attic', labelAr: 'باب العلية', floor: 1, x: -3.6, y: FLOOR_HEIGHT, z: -6.4, axis: 'z', width: 2.2, hingeSign: 1, isOpen: false, openProgress: 0 },
    { id: 'door_f1_master', labelAr: 'باب جناح الجدة', floor: 1, x: -3.6, y: FLOOR_HEIGHT, z: 4.6, axis: 'z', width: 2.2, hingeSign: 1, isOpen: false, openProgress: 0 },
    { id: 'door_f1_library', labelAr: 'باب المكتبة السرية', floor: 1, x: 3.6, y: FLOOR_HEIGHT, z: -6.4, axis: 'z', width: 2.2, hingeSign: -1, isOpen: false, openProgress: 0 },
    { id: 'door_f1_armory', labelAr: 'باب غرفة الأسلحة', floor: 1, x: 3.6, y: FLOOR_HEIGHT, z: 6.6, axis: 'z', width: 2.2, hingeSign: -1, isOpen: false, openProgress: 0 },

    // Basement doors
    { id: 'door_b1_lab', labelAr: 'باب المختبر الكيميائي', floor: -1, x: -3.6, y: BASEMENT_Y, z: -6.4, axis: 'z', width: 2.2, hingeSign: 1, isOpen: false, openProgress: 0 },
    { id: 'door_b1_torture', labelAr: 'باب غرفة التحقيق', floor: -1, x: -3.6, y: BASEMENT_Y, z: 5.6, axis: 'z', width: 2.2, hingeSign: 1, isOpen: false, openProgress: 0 },
    { id: 'door_b1_boiler', labelAr: 'باب غرفة المرجل', floor: -1, x: 3.6, y: BASEMENT_Y, z: -6.9, axis: 'z', width: 2.2, hingeSign: -1, isOpen: false, openProgress: 0 },
    { id: 'door_b1_landing', labelAr: 'باب ممر القبو', floor: -1, x: 3.6, y: BASEMENT_Y, z: 8.6, axis: 'z', width: 2.2, hingeSign: -1, isOpen: false, openProgress: 0 },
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
      uid: 'item_steam_valve',
      itemId: 'steam_valve',
      nameAr: ITEM_CATALOG.steam_valve.nameAr,
      hintAr: ITEM_CATALOG.steam_valve.hintAr,
      x: 8.0,
      y: 0.88,
      z: 10.9,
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
    // Route 2 (Garage Car Escape) Parts across House & Basement
    {
      uid: 'item_car_battery',
      itemId: 'car_battery',
      nameAr: ITEM_CATALOG.car_battery.nameAr,
      hintAr: ITEM_CATALOG.car_battery.hintAr,
      x: -9.8,
      y: FLOOR_HEIGHT + 0.86,
      z: 6.5,
      pickedUp: false,
      revealed: true,
    },
    {
      uid: 'item_car_fuel',
      itemId: 'car_fuel',
      nameAr: ITEM_CATALOG.car_fuel.nameAr,
      hintAr: ITEM_CATALOG.car_fuel.hintAr,
      x: 9.4,
      y: BASEMENT_Y + 0.25,
      z: 9.8,
      pickedUp: false,
      revealed: true,
    },
    {
      uid: 'item_car_key',
      itemId: 'car_key',
      nameAr: ITEM_CATALOG.car_key.nameAr,
      hintAr: ITEM_CATALOG.car_key.hintAr,
      x: 6.2,
      y: FLOOR_HEIGHT + 0.25,
      z: -9.5,
      pickedUp: false,
      revealed: true,
    },
    // Hidden Mission Rewards (Front Door Route)
    {
      uid: 'item_chemical_acid',
      itemId: 'chemical_acid',
      nameAr: ITEM_CATALOG.chemical_acid.nameAr,
      hintAr: ITEM_CATALOG.chemical_acid.hintAr,
      x: -9.5,
      y: BASEMENT_Y + 1.0,
      z: -8.7,
      pickedUp: false,
      revealed: false, // Revealed when boiler_unit is fixed with steam_valve
    },
    {
      uid: 'item_clock_cog',
      itemId: 'clock_cog',
      nameAr: ITEM_CATALOG.clock_cog.nameAr,
      hintAr: ITEM_CATALOG.clock_cog.hintAr,
      x: -10.0,
      y: BASEMENT_Y + 0.98,
      z: 9.2,
      pickedUp: false,
      revealed: false, // Revealed when rusted_chest is melted with chemical_acid
    },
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
    {
      uid: 'item_cursed_idol',
      itemId: 'cursed_idol',
      nameAr: ITEM_CATALOG.cursed_idol.nameAr,
      hintAr: ITEM_CATALOG.cursed_idol.hintAr,
      x: 0.0,
      y: 0.22,
      z: -7.6,
      pickedUp: false,
      revealed: false, // Revealed under Grand Staircase after ringing Attic Bell 3 times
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

// Bear Traps are placed dynamically at Granny's last chase position
export function createInitialTraps(_difficulty: Difficulty): BearTrap[] {
  return [];
}

// 3D Navigation Graph spanning Basement (-1), Floor 0 (0 + Garage), and Floor 1 (1)
export interface NavNode {
  id: string;
  x: number;
  y: number;
  z: number;
  isStairInterior?: boolean;
  neighbors: string[];
}

export const NAV_GRAPH: NavNode[] = [
  // Floor 0 Hallway & Upper Stair Approach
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
  { id: 'f0_sto_c', x: 6.4, y: 0, z: 1.2, neighbors: ['f0_door_sto_w', 'f0_sto_n', 'f0_sto_s', 'f0_sto_garage_door'] },
  { id: 'f0_sto_s', x: 7.6, y: 0, z: 3.3, neighbors: ['f0_sto_c', 'f0_fus_n'] },
  { id: 'f0_sto_garage_door', x: 11.1, y: 0, z: 1.1, neighbors: ['f0_sto_c', 'f0_garage_entry'] },

  // East Garage Wing (Floor 0)
  { id: 'f0_garage_entry', x: 13.4, y: 0, z: 1.1, neighbors: ['f0_sto_garage_door', 'f0_garage_n', 'f0_garage_w_lane'] },
  { id: 'f0_garage_n', x: 16.4, y: 0, z: 0.4, neighbors: ['f0_garage_entry', 'f0_garage_e_lane'] },
  { id: 'f0_garage_w_lane', x: 13.6, y: 0, z: 5.8, neighbors: ['f0_garage_entry', 'f0_garage_sw'] },
  { id: 'f0_garage_e_lane', x: 18.4, y: 0, z: 5.8, neighbors: ['f0_garage_n', 'f0_garage_se'] },
  { id: 'f0_garage_sw', x: 13.8, y: 0, z: 9.6, neighbors: ['f0_garage_w_lane', 'f0_garage_se'] },
  { id: 'f0_garage_se', x: 18.2, y: 0, z: 9.6, neighbors: ['f0_garage_e_lane', 'f0_garage_sw'] },

  { id: 'f0_door_fus_w', x: 2.4, y: 0, z: 7.9, neighbors: ['f0_hall_s2', 'f0_fus_c'] },
  { id: 'f0_fus_n', x: 7.6, y: 0, z: 3.8, neighbors: ['f0_sto_s'] },
  { id: 'f0_fus_c', x: 4.6, y: 0, z: 8.2, neighbors: ['f0_door_fus_w', 'f0_fus_s', 'f0_bstair_entry'] },
  { id: 'f0_fus_s', x: 6.5, y: 0, z: 9.6, neighbors: ['f0_fus_c'] },
  { id: 'f0_bstair_entry', x: 4.35, y: 0, z: 6.0, neighbors: ['f0_fus_c', 'bstair_top'] },

  // Upper Staircase Spine (Floor 0 <-> Floor 1)
  { id: 'stair_bot', x: 0, y: 0.25, z: -4.5, isStairInterior: true, neighbors: ['f0_stair_approach', 'stair_mid'] },
  { id: 'stair_mid', x: 0, y: FLOOR_HEIGHT * 0.5, z: -6.8, isStairInterior: true, neighbors: ['stair_bot', 'stair_top'] },
  { id: 'stair_top', x: 0, y: FLOOR_HEIGHT, z: -9.8, isStairInterior: true, neighbors: ['stair_mid', 'f1_landing'] },

  // Basement Staircase Spine (Floor 0 <-> Basement)
  { id: 'bstair_top', x: 5.2, y: -0.15, z: 6.0, isStairInterior: true, neighbors: ['f0_bstair_entry', 'bstair_mid'] },
  { id: 'bstair_mid', x: 7.6, y: BASEMENT_Y * 0.5, z: 6.0, isStairInterior: true, neighbors: ['bstair_top', 'bstair_bot'] },
  { id: 'bstair_bot', x: 10.4, y: BASEMENT_Y, z: 6.0, isStairInterior: true, neighbors: ['bstair_mid', 'b1_landing'] },

  // Floor 1 Upper Hallway & Rooms
  { id: 'f1_landing', x: 0, y: FLOOR_HEIGHT, z: -10.6, neighbors: ['stair_top', 'f1_hall_nw', 'f1_hall_ne'] },
  { id: 'f1_hall_nw', x: -2.4, y: FLOOR_HEIGHT, z: -6.4, neighbors: ['f1_landing', 'f1_hall_c', 'f1_door_attic'] },
  { id: 'f1_hall_ne', x: 2.4, y: FLOOR_HEIGHT, z: -6.4, neighbors: ['f1_landing', 'f1_hall_c', 'f1_door_library'] },
  { id: 'f1_hall_c', x: 0, y: FLOOR_HEIGHT, z: -1.5, neighbors: ['f1_hall_nw', 'f1_hall_ne', 'f1_hall_s'] },
  { id: 'f1_hall_s', x: 0, y: FLOOR_HEIGHT, z: 5.6, neighbors: ['f1_hall_c', 'f1_door_master', 'f1_door_armory'] },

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

  // Basement Rooms & Corridors (y = BASEMENT_Y)
  { id: 'b1_landing', x: 10.9, y: BASEMENT_Y, z: 6.0, neighbors: ['bstair_bot', 'b1_landing_s'] },
  { id: 'b1_landing_s', x: 9.2, y: BASEMENT_Y, z: 8.6, neighbors: ['b1_landing', 'b1_door_landing'] },
  { id: 'b1_door_landing', x: 4.8, y: BASEMENT_Y, z: 8.6, neighbors: ['b1_landing_s', 'b1_hall_s'] },

  { id: 'b1_hall_s', x: 0, y: BASEMENT_Y, z: 8.6, neighbors: ['b1_door_landing', 'b1_hall_c', 'b1_door_torture'] },
  { id: 'b1_hall_c', x: 0, y: BASEMENT_Y, z: 0.0, neighbors: ['b1_hall_s', 'b1_hall_n'] },
  { id: 'b1_hall_n', x: 0, y: BASEMENT_Y, z: -6.6, neighbors: ['b1_hall_c', 'b1_door_lab', 'b1_door_boiler'] },

  { id: 'b1_door_lab', x: -4.6, y: BASEMENT_Y, z: -6.4, neighbors: ['b1_hall_n', 'b1_lab_c'] },
  { id: 'b1_lab_c', x: -7.5, y: BASEMENT_Y, z: -6.4, neighbors: ['b1_door_lab', 'b1_lab_s'] },
  { id: 'b1_lab_s', x: -7.5, y: BASEMENT_Y, z: -2.0, neighbors: ['b1_lab_c', 'b1_torture_n'] },

  { id: 'b1_door_torture', x: -4.6, y: BASEMENT_Y, z: 5.6, neighbors: ['b1_hall_s', 'b1_torture_c'] },
  { id: 'b1_torture_n', x: -7.5, y: BASEMENT_Y, z: 2.5, neighbors: ['b1_lab_s', 'b1_torture_c'] },
  { id: 'b1_torture_c', x: -7.2, y: BASEMENT_Y, z: 7.0, neighbors: ['b1_door_torture', 'b1_torture_n', 'b1_torture_s'] },
  { id: 'b1_torture_s', x: -7.8, y: BASEMENT_Y, z: 9.2, neighbors: ['b1_torture_c'] },

  { id: 'b1_door_boiler', x: 4.6, y: BASEMENT_Y, z: -6.9, neighbors: ['b1_hall_n', 'b1_boiler_c'] },
  { id: 'b1_boiler_c', x: 7.6, y: BASEMENT_Y, z: -6.9, neighbors: ['b1_door_boiler', 'b1_boiler_s'] },
  { id: 'b1_boiler_s', x: 7.6, y: BASEMENT_Y, z: -1.5, neighbors: ['b1_boiler_c', 'b1_boil_exit'] },
  { id: 'b1_boil_exit', x: 7.6, y: BASEMENT_Y, z: 4.0, neighbors: ['b1_boiler_s', 'b1_landing_s'] },
];

export const PATROL_ROUTE: string[] = [
  'f1_hall_c',
  'f1_attic_c',
  'f1_master_c',
  'f1_arm_c',
  'f1_lib_c',
  'f1_landing',
  'stair_bot',
  'f0_hall_c',
  'f0_hall_s2',
  'f0_door_fus_w',
  'f0_bstair_entry',
  'b1_landing_s',
  'b1_hall_s',
  'b1_torture_c',
  'b1_lab_c',
  'b1_boiler_c',
  'b1_landing_s',
  'f0_bstair_entry',
  'f0_kit_c',
  'f0_garage_entry',
  'f0_liv_c',
  'f0_stu_c',
  'f0_stair_approach',
  'stair_top',
];

export const PLAYER_SPAWN: { x: number; y: number; z: number; yaw: number } = {
  x: -8.5,
  y: 0,
  z: -8.5,
  yaw: -Math.PI / 2,
};

export const GRANNY_SPAWN: { x: number; y: number; z: number; yaw: number } = {
  x: 0.0,
  y: FLOOR_HEIGHT,
  z: 5.6,
  yaw: Math.PI,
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
