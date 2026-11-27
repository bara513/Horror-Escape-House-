import {
  BASEMENT_STAIR_BOUNDS,
  BASEMENT_Y,
  DIFFICULTY_CONFIGS,
  FLOOR_HEIGHT,
  FRONT_DOOR_LOCK_NAMES,
  GRANNY_RADIUS,
  GRANNY_SPAWN,
  HIDING_SPOTS,
  ITEM_CATALOG,
  MISSION_INTERACTABLES,
  NAV_GRAPH,
  PATROL_ROUTE,
  PLAYER_RADIUS,
  PLAYER_SPAWN,
  STAIR_BOUNDS,
  STATIC_COLLIDERS,
  createInitialDoors,
  createInitialItems,
  createInitialTraps,
  isOnBasementStairs,
  isOnUpperStairs,
  resolveActorElevation,
} from './houseLayout';
import type {
  AABB,
  Difficulty,
  DoorDef,
  HidingSpotDef,
  HudSnapshot,
  LockId,
  MissionInteractableDef,
  MissionStepSummary,
  SimEvent,
  SimulationState,
  Vec2,
  Vec3,
  WorldItem,
} from './types';

export interface SimInput {
  moveForward: number; // -1..1
  moveRight: number;   // -1..1
  yawDelta: number;
  pitchDelta: number;
  toggleCrouchPressed: boolean;
  interactPressed: boolean;
  dropPressed: boolean;
  toggleFlashlightPressed: boolean;
}

const NODE_MAP = new Map(NAV_GRAPH.map((n) => [n.id, n]));
export const JUMPSCARE_DURATION = 1.55;
export const DAY5_CUTSCENE_DURATION = 5.4;

function resolveFlatFloorY(y: number): number {
  if (y <= BASEMENT_Y * 0.5) return BASEMENT_Y;
  if (y >= FLOOR_HEIGHT * 0.5) return FLOOR_HEIGHT;
  return 0;
}

export function getDoorCollider(door: DoorDef): AABB | null {
  if (door.openProgress > 0.45 && !door.isFrontExit) return null;
  const halfW = door.width * 0.5;
  const halfThick = 0.14;
  if (door.axis === 'z') {
    return {
      id: door.id,
      minX: door.x - halfThick,
      maxX: door.x + halfThick,
      minY: door.y,
      maxY: door.y + 2.6,
      minZ: door.z - halfW,
      maxZ: door.z + halfW,
      materialType: 'wood',
      blocksSight: door.openProgress < 0.35,
    };
  }
  return {
    id: door.id,
    minX: door.x - halfW,
    maxX: door.x + halfW,
    minY: door.y,
    maxY: door.y + 2.6,
    minZ: door.z - halfThick,
    maxZ: door.z + halfThick,
    materialType: 'wood',
    blocksSight: door.openProgress < 0.35,
  };
}

export function resolveCircleAABB(
  x: number,
  feetY: number,
  z: number,
  radius: number,
  colliders: AABB[],
): Vec2 {
  let px = x;
  let pz = z;
  const actorMinY = feetY + 0.35;
  const actorMaxY = feetY + 1.65;

  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < colliders.length; i++) {
      const b = colliders[i];
      if (actorMaxY <= b.minY || actorMinY >= b.maxY) continue;

      const closestX = Math.max(b.minX, Math.min(px, b.maxX));
      const closestZ = Math.max(b.minZ, Math.min(pz, b.maxZ));
      const dx = px - closestX;
      const dz = pz - closestZ;
      const distSq = dx * dx + dz * dz;

      if (distSq < radius * radius) {
        if (distSq > 1e-8) {
          const dist = Math.sqrt(distSq);
          const overlap = radius - dist;
          px += (dx / dist) * overlap;
          pz += (dz / dist) * overlap;
        } else {
          const penLeft = Math.abs(px - b.minX);
          const penRight = Math.abs(b.maxX - px);
          const penTop = Math.abs(pz - b.minZ);
          const penBottom = Math.abs(b.maxZ - pz);
          const minPen = Math.min(penLeft, penRight, penTop, penBottom);
          if (minPen === penLeft) px = b.minX - radius;
          else if (minPen === penRight) px = b.maxX + radius;
          else if (minPen === penTop) pz = b.minZ - radius;
          else pz = b.maxZ + radius;
        }
      }
    }
  }

  return { x: px, z: pz };
}

function segmentIntersectsAABB3D(
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  box: AABB,
): boolean {
  const dx = bx - ax;
  const dy = by - ay;
  const dz = bz - az;
  let tmin = 0;
  let tmax = 1;

  const axes: Array<[number, number, number, number]> = [
    [ax, dx, box.minX, box.maxX],
    [ay, dy, box.minY, box.maxY],
    [az, dz, box.minZ, box.maxZ],
  ];

  for (let k = 0; k < 3; k++) {
    const [orig, dir, bmin, bmax] = axes[k];
    if (Math.abs(dir) < 1e-8) {
      if (orig < bmin || orig > bmax) return false;
    } else {
      const invD = 1 / dir;
      let t1 = (bmin - orig) * invD;
      let t2 = (bmax - orig) * invD;
      if (t1 > t2) {
        const tmp = t1;
        t1 = t2;
        t2 = tmp;
      }
      tmin = Math.max(tmin, t1);
      tmax = Math.min(tmax, t2);
      if (tmin > tmax) return false;
    }
  }

  return true;
}

export function hasLineOfSight(
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
  doors: DoorDef[],
): boolean {
  // Check Floor 1 floor slab occlusion (y = FLOOR_HEIGHT - 0.15)
  const slabY1 = FLOOR_HEIGHT - 0.15;
  if ((ay < slabY1 && by > slabY1) || (by < slabY1 && ay > slabY1)) {
    const dy = by - ay;
    if (Math.abs(dy) > 1e-6) {
      const t = (slabY1 - ay) / dy;
      const ix = ax + (bx - ax) * t;
      const iz = az + (bz - az) * t;
      const overUpperStairwell =
        ix >= STAIR_BOUNDS.minX - 0.15 &&
        ix <= STAIR_BOUNDS.maxX + 0.15 &&
        iz >= STAIR_BOUNDS.endZ - 0.15 &&
        iz <= STAIR_BOUNDS.startZ + 0.15;
      if (!overUpperStairwell) return false;
    }
  }

  // Check Floor 0 / Basement ceiling slab occlusion (y = -0.15)
  const slabY0 = -0.15;
  if ((ay < slabY0 && by > slabY0) || (by < slabY0 && ay > slabY0)) {
    const dy = by - ay;
    if (Math.abs(dy) > 1e-6) {
      const t = (slabY0 - ay) / dy;
      const ix = ax + (bx - ax) * t;
      const iz = az + (bz - az) * t;
      const overBaseStairwell =
        ix >= BASEMENT_STAIR_BOUNDS.startX - 0.15 &&
        ix <= BASEMENT_STAIR_BOUNDS.endX + 0.15 &&
        iz >= BASEMENT_STAIR_BOUNDS.minZ - 0.15 &&
        iz <= BASEMENT_STAIR_BOUNDS.maxZ + 0.15;
      if (!overBaseStairwell) return false;
    }
  }

  for (let i = 0; i < STATIC_COLLIDERS.length; i++) {
    const c = STATIC_COLLIDERS[i];
    if (!c.blocksSight) continue;
    if (segmentIntersectsAABB3D(ax, ay, az, bx, by, bz, c)) return false;
  }
  for (let i = 0; i < doors.length; i++) {
    const dc = getDoorCollider(doors[i]);
    if (dc && dc.blocksSight && segmentIntersectsAABB3D(ax, ay, az, bx, by, bz, dc)) {
      return false;
    }
  }
  return true;
}

export function findNearestNavNode(x: number, y: number, z: number): string {
  const onUpper = isOnUpperStairs(x, z, y);
  const onBase = isOnBasementStairs(x, z, y);
  let bestId = NAV_GRAPH[0].id;
  let bestDist = Infinity;

  for (let i = 0; i < NAV_GRAPH.length; i++) {
    const n = NAV_GRAPH[i];
    if (n.isStairInterior) {
      if (n.id.startsWith('stair_') && !onUpper) continue;
      if (n.id.startsWith('bstair_') && !onBase) continue;
    }
    const dy = (n.y - y) * 2.1;
    const d = (n.x - x) * (n.x - x) + dy * dy + (n.z - z) * (n.z - z);
    if (d < bestDist) {
      bestDist = d;
      bestId = n.id;
    }
  }
  return bestId;
}

export function findPathBetweenPoints(
  fromX: number,
  fromY: number,
  fromZ: number,
  toX: number,
  toY: number,
  toZ: number,
): Vec3[] {
  const startId = findNearestNavNode(fromX, fromY, fromZ);
  const goalId = findNearestNavNode(toX, toY, toZ);

  if (startId === goalId) {
    return [{ x: toX, y: toY, z: toZ }];
  }

  const dist = new Map<string, number>();
  const prev = new Map<string, string | null>();
  const unvisited = new Set<string>(NAV_GRAPH.map((n) => n.id));

  for (const n of NAV_GRAPH) {
    dist.set(n.id, Infinity);
    prev.set(n.id, null);
  }
  dist.set(startId, 0);

  while (unvisited.size > 0) {
    let curr: string | null = null;
    let currD = Infinity;
    for (const id of unvisited) {
      const d = dist.get(id) ?? Infinity;
      if (d < currD) {
        currD = d;
        curr = id;
      }
    }
    if (!curr || currD === Infinity || curr === goalId) break;
    unvisited.delete(curr);

    const currNode = NODE_MAP.get(curr)!;
    for (const nbId of currNode.neighbors) {
      if (!unvisited.has(nbId)) continue;
      const nb = NODE_MAP.get(nbId)!;
      const edgeCost = Math.hypot(
        nb.x - currNode.x,
        (nb.y - currNode.y) * 1.2,
        nb.z - currNode.z,
      );
      const alt = currD + edgeCost;
      if (alt < (dist.get(nbId) ?? Infinity)) {
        dist.set(nbId, alt);
        prev.set(nbId, curr);
      }
    }
  }

  const nodeIds: string[] = [];
  let trace: string | null = goalId;
  while (trace) {
    nodeIds.push(trace);
    trace = prev.get(trace) ?? null;
  }
  nodeIds.reverse();

  const waypoints: Vec3[] = [];
  for (let i = 0; i < nodeIds.length; i++) {
    const n = NODE_MAP.get(nodeIds[i]);
    if (n) waypoints.push({ x: n.x, y: n.y, z: n.z });
  }
  waypoints.push({ x: toX, y: toY, z: toZ });
  return waypoints;
}

export function createSimulation(
  difficulty: Difficulty = 'normal',
  initialGameState: SimulationState['gameState'] = 'title',
): SimulationState {
  const firstPatrolNode = NODE_MAP.get(PATROL_ROUTE[0])!;
  return {
    gameState: initialGameState,
    difficulty,
    day: 1,
    maxDays: 5,
    elapsedSeconds: 0,
    outcome: 'none',
    jumpscareTimer: 0,
    day5CutsceneTimer: 0,
    dayTransitionTimer: 0,
    dayTransitionMessage: '',
    readingLore: false,
    player: {
      x: PLAYER_SPAWN.x,
      feetY: PLAYER_SPAWN.y,
      y: PLAYER_SPAWN.y + 1.65,
      z: PLAYER_SPAWN.z,
      yaw: PLAYER_SPAWN.yaw,
      pitch: 0,
      isCrouching: false,
      isHidden: false,
      hiddenSpotId: null,
      heldItem: null,
      flashlightOn: true,
      bowCooldown: 0,
      trappedTimer: 0,
      bobPhase: 0,
      noiseLevel: 0,
    },
    granny: {
      x: GRANNY_SPAWN.x,
      y: GRANNY_SPAWN.y,
      z: GRANNY_SPAWN.z,
      yaw: GRANNY_SPAWN.yaw,
      state: 'patrol',
      targetX: firstPatrolNode.x,
      targetY: firstPatrolNode.y,
      targetZ: firstPatrolNode.z,
      lastChaseX: GRANNY_SPAWN.x,
      lastChaseY: GRANNY_SPAWN.y,
      lastChaseZ: GRANNY_SPAWN.z,
      hasChaseTrail: false,
      trapCooldown: 0,
      stuckTimer: 0,
      patrolIndex: 0,
      pathQueue: findPathBetweenPoints(
        GRANNY_SPAWN.x,
        GRANNY_SPAWN.y,
        GRANNY_SPAWN.z,
        firstPatrolNode.x,
        firstPatrolNode.y,
        firstPatrolNode.z,
      ),
      stateTimer: 0,
      windupTimer: 0,
      stunTimer: 0,
      walkPhase: 0,
      lastAlertTime: -10,
      sawPlayerHide: false,
    },
    locks: {
      plank: true,
      wire: true,
      padlock: true,
      master: true,
    },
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
    doors: createInitialDoors(),
    items: createInitialItems(),
    traps: createInitialTraps(difficulty),
    recentNoise: null,
    hitstopTimer: 0,
    trauma: 0,
    bannerMessage:
      'استكشف الطابقين والطابق السفلي وأنجز المهام السرية لفتح أقفال الباب الرئيسي!',
    bannerTimer: 5.5,
  };
}

export function resetDayPositions(sim: SimulationState): void {
  const firstPatrolNode = NODE_MAP.get(PATROL_ROUTE[0])!;
  sim.jumpscareTimer = 0;
  sim.day5CutsceneTimer = 0;
  sim.readingLore = false;

  sim.player.x = PLAYER_SPAWN.x;
  sim.player.feetY = PLAYER_SPAWN.y;
  sim.player.z = PLAYER_SPAWN.z;
  sim.player.y = PLAYER_SPAWN.y + 1.65;
  sim.player.yaw = PLAYER_SPAWN.yaw;
  sim.player.pitch = 0;
  sim.player.isCrouching = false;
  sim.player.isHidden = false;
  sim.player.hiddenSpotId = null;
  sim.player.bowCooldown = 0;
  sim.player.trappedTimer = 0;
  sim.player.noiseLevel = 0;

  if (sim.player.heldItem) {
    const item = sim.items.find(
      (it) => it.itemId === sim.player.heldItem && it.pickedUp,
    );
    if (item) {
      item.pickedUp = false;
      item.x = -7.0;
      item.y = 0.25;
      item.z = -8.5;
    }
    sim.player.heldItem = null;
  }

  sim.granny.x = GRANNY_SPAWN.x;
  sim.granny.y = GRANNY_SPAWN.y;
  sim.granny.z = GRANNY_SPAWN.z;
  sim.granny.yaw = GRANNY_SPAWN.yaw;
  sim.granny.state = 'patrol';
  sim.granny.patrolIndex = 0;
  sim.granny.targetX = firstPatrolNode.x;
  sim.granny.targetY = firstPatrolNode.y;
  sim.granny.targetZ = firstPatrolNode.z;
  sim.granny.hasChaseTrail = false;
  sim.granny.stuckTimer = 0;
  sim.granny.pathQueue = findPathBetweenPoints(
    GRANNY_SPAWN.x,
    GRANNY_SPAWN.y,
    GRANNY_SPAWN.z,
    firstPatrolNode.x,
    firstPatrolNode.y,
    firstPatrolNode.z,
  );
  sim.granny.stateTimer = 0;
  sim.granny.windupTimer = 0;
  sim.granny.stunTimer = 0;
  sim.granny.sawPlayerHide = false;
  sim.recentNoise = null;
  sim.hitstopTimer = 0;
}

export function closeLoreReading(sim: SimulationState): void {
  sim.readingLore = false;
}

export function skipDay5Cutscene(sim: SimulationState): void {
  if (sim.day5CutsceneTimer > 0) {
    sim.day5CutsceneTimer = 0;
    sim.gameState = 'gameover';
    sim.outcome = 'caught_final';
  }
}

export function emitNoise(
  sim: SimulationState,
  x: number,
  y: number,
  z: number,
  radius: number,
  labelAr: string,
): void {
  const cfg = DIFFICULTY_CONFIGS[sim.difficulty];
  const effectiveRadius = radius * cfg.hearingMultiplier;
  sim.recentNoise = { x, y, z, radius: effectiveRadius, age: 0, labelAr };
  sim.player.noiseLevel = Math.min(1, Math.max(sim.player.noiseLevel, radius / 18));

  const distToGranny = Math.hypot(
    sim.granny.x - x,
    (sim.granny.y - y) * 1.35,
    sim.granny.z - z,
  );
  if (
    distToGranny <= effectiveRadius &&
    sim.granny.state !== 'chase' &&
    sim.granny.state !== 'attack_windup' &&
    sim.granny.state !== 'stunned'
  ) {
    sim.granny.state = 'investigate';
    sim.granny.targetX = x;
    sim.granny.targetY = y;
    sim.granny.targetZ = z;
    sim.granny.stateTimer = 8.5;
    sim.granny.pathQueue = findPathBetweenPoints(
      sim.granny.x,
      sim.granny.y,
      sim.granny.z,
      x,
      y,
      z,
    );
  }
}

export function countUnlockedLocks(locks: SimulationState['locks']): number {
  let count = 0;
  if (!locks.plank) count++;
  if (!locks.wire) count++;
  if (!locks.padlock) count++;
  if (!locks.master) count++;
  return count;
}

export type InteractTarget =
  | { kind: 'item'; item: WorldItem; promptAr: string }
  | { kind: 'mission'; def: MissionInteractableDef; canActivate: boolean; promptAr: string }
  | { kind: 'hide_enter'; spot: HidingSpotDef; promptAr: string }
  | { kind: 'hide_exit'; spot: HidingSpotDef; promptAr: string }
  | { kind: 'door'; door: DoorDef; promptAr: string }
  | { kind: 'front_exit'; door: DoorDef; nextLock: LockId | null; promptAr: string };

export function findInteractTarget(sim: SimulationState): InteractTarget | null {
  const p = sim.player;

  if (p.isHidden && p.hiddenSpotId) {
    const spot = HIDING_SPOTS.find((s) => s.id === p.hiddenSpotId);
    if (spot) {
      return {
        kind: 'hide_exit',
        spot,
        promptAr: `اخرج من ${spot.labelAr}`,
      };
    }
  }

  const dirX = -Math.sin(p.yaw);
  const dirZ = -Math.cos(p.yaw);

  let bestScore = Infinity;
  let bestTarget: InteractTarget | null = null;

  // 1. Check Front Exit Door (Floor 0)
  const frontDoor = sim.doors.find((d) => d.isFrontExit);
  if (frontDoor && Math.abs(frontDoor.y - p.feetY) < 1.6) {
    const dx = frontDoor.x - p.x;
    const dz = frontDoor.z - p.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 2.65) {
      const dot = (dx * dirX + dz * dirZ) / Math.max(dist, 0.001);
      if (dot > 0.35) {
        const nextLock = getMatchingOrNextLock(sim);
        let promptAr = '';
        if (countUnlockedLocks(sim.locks) === 4) {
          promptAr = 'افتح الباب الرئيسي واهرب!';
        } else if (nextLock.canUnlock) {
          promptAr = `فك ${FRONT_DOOR_LOCK_NAMES[nextLock.lockId!].nameAr}`;
        } else {
          const lockedNames: string[] = [];
          if (sim.locks.plank) lockedNames.push('المطرقة');
          if (sim.locks.wire) lockedNames.push('قاطع الأسلاك');
          if (sim.locks.padlock) lockedNames.push('مفتاح القفل');
          if (sim.locks.master) lockedNames.push('المفتاح الرئيسي');
          promptAr = `الباب مقفل — تحتاج: ${lockedNames[0]}`;
        }
        return {
          kind: 'front_exit',
          door: frontDoor,
          nextLock: nextLock.canUnlock ? nextLock.lockId : null,
          promptAr,
        };
      }
    }
  }

  // 2. Check Revealed World Items
  for (let i = 0; i < sim.items.length; i++) {
    const it = sim.items[i];
    if (it.pickedUp || !it.revealed) continue;
    if (Math.abs(it.y - (p.feetY + 0.85)) > 1.8) continue;
    const dx = it.x - p.x;
    const dz = it.z - p.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 2.3) {
      const dot = (dx * dirX + dz * dirZ) / Math.max(dist, 0.001);
      if (dot > 0.42) {
        const score = dist - dot * 0.65;
        if (score < bestScore) {
          bestScore = score;
          bestTarget = {
            kind: 'item',
            item: it,
            promptAr: `التقط ${it.nameAr}`,
          };
        }
      }
    }
  }

  // 3. Check Legendary Mission Interactables + Lore Easter Egg
  for (let i = 0; i < MISSION_INTERACTABLES.length; i++) {
    const def = MISSION_INTERACTABLES[i];
    if (Math.abs(def.y - (p.feetY + 0.9)) > 1.85) continue;

    if (def.id === 'breaker_box' && sim.missions.fuseInstalled) continue;
    if (def.id === 'electronic_safe' && sim.missions.safeOpened) continue;
    if (def.id === 'nailed_crate' && sim.missions.crateOpened) continue;
    if (def.id === 'grandfather_clock' && sim.missions.clockFixed) continue;
    if (def.id === 'boiler_unit' && sim.missions.boilerFixed) continue;
    if (def.id === 'rusted_chest' && sim.missions.chestMelted) continue;

    const dx = def.x - p.x;
    const dz = def.z - p.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 2.5) {
      const dot = (dx * dirX + dz * dirZ) / Math.max(dist, 0.001);
      if (dot > 0.35) {
        let canActivate = false;
        let promptAr = def.nameAr;

        if (def.id === 'breaker_box') {
          canActivate = p.heldItem === 'fuse';
          promptAr = canActivate
            ? 'ركّب فيوز الكهرباء في اللوحة'
            : 'لوحة الكهرباء معطلة — تحتاج: فيوز الكهرباء';
        } else if (def.id === 'electronic_safe') {
          canActivate = false;
          promptAr = 'خزنة مقفلة — أعد الكهرباء من لوحة العلية أولاً';
        } else if (def.id === 'nailed_crate') {
          canActivate = p.heldItem === 'crowbar';
          promptAr = canActivate
            ? 'اكسر الصندوق بالعتلة الحديدية'
            : 'صندوق مغلق بالمسامير — تحتاج: العتلة الحديدية';
        } else if (def.id === 'grandfather_clock') {
          canActivate = p.heldItem === 'clock_cog';
          promptAr = canActivate
            ? 'ركّب ترس الساعة في ساعة الجد'
            : 'ساعة متوقفة — تحتاج: ترس الساعة';
        } else if (def.id === 'boiler_unit') {
          canActivate = p.heldItem === 'steam_valve';
          promptAr = canActivate
            ? 'ركّب صمام البخار لإغلاق المرجل'
            : 'مرجل البخار يتسرب — تحتاج: صمام البخار';
        } else if (def.id === 'rusted_chest') {
          canActivate = p.heldItem === 'chemical_acid';
          promptAr = canActivate
            ? 'اسكب الأسيد الكيميائي لإذابة قفل الصندوق'
            : 'صندوق فولاذي صدئ — تحتاج: الأسيد الكيميائي';
        } else if (def.id === 'lore_note') {
          canActivate = true;
          promptAr = 'اقرأ المذكرة السرية (قصة المنزل)';
        }

        const score = dist - dot * 0.55;
        if (score < bestScore) {
          bestScore = score;
          bestTarget = {
            kind: 'mission',
            def,
            canActivate,
            promptAr,
          };
        }
      }
    }
  }

  // 4. Check Hiding Spots on Same Floor
  for (let i = 0; i < HIDING_SPOTS.length; i++) {
    const spot = HIDING_SPOTS[i];
    if (Math.abs(spot.y - p.feetY) > 1.6) continue;
    const dx = spot.x - p.x;
    const dz = spot.z - p.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 2.35) {
      const dot = (dx * dirX + dz * dirZ) / Math.max(dist, 0.001);
      if (dot > 0.35) {
        const score = dist - dot * 0.5;
        if (score < bestScore) {
          bestScore = score;
          bestTarget = {
            kind: 'hide_enter',
            spot,
            promptAr: `اختبئ في ${spot.labelAr}`,
          };
        }
      }
    }
  }

  // 5. Check Interior Doors on Same Floor
  for (let i = 0; i < sim.doors.length; i++) {
    const door = sim.doors[i];
    if (door.isFrontExit) continue;
    if (Math.abs(door.y - p.feetY) > 1.6) continue;
    const dx = door.x - p.x;
    const dz = door.z - p.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 2.4) {
      const dot = (dx * dirX + dz * dirZ) / Math.max(dist, 0.001);
      if (dot > 0.4) {
        const score = dist - dot * 0.45;
        if (score < bestScore) {
          bestScore = score;
          bestTarget = {
            kind: 'door',
            door,
            promptAr: door.isOpen
              ? `أغلق ${door.labelAr}`
              : `افتح ${door.labelAr}`,
          };
        }
      }
    }
  }

  return bestTarget;
}

function getMatchingOrNextLock(sim: SimulationState): {
  canUnlock: boolean;
  lockId: LockId | null;
} {
  const held = sim.player.heldItem;
  if (held === 'hammer' && sim.locks.plank) return { canUnlock: true, lockId: 'plank' };
  if (held === 'wire_cutters' && sim.locks.wire) return { canUnlock: true, lockId: 'wire' };
  if (held === 'padlock_key' && sim.locks.padlock) return { canUnlock: true, lockId: 'padlock' };
  if (held === 'master_key' && sim.locks.master) return { canUnlock: true, lockId: 'master' };
  return { canUnlock: false, lockId: null };
}

function setBanner(sim: SimulationState, msg: string, duration = 3.6): void {
  sim.bannerMessage = msg;
  sim.bannerTimer = duration;
}

function revealWorldItem(sim: SimulationState, uid: string): void {
  const it = sim.items.find((item) => item.uid === uid);
  if (it) {
    it.revealed = true;
  }
}

export function stepSimulation(
  sim: SimulationState,
  input: SimInput,
  rawDt: number,
): SimEvent[] {
  const events: SimEvent[] = [];
  const dt = Math.min(rawDt, 0.05);

  if (sim.gameState !== 'playing') {
    return events;
  }

  sim.trauma = Math.max(0, sim.trauma - dt * 1.4);
  if (sim.bannerTimer > 0) {
    sim.bannerTimer = Math.max(0, sim.bannerTimer - dt);
    if (sim.bannerTimer === 0) sim.bannerMessage = '';
  }

  // Pause simulation gently while reading Easter Egg lore sheet
  if (sim.readingLore) {
    if (input.interactPressed || input.dropPressed) {
      sim.readingLore = false;
    }
    return events;
  }

  // 1. Real 3D Jumpscare Sequence before Day transition / Day 5 execution cutscene
  if (sim.jumpscareTimer > 0) {
    sim.jumpscareTimer = Math.max(0, sim.jumpscareTimer - dt);
    sim.trauma = 0.85;
    if (sim.jumpscareTimer === 0) {
      if (sim.day >= sim.maxDays) {
        // Transition into Day 5 Basement Execution Story Cutscene!
        sim.day5CutsceneTimer = DAY5_CUTSCENE_DURATION;
        sim.player.isHidden = false;
        sim.player.x = -7.2;
        sim.player.feetY = BASEMENT_Y;
        sim.player.y = BASEMENT_Y + 0.65;
        sim.player.z = 7.45;
        sim.player.yaw = 0; // Looking North toward Granny
        sim.player.pitch = 0.25;
        sim.granny.x = -7.2;
        sim.granny.y = BASEMENT_Y;
        sim.granny.z = 5.95;
        sim.granny.yaw = Math.PI; // Facing +Z toward player
        sim.granny.state = 'attack_windup';
      } else {
        sim.day += 1;
        sim.dayTransitionTimer = 2.0;
        sim.dayTransitionMessage = `أمسكت بك الجدة... بداية اليوم ${sim.day}`;
      }
    }
    return events;
  }

  // 2. Day 5 Final Story & Execution Cutscene in the Basement
  if (sim.day5CutsceneTimer > 0) {
    const prev = sim.day5CutsceneTimer;
    sim.day5CutsceneTimer = Math.max(0, sim.day5CutsceneTimer - dt);
    if (prev > 0.35 && sim.day5CutsceneTimer <= 0.35) {
      sim.trauma = 1.0;
      events.push({ type: 'jumpscare' });
    }
    if (sim.day5CutsceneTimer === 0) {
      sim.gameState = 'gameover';
      sim.outcome = 'caught_final';
    }
    return events;
  }

  // 3. Day Transition Overlay (Days 1-4)
  if (sim.dayTransitionTimer > 0) {
    sim.dayTransitionTimer = Math.max(0, sim.dayTransitionTimer - dt);
    if (sim.dayTransitionTimer === 0) {
      resetDayPositions(sim);
      sim.dayTransitionMessage = '';
      setBanner(sim, `اليوم ${sim.day} من ${sim.maxDays} — كن أكثر حذراً!`, 3.5);
    }
    return events;
  }

  if (sim.hitstopTimer > 0) {
    sim.hitstopTimer = Math.max(0, sim.hitstopTimer - dt);
    return events;
  }

  sim.elapsedSeconds += dt;
  const cfg = DIFFICULTY_CONFIGS[sim.difficulty];
  const p = sim.player;

  p.noiseLevel = Math.max(0, p.noiseLevel - dt * 1.6);
  if (p.bowCooldown > 0) {
    p.bowCooldown = Math.max(0, p.bowCooldown - dt);
  }

  if (input.toggleFlashlightPressed) {
    p.flashlightOn = !p.flashlightOn;
    events.push({ type: 'flashlight' });
  }

  if (input.toggleCrouchPressed && !p.isHidden) {
    p.isCrouching = !p.isCrouching;
  }

  p.yaw += input.yawDelta;
  p.pitch = Math.max(-1.35, Math.min(1.35, p.pitch + input.pitchDelta));

  // Interaction
  if (input.interactPressed) {
    const target = findInteractTarget(sim);
    if (target) {
      if (target.kind === 'hide_exit') {
        p.isHidden = false;
        p.hiddenSpotId = null;
        p.x = target.spot.exitX;
        p.feetY = target.spot.exitY;
        p.z = target.spot.exitZ;
        p.y = target.spot.exitY + 1.65;
        events.push({ type: 'hide_exit' });
      } else if (target.kind === 'hide_enter') {
        p.isHidden = true;
        p.hiddenSpotId = target.spot.id;
        p.isCrouching = false;
        p.x = target.spot.x;
        p.feetY = target.spot.y;
        p.z = target.spot.z;
        p.yaw = target.spot.lookYaw;
        p.pitch = 0;
        p.y = target.spot.y + (target.spot.type === 'bed' ? 0.52 : 1.45);
        const distG = Math.hypot(
          sim.granny.x - p.x,
          (sim.granny.y - p.feetY) * 1.5,
          sim.granny.z - p.z,
        );
        sim.granny.sawPlayerHide =
          sim.granny.state === 'chase' &&
          distG < cfg.sightRange &&
          hasLineOfSight(
            sim.granny.x,
            sim.granny.y + 1.38,
            sim.granny.z,
            p.x,
            p.y,
            p.z,
            sim.doors,
          );
        events.push({ type: 'hide_enter' });
      } else if (target.kind === 'item') {
        if (p.heldItem) {
          const prevItem = sim.items.find(
            (it) => it.itemId === p.heldItem && it.pickedUp,
          );
          if (prevItem) {
            prevItem.pickedUp = false;
            prevItem.x = target.item.x;
            prevItem.y = target.item.y;
            prevItem.z = target.item.z;
          }
        }
        target.item.pickedUp = true;
        p.heldItem = target.item.itemId;
        setBanner(sim, `التقطت ${target.item.nameAr} — ${target.item.hintAr}`, 4.0);
        events.push({ type: 'pickup', itemId: target.item.itemId });
      } else if (target.kind === 'mission') {
        if (target.def.id === 'lore_note') {
          sim.missions.loreFound = true;
          sim.readingLore = true;
          setBanner(sim, 'اكتشفت المذكرة السرية المنسية في القبو!', 4.0);
          events.push({
            type: 'lore_open',
            x: target.def.x,
            y: target.def.y,
            z: target.def.z,
          });
        } else if (target.def.id === 'boiler_unit' && target.canActivate) {
          sim.missions.boilerFixed = true;
          p.heldItem = null;
          revealWorldItem(sim, 'item_chemical_acid');
          emitNoise(sim, target.def.x, target.def.y, target.def.z, 12.0, 'إصلاح مرجل البخار!');
          setBanner(
            sim,
            'توقف تسرب البخار! انفتح المختبر الكيميائي بالقبو — التقط الأسيد الكيميائي!',
            4.6,
          );
          events.push({
            type: 'mission_step',
            x: target.def.x,
            y: target.def.y,
            z: target.def.z,
          });
        } else if (target.def.id === 'rusted_chest' && target.canActivate) {
          sim.missions.chestMelted = true;
          p.heldItem = null;
          revealWorldItem(sim, 'item_clock_cog');
          emitNoise(sim, target.def.x, target.def.y, target.def.z, 10.5, 'ذوبان قفل الصندوق!');
          setBanner(
            sim,
            'ذاب القفل الصدئ! التقط ترس الساعة من الصندوق الفولاذي بالقبو!',
            4.5,
          );
          events.push({
            type: 'mission_step',
            x: target.def.x,
            y: target.def.y,
            z: target.def.z,
          });
        } else if (target.def.id === 'breaker_box' && target.canActivate) {
          sim.missions.fuseInstalled = true;
          sim.missions.safeOpened = true;
          p.heldItem = null;
          revealWorldItem(sim, 'item_master_key');
          emitNoise(sim, target.def.x, target.def.y, target.def.z, 10.0, 'تشغيل لوحة الكهرباء!');
          setBanner(
            sim,
            'عادت الكهرباء! فُتحت الخزنة الإلكترونية في جناح الجدة بالطابق الثاني!',
            4.5,
          );
          events.push({
            type: 'mission_step',
            x: target.def.x,
            y: target.def.y,
            z: target.def.z,
          });
        } else if (target.def.id === 'nailed_crate' && target.canActivate) {
          sim.missions.crateOpened = true;
          p.heldItem = null;
          revealWorldItem(sim, 'item_wire_cutters');
          emitNoise(sim, target.def.x, target.def.y, target.def.z, 13.5, 'كسر الصندوق الخشبي!');
          setBanner(
            sim,
            'فتحت الصندوق المغلق! التقط قاطع الأسلاك من داخله!',
            4.2,
          );
          events.push({
            type: 'mission_step',
            x: target.def.x,
            y: target.def.y,
            z: target.def.z,
          });
        } else if (target.def.id === 'grandfather_clock' && target.canActivate) {
          sim.missions.clockFixed = true;
          p.heldItem = null;
          revealWorldItem(sim, 'item_padlock_key');
          emitNoise(sim, target.def.x, target.def.y, target.def.z, 15.0, 'رنين ساعة الجد!');
          setBanner(
            sim,
            'دارت عقارب الساعة وانفتح الدرج السري! التقط مفتاح القفل النحاسي!',
            4.5,
          );
          events.push({
            type: 'mission_step',
            x: target.def.x,
            y: target.def.y,
            z: target.def.z,
          });
        } else {
          setBanner(sim, target.promptAr, 3.2);
          events.push({ type: 'lock_rattle' });
        }
      } else if (target.kind === 'door') {
        target.door.isOpen = !target.door.isOpen;
        emitNoise(sim, target.door.x, target.door.y, target.door.z, 7.5, 'صرير باب');
        events.push({
          type: 'door',
          x: target.door.x,
          y: target.door.y,
          z: target.door.z,
        });
      } else if (target.kind === 'front_exit') {
        if (countUnlockedLocks(sim.locks) === 4) {
          target.door.isOpen = true;
          target.door.openProgress = 1;
          sim.gameState = 'gameover';
          sim.outcome = 'escaped';
          events.push({ type: 'escape' });
          return events;
        } else if (target.nextLock) {
          sim.locks[target.nextLock] = false;
          p.heldItem = null;
          const remaining = 4 - countUnlockedLocks(sim.locks);
          emitNoise(sim, target.door.x, target.door.y, target.door.z, 12.0, 'صوت فك قفل!');
          setBanner(
            sim,
            remaining === 0
              ? 'فُتحت جميع الأقفال! تفاعل مع الباب الرئيسي للهروب الآن!'
              : `تم فك ${FRONT_DOOR_LOCK_NAMES[target.nextLock].nameAr}! متبقي ${remaining} أقفال`,
            4.0,
          );
          events.push({
            type: 'unlock',
            lockId: target.nextLock,
            x: target.door.x,
            y: target.door.y,
            z: target.door.z,
          });
        } else {
          emitNoise(sim, target.door.x, target.door.y, target.door.z, 6.0, 'طرق على الباب المقفل');
          setBanner(sim, 'الباب مقفل! أكمل المهام واجمع الأدوات الأربع لفتحه', 3.4);
          events.push({ type: 'lock_rattle' });
        }
      }
    }
  }

  // Drop or Fire Stun Bow [KeyG]
  if (input.dropPressed && p.heldItem && !p.isHidden) {
    if (p.heldItem === 'stun_bow') {
      if (p.bowCooldown > 0) {
        setBanner(
          sim,
          `قوس التخدير قيد التلقيم (${Math.ceil(p.bowCooldown)} ث)`,
          2.0,
        );
      } else {
        p.bowCooldown = 12.0;
        events.push({ type: 'bow_shot', x: p.x, y: p.y, z: p.z });
        emitNoise(sim, p.x, p.feetY, p.z, 11.0, 'إطلاق سهم تخدير');

        const g = sim.granny;
        const cosPitch = Math.cos(p.pitch);
        const rayX = -Math.sin(p.yaw) * cosPitch;
        const rayY = Math.sin(p.pitch);
        const rayZ = -Math.cos(p.yaw) * cosPitch;

        const tx = g.x - p.x;
        const ty = g.y + 1.15 - p.y;
        const tz = g.z - p.z;
        const dist = Math.hypot(tx, ty, tz);

        const dot = dist > 0.001 ? (tx * rayX + ty * rayY + tz * rayZ) / dist : 1;
        const hitOpen =
          dist < 17.5 &&
          dot > 0.85 &&
          g.state !== 'stunned' &&
          hasLineOfSight(p.x, p.y, p.z, g.x, g.y + 1.15, g.z, sim.doors);

        if (hitOpen) {
          g.state = 'stunned';
          g.stunTimer = 22.0;
          g.windupTimer = 0;
          g.pathQueue = [];
          sim.missions.grannyStunCount += 1;
          sim.hitstopTimer = 0.05;
          sim.trauma = 0.22;
          setBanner(
            sim,
            'إصابة مباشرة! الجدة فاقدة للوعي لمدة ٢٢ ثانية!',
            4.2,
          );
          events.push({ type: 'granny_stun', x: g.x, y: g.y + 1.0, z: g.z });
        } else {
          setBanner(sim, 'أطلقت السهم ولم يصب الجدة — جاري إعادة التلقيم', 2.8);
        }
      }
    } else {
      const heldId = p.heldItem;
      const item = sim.items.find((it) => it.itemId === heldId && it.pickedUp);
      if (item) {
        const fwdX = -Math.sin(p.yaw);
        const fwdZ = -Math.cos(p.yaw);
        const dropPos = resolveCircleAABB(
          p.x + fwdX * 0.9,
          p.feetY,
          p.z + fwdZ * 0.9,
          0.2,
          STATIC_COLLIDERS,
        );
        const dropY = resolveActorElevation(dropPos.x, dropPos.z, p.feetY);
        item.pickedUp = false;
        item.x = dropPos.x;
        item.y = dropY + 0.16;
        item.z = dropPos.z;
        p.heldItem = null;
        const noiseRadius = heldId === 'decoy_vase' ? 24.0 : 16.0;
        emitNoise(
          sim,
          dropPos.x,
          dropY,
          dropPos.z,
          noiseRadius,
          `سقوط ${ITEM_CATALOG[heldId].nameAr}`,
        );
        setBanner(
          sim,
          `ألقيت ${ITEM_CATALOG[heldId].nameAr} — صوت عالٍ قد يجذب الجدة!`,
          2.8,
        );
        events.push({
          type: 'drop',
          itemId: heldId,
          x: dropPos.x,
          y: dropY,
          z: dropPos.z,
        });
      }
    }
  }

  // Active colliders (static + closed doors)
  const activeColliders: AABB[] = [...STATIC_COLLIDERS];
  for (let i = 0; i < sim.doors.length; i++) {
    const d = sim.doors[i];
    const targetOpen = d.isOpen ? 1 : 0;
    d.openProgress += (targetOpen - d.openProgress) * Math.min(1, dt * 8);
    const col = getDoorCollider(d);
    if (col) activeColliders.push(col);
  }

  // Bear trap cooldowns
  for (let i = 0; i < sim.traps.length; i++) {
    const tr = sim.traps[i];
    if (tr.triggered && tr.cooldown > 0) {
      tr.cooldown = Math.max(0, tr.cooldown - dt);
      if (tr.cooldown === 0) tr.triggered = false;
    }
  }

  // Player Movement + 3-Floor Staircase Elevation
  if (p.trappedTimer > 0) {
    p.trappedTimer = Math.max(0, p.trappedTimer - dt);
    sim.trauma = Math.max(sim.trauma, 0.25);
  } else if (!p.isHidden) {
    const fwdX = -Math.sin(p.yaw);
    const fwdZ = -Math.cos(p.yaw);
    const rightX = Math.cos(p.yaw);
    const rightZ = -Math.sin(p.yaw);

    let moveX = fwdX * input.moveForward + rightX * input.moveRight;
    let moveZ = fwdZ * input.moveForward + rightZ * input.moveRight;
    const len = Math.hypot(moveX, moveZ);

    if (len > 0.01) {
      moveX /= len;
      moveZ /= len;
      const speed = p.isCrouching ? 2.15 : 4.05;
      const nextPos = resolveCircleAABB(
        p.x + moveX * speed * dt,
        p.feetY,
        p.z + moveZ * speed * dt,
        PLAYER_RADIUS,
        activeColliders,
      );
      const movedDist = Math.hypot(nextPos.x - p.x, nextPos.z - p.z);
      p.x = nextPos.x;
      p.z = nextPos.z;
      p.feetY = resolveActorElevation(p.x, p.z, p.feetY);

      const prevPhase = Math.floor(p.bobPhase / Math.PI);
      p.bobPhase += movedDist * (p.isCrouching ? 1.8 : 2.5);
      const nextPhase = Math.floor(p.bobPhase / Math.PI);
      if (nextPhase !== prevPhase) {
        events.push({ type: 'footstep' });
        if (!p.isCrouching) {
          emitNoise(sim, p.x, p.feetY, p.z, 5.4, 'خطوات');
        }
      }
    }

    const targetEyeY = p.feetY + (p.isCrouching ? 1.0 : 1.65);
    p.y += (targetEyeY - p.y) * Math.min(1, dt * 12);

    if (!p.isCrouching) {
      for (let i = 0; i < sim.traps.length; i++) {
        const tr = sim.traps[i];
        if (!tr.triggered && Math.abs(p.feetY - tr.y) < 1.0) {
          const d = Math.hypot(p.x - tr.x, p.z - tr.z);
          if (d < 0.65) {
            tr.triggered = true;
            tr.cooldown = 14.0;
            p.trappedTimer = 1.9;
            sim.hitstopTimer = 0.05;
            sim.trauma = 0.65;
            emitNoise(sim, tr.x, tr.y, tr.z, 24.0, 'مصيدة دب!');
            setBanner(sim, 'وقعت في مصيدة الدب! الجدة سمعت الصوت!', 3.0);
            events.push({ type: 'trap_snap', x: tr.x, y: tr.y, z: tr.z });
          }
        }
      }
    }
  }

  if (sim.recentNoise) {
    sim.recentNoise.age += dt;
    if (sim.recentNoise.age > 4.0) sim.recentNoise = null;
  }

  stepGrannyAI(sim, dt, activeColliders, events);

  return events;
}

function tryPlaceDynamicBearTrap(
  sim: SimulationState,
  events: SimEvent[],
): { placed: boolean; trapX: number; trapY: number; trapZ: number } {
  const g = sim.granny;
  const cfg = DIFFICULTY_CONFIGS[sim.difficulty];
  if (!g.hasChaseTrail || g.trapCooldown > 0) {
    return { placed: false, trapX: 0, trapY: 0, trapZ: 0 };
  }

  const tx = Math.max(-10.8, Math.min(10.8, g.lastChaseX));
  const tz = Math.max(-10.8, Math.min(10.8, g.lastChaseZ));
  const ty = resolveFlatFloorY(g.lastChaseY);

  // Never block staircases directly
  if (isOnUpperStairs(tx, tz, ty) || isOnBasementStairs(tx, tz, ty)) {
    g.hasChaseTrail = false;
    return { placed: false, trapX: 0, trapY: 0, trapZ: 0 };
  }

  // Avoid stacking onto an existing trap
  const tooClose = sim.traps.some(
    (tr) => Math.abs(tr.y - ty) < 0.8 && Math.hypot(tr.x - tx, tr.z - tz) < 1.8,
  );
  if (tooClose) {
    g.hasChaseTrail = false;
    return { placed: false, trapX: 0, trapY: 0, trapZ: 0 };
  }

  // Keep trap count bounded by difficulty (recycle oldest if max reached)
  if (sim.traps.length >= cfg.trapCount) {
    sim.traps.shift();
  }

  const trapFloor: -1 | 0 | 1 =
    ty <= BASEMENT_Y * 0.5 ? -1 : ty >= FLOOR_HEIGHT * 0.5 ? 1 : 0;

  sim.traps.push({
    id: `dyn_trap_${Date.now()}_${Math.floor(Math.random() * 10000)}`,
    floor: trapFloor,
    x: tx,
    y: ty,
    z: tz,
    triggered: false,
    cooldown: 0,
  });

  g.trapCooldown = 11.0;
  g.hasChaseTrail = false;
  events.push({ type: 'trap_place', x: tx, y: ty, z: tz });
  setBanner(
    sim,
    'وضعت الجدة مصيدة دب في آخر مكان طاردتك فيه ثم هربت!',
    3.5,
  );
  return { placed: true, trapX: tx, trapY: ty, trapZ: tz };
}

function chooseRetreatPatrolIndex(
  fromX: number,
  fromY: number,
  fromZ: number,
): number {
  let bestIdx = 0;
  let bestScore = -1;
  for (let i = 0; i < PATROL_ROUTE.length; i++) {
    const n = NODE_MAP.get(PATROL_ROUTE[i])!;
    const dist = Math.hypot(n.x - fromX, (n.y - fromY) * 1.4, n.z - fromZ);
    if (dist > bestScore) {
      bestScore = dist;
      bestIdx = i;
    }
  }
  return bestIdx;
}

function stepGrannyAI(
  sim: SimulationState,
  dt: number,
  activeColliders: AABB[],
  events: SimEvent[],
): void {
  const g = sim.granny;
  const p = sim.player;
  const cfg = DIFFICULTY_CONFIGS[sim.difficulty];

  if (g.trapCooldown > 0) {
    g.trapCooldown = Math.max(0, g.trapCooldown - dt);
  }

  if (g.state === 'stunned') {
    g.stunTimer = Math.max(0, g.stunTimer - dt);
    if (g.stunTimer === 0) {
      g.state = 'patrol';
      g.stuckTimer = 0;
      const nextNode = NODE_MAP.get(PATROL_ROUTE[g.patrolIndex])!;
      g.pathQueue = findPathBetweenPoints(
        g.x,
        g.y,
        g.z,
        nextNode.x,
        nextNode.y,
        nextNode.z,
      );
      setBanner(sim, 'استعادت الجدة وعيها! احذر!', 3.0);
    }
    return;
  }

  const dayMult = 1 + (sim.day - 1) * 0.055;
  const distToPlayer = Math.hypot(
    p.x - g.x,
    (p.feetY - g.y) * 1.4,
    p.z - g.z,
  );
  const canSeePlayer = checkGrannySight(sim);

  if (canSeePlayer) {
    if (g.state !== 'chase' && g.state !== 'attack_windup') {
      g.state = 'chase';
      g.stuckTimer = 0;
      if (sim.elapsedSeconds - g.lastAlertTime > 4.0) {
        g.lastAlertTime = sim.elapsedSeconds;
        events.push({ type: 'granny_alert' });
      }
    }
    g.targetX = p.x;
    g.targetY = p.feetY;
    g.targetZ = p.z;
    g.stateTimer = 5.0;

    // Record player's last flat-floor location during chase for dynamic Bear Trap placement!
    if (!isOnUpperStairs(p.x, p.z, p.feetY) && !isOnBasementStairs(p.x, p.z, p.feetY)) {
      g.lastChaseX = p.x;
      g.lastChaseY = resolveFlatFloorY(p.feetY);
      g.lastChaseZ = p.z;
      g.hasChaseTrail = true;
    }
  }

  if (g.state === 'attack_windup') {
    g.windupTimer -= dt;
    g.yaw = Math.atan2(-(p.x - g.x), -(p.z - g.z));
    if (g.windupTimer <= 0) {
      if (
        distToPlayer < 2.0 &&
        Math.abs(p.feetY - g.y) < 1.8 &&
        (!p.isHidden || g.sawPlayerHide)
      ) {
        // Trigger 3D Jumpscare immediately on catch (transitions to next day or Day 5 execution cutscene)
        sim.jumpscareTimer = JUMPSCARE_DURATION;
        sim.hitstopTimer = 0.06;
        sim.trauma = 1.0;
        events.push({ type: 'jumpscare' });
        return;
      } else {
        g.state = 'chase';
        g.stateTimer = 3.0;
      }
    }
    return;
  }

  if (g.state === 'chase') {
    if (
      distToPlayer < 1.55 &&
      Math.abs(p.feetY - g.y) < 1.6 &&
      (!p.isHidden || g.sawPlayerHide)
    ) {
      g.state = 'attack_windup';
      g.windupTimer = 0.36;
      return;
    }

    const sameFlatLevel =
      Math.abs(p.feetY - g.y) < 0.45 &&
      !isOnUpperStairs(g.x, g.z, g.y) &&
      !isOnUpperStairs(p.x, p.z, p.feetY) &&
      !isOnBasementStairs(g.x, g.z, g.y) &&
      !isOnBasementStairs(p.x, p.z, p.feetY);

    if (canSeePlayer && sameFlatLevel) {
      g.pathQueue = [{ x: p.x, y: p.feetY, z: p.z }];
    } else {
      g.stateTimer -= dt;
      if (g.pathQueue.length === 0) {
        g.pathQueue = findPathBetweenPoints(
          g.x,
          g.y,
          g.z,
          g.targetX,
          g.targetY,
          g.targetZ,
        );
      }
      if (g.stateTimer <= 0) {
        // Granny lost chase -> place Bear Trap at last chase point & retreat away!
        const res = tryPlaceDynamicBearTrap(sim, events);
        g.state = 'patrol';
        g.stuckTimer = 0;
        if (res.placed) {
          g.patrolIndex = chooseRetreatPatrolIndex(res.trapX, res.trapY, res.trapZ);
        } else {
          g.patrolIndex = (g.patrolIndex + 1) % PATROL_ROUTE.length;
        }
        const nextNode = NODE_MAP.get(PATROL_ROUTE[g.patrolIndex])!;
        g.pathQueue = findPathBetweenPoints(
          g.x,
          g.y,
          g.z,
          nextNode.x,
          nextNode.y,
          nextNode.z,
        );
      }
    }
  } else if (g.state === 'investigate') {
    g.stateTimer -= dt;
    if (g.pathQueue.length === 0 || g.stateTimer <= 0) {
      g.state = 'patrol';
      g.stuckTimer = 0;
      const nextNode = NODE_MAP.get(PATROL_ROUTE[g.patrolIndex])!;
      g.pathQueue = findPathBetweenPoints(
        g.x,
        g.y,
        g.z,
        nextNode.x,
        nextNode.y,
        nextNode.z,
      );
    }
  } else if (g.state === 'patrol') {
    if (g.pathQueue.length === 0) {
      g.patrolIndex = (g.patrolIndex + 1) % PATROL_ROUTE.length;
      const nextNode = NODE_MAP.get(PATROL_ROUTE[g.patrolIndex])!;
      g.pathQueue = findPathBetweenPoints(
        g.x,
        g.y,
        g.z,
        nextNode.x,
        nextNode.y,
        nextNode.z,
      );
    }
  }

  for (let i = 0; i < sim.doors.length; i++) {
    const d = sim.doors[i];
    if (d.isFrontExit || d.isOpen) continue;
    if (Math.abs(d.y - g.y) < 1.6 && Math.hypot(d.x - g.x, d.z - g.z) < 1.65) {
      d.isOpen = true;
      events.push({ type: 'door', x: d.x, y: d.y, z: d.z });
    }
  }

  if (g.pathQueue.length > 0) {
    const wp = g.pathQueue[0];
    let targetWpX = wp.x;
    let targetWpZ = wp.z;

    // Gentle center-channel alignment inside both staircases so Granny never brushes edges/rails
    if (isOnUpperStairs(g.x, g.z, g.y) && Math.abs(wp.x) < 0.5) {
      targetWpX = 0;
    }
    if (isOnBasementStairs(g.x, g.z, g.y) && Math.abs(wp.z - 6.0) < 0.5) {
      targetWpZ = 6.0;
    }

    const dx = targetWpX - g.x;
    const dy = wp.y - g.y;
    const dz = targetWpZ - g.z;
    const distXZ = Math.hypot(dx, dz);

    if (distXZ < 0.48 && Math.abs(dy) < 1.35) {
      g.pathQueue.shift();
      g.stuckTimer = 0;
    } else if (distXZ > 0.001) {
      const speed =
        (g.state === 'chase'
          ? cfg.grannyChaseSpeed
          : g.state === 'investigate'
            ? cfg.grannyPatrolSpeed * 1.18
            : cfg.grannyPatrolSpeed) * dayMult;

      const nx = dx / distXZ;
      const nz = dz / distXZ;
      const desiredYaw = Math.atan2(-nx, -nz);
      let diff = desiredYaw - g.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      g.yaw += diff * Math.min(1, dt * 8);

      const grannyCols = activeColliders.filter(
        (c) => !c.id.startsWith('door_') || c.id === 'door_front_exit',
      );
      const nextPos = resolveCircleAABB(
        g.x + nx * speed * dt,
        g.y,
        g.z + nz * speed * dt,
        GRANNY_RADIUS,
        grannyCols,
      );
      const moved = Math.hypot(nextPos.x - g.x, nextPos.z - g.z);
      g.x = nextPos.x;
      g.z = nextPos.z;
      g.y = resolveActorElevation(g.x, g.z, g.y);
      g.walkPhase += moved * 3.2;

      if (moved < speed * dt * 0.22) {
        g.stuckTimer += dt;
        if (g.stuckTimer > 0.35) {
          g.stuckTimer = 0;
          const finalGoal = g.pathQueue[g.pathQueue.length - 1];
          if (g.pathQueue.length > 1) {
            g.pathQueue.shift();
          } else if (finalGoal) {
            g.pathQueue = findPathBetweenPoints(
              g.x,
              g.y,
              g.z,
              finalGoal.x,
              finalGoal.y,
              finalGoal.z,
            );
          }
        }
      } else {
        g.stuckTimer = 0;
      }
    } else {
      g.pathQueue.shift();
    }
  }
}

function checkGrannySight(sim: SimulationState): boolean {
  const g = sim.granny;
  const p = sim.player;
  if (p.isHidden && !g.sawPlayerHide) return false;

  const cfg = DIFFICULTY_CONFIGS[sim.difficulty];
  const dx = p.x - g.x;
  const dy = (p.feetY + 1.1) - (g.y + 1.35);
  const dz = p.z - g.z;
  const dist = Math.hypot(dx, dy, dz);
  if (dist > cfg.sightRange) return false;

  const eyeAx = g.x;
  const eyeAy = g.y + 1.38;
  const eyeAz = g.z;
  const eyeBx = p.x;
  const eyeBy = p.y;
  const eyeBz = p.z;

  if (dist < 1.35) {
    return hasLineOfSight(eyeAx, eyeAy, eyeAz, eyeBx, eyeBy, eyeBz, sim.doors);
  }

  const distXZ = Math.hypot(dx, dz);
  if (distXZ > 0.01) {
    const dirX = -Math.sin(g.yaw);
    const dirZ = -Math.cos(g.yaw);
    const dot = (dx * dirX + dz * dirZ) / distXZ;
    if (dot < cfg.sightFovCos) return false;
  }

  return hasLineOfSight(eyeAx, eyeAy, eyeAz, eyeBx, eyeBy, eyeBz, sim.doors);
}

export function buildMissionChecklist(sim: SimulationState): MissionStepSummary[] {
  const locksUnlocked = countUnlockedLocks(sim.locks);
  return [
    {
      id: 'boiler',
      titleAr: 'أغلق مرجل البخار بصمام البخار (الطابق السفلي)',
      completed: sim.missions.boilerFixed,
    },
    {
      id: 'chest',
      titleAr: 'أذب قفل الصندوق الفولاذي بالأسيد (غرفة التعذيب)',
      completed: sim.missions.chestMelted,
    },
    {
      id: 'clock',
      titleAr: 'أصلح ساعة الجد بالترس في الرواق الأرضي',
      completed: sim.missions.clockFixed,
    },
    {
      id: 'power',
      titleAr: 'ركّب الفيوز في لوحة الكهرباء بالعلية (الطابق ٢)',
      completed: sim.missions.fuseInstalled,
    },
    {
      id: 'safe',
      titleAr: 'احصل على المفتاح الرئيسي من الخزنة (الطابق ٢)',
      completed:
        sim.missions.safeOpened &&
        (sim.player.heldItem === 'master_key' ||
          !sim.locks.master ||
          sim.items.find((i) => i.uid === 'item_master_key')?.pickedUp === true),
    },
    {
      id: 'crate',
      titleAr: 'اكسر صندوق المكتبة بالعتلة الحديدية (الطابق ٢)',
      completed: sim.missions.crateOpened,
    },
    {
      id: 'escape',
      titleAr: 'افتح أقفال الباب الرئيسي الأربعة واهرب',
      completed: locksUnlocked === 4 && sim.outcome === 'escaped',
    },
  ];
}

function getActiveMissionHint(sim: SimulationState): string {
  const held = sim.player.heldItem;
  if (held === 'steam_valve' && !sim.missions.boilerFixed) {
    return 'انزل إلى الطابق السفلي وركّب صمام البخار على المرجل الحديدي';
  }
  if (held === 'chemical_acid' && !sim.missions.chestMelted) {
    return 'توجه لغرفة التحقيق بالقبو واسكب الأسيد على الصندوق الفولاذي';
  }
  if (held === 'clock_cog' && !sim.missions.clockFixed) {
    return 'اصعد للرواق الأرضي وركّب ترس الساعة في ساعة الجد';
  }
  if (held === 'fuse' && !sim.missions.fuseInstalled) {
    return 'اصعد إلى العلية بالطابق ٢ وركّب الفيوز في لوحة الكهرباء';
  }
  if (held === 'crowbar' && !sim.missions.crateOpened) {
    return 'اصعد إلى المكتبة السرية بالطابق ٢ واكسر الصندوق بالعتلة';
  }
  if (
    held === 'hammer' ||
    held === 'wire_cutters' ||
    held === 'padlock_key' ||
    held === 'master_key'
  ) {
    return `معك ${ITEM_CATALOG[held].nameAr} — توجه إلى الباب الرئيسي بالطابق الأرضي`;
  }
  if (countUnlockedLocks(sim.locks) === 4) {
    return 'تم فتح جميع الأقفال! افتح الباب الرئيسي الآن!';
  }
  if (!sim.missions.boilerFixed) {
    return 'المهمة: ابحث عن صمام البخار ثم انزل للقبو لإصلاح المرجل';
  }
  if (!sim.missions.chestMelted) {
    return 'المهمة: خذ الأسيد الكيميائي من مختبر القبو وأذب قفل الصندوق';
  }
  if (!sim.missions.clockFixed) {
    return 'المهمة: احمل ترس الساعة إلى ساعة الجد بالرواق الأرضي';
  }
  if (!sim.missions.fuseInstalled) {
    return 'المهمة: ابحث عن فيوز الكهرباء ثم اصعد للعلية بالطابق ٢';
  }
  if (!sim.missions.crateOpened) {
    return 'المهمة: ابحث عن العتلة الحديدية لفتح صندوق المكتبة بالطابق ٢';
  }
  return 'أحضر الأدوات الأربع لفتح أقفال الباب الرئيسي للهروب';
}

export function getHudSnapshot(
  sim: SimulationState,
  bestTimeSeconds: number | null,
): HudSnapshot {
  const interact =
    sim.gameState === 'playing' &&
    sim.dayTransitionTimer <= 0 &&
    sim.jumpscareTimer <= 0 &&
    sim.day5CutsceneTimer <= 0 &&
    !sim.readingLore
      ? findInteractTarget(sim)
      : null;

  const playerFloor: -1 | 1 | 2 =
    sim.player.feetY <= BASEMENT_Y * 0.5
      ? -1
      : sim.player.feetY >= FLOOR_HEIGHT * 0.5
        ? 2
        : 1;

  return {
    gameState: sim.gameState,
    difficulty: sim.difficulty,
    day: sim.day,
    maxDays: sim.maxDays,
    elapsedSeconds: sim.elapsedSeconds,
    outcome: sim.outcome,
    jumpscareActive: sim.jumpscareTimer > 0,
    day5CutsceneActive: sim.day5CutsceneTimer > 0,
    day5CutsceneProgress:
      sim.day5CutsceneTimer > 0
        ? Math.min(
            1,
            (DAY5_CUTSCENE_DURATION - sim.day5CutsceneTimer) /
              DAY5_CUTSCENE_DURATION,
          )
        : 0,
    dayTransitionActive: sim.dayTransitionTimer > 0,
    dayTransitionMessage: sim.dayTransitionMessage,
    readingLore: sim.readingLore,
    playerFloor,
    heldItem: sim.player.heldItem,
    bowReady: sim.player.heldItem === 'stun_bow' && sim.player.bowCooldown <= 0,
    bowCooldown: sim.player.bowCooldown,
    isCrouching: sim.player.isCrouching,
    isHidden: sim.player.isHidden,
    flashlightOn: sim.player.flashlightOn,
    trapped: sim.player.trappedTimer > 0,
    noiseLevel: sim.player.noiseLevel,
    grannyAlertState: sim.granny.state,
    grannyStunSeconds: Math.ceil(sim.granny.stunTimer),
    grannyDistance: Math.hypot(
      sim.player.x - sim.granny.x,
      (sim.player.feetY - sim.granny.y) * 1.4,
      sim.player.z - sim.granny.z,
    ),
    locks: { ...sim.locks },
    locksUnlockedCount: countUnlockedLocks(sim.locks),
    missions: { ...sim.missions },
    missionChecklist: buildMissionChecklist(sim),
    activeMissionHintAr: getActiveMissionHint(sim),
    interactPrompt: interact ? interact.promptAr : null,
    bannerMessage: sim.bannerTimer > 0 ? sim.bannerMessage : null,
    bestTimeSeconds,
  };
}
